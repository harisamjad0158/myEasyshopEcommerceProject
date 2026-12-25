#!/usr/bin/env node
// Idempotent import of the Mobiles & Electronics catalogue into MongoDB.
//
//   node scripts/catalog/import-electronics.mjs            # dry run (default, no writes)
//   node scripts/catalog/import-electronics.mjs --apply    # upsert
//   options: --catalog <file> --report-dir <dir>
//
// Safety rules:
//  - Dry run unless --apply is given.
//  - Upserts on originalId ("elec-<id>"); never deletes anything.
//  - Only updates documents whose catalogSource is this catalogue: a product
//    with the same originalId from another source is reported as a conflict.
//  - Stock, sales and rating are only set when a product is first inserted.
//  - Refuses cloud (Azure/Cosmos/Atlas) hosts; the URI is never logged unredacted.
//  - MONGODB_URI comes from the environment only.

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

import {
  CATALOG_SOURCE,
  diffManagedFields,
  isForbiddenTarget,
  redactUri,
  toProductDocument,
  validateCatalog,
} from './catalog-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function parseArgs(argv) {
  const args = {
    apply: false,
    catalog: path.join(root, 'src', 'data', 'electronics', 'catalog.json'),
    photos: path.join(root, 'src', 'data', 'electronics', 'photos.json'),
    reportDir: path.join(root, 'reports', 'catalog-import'),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--apply') args.apply = true;
    else if (arg === '--dry-run') args.apply = false;
    else if (arg === '--catalog') args.catalog = path.resolve(argv[(i += 1)]);
    else if (arg === '--report-dir') args.reportDir = path.resolve(argv[(i += 1)]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
}

function markdownReport(report) {
  const lines = [
    `# Electronics catalogue import report`,
    '',
    `- Mode: **${report.mode}**`,
    `- Started: ${report.startedAt}`,
    `- Target: \`${report.target}\` (database \`${report.database}\`)`,
    `- Catalogue: version ${report.catalogVersion}, verified ${report.verifiedAt}`,
    `- Records validated: ${report.validated} (errors: ${report.validationErrors.length})`,
    `- Insert: ${report.summary.insert} · Update: ${report.summary.update} · Unchanged: ${report.summary.unchanged} · Conflicts (skipped): ${report.summary.conflict}`,
    `- Products in other shops before / after: ${report.otherProductsBefore} / ${report.otherProductsAfter ?? 'n/a (dry run)'}`,
    '',
  ];
  if (report.validationErrors.length) {
    lines.push('## Validation errors', '', ...report.validationErrors.map((e) => `- ${e}`), '');
  }
  lines.push('## Records', '', '| originalId | action | changed fields |', '| --- | --- | --- |');
  for (const item of report.items) {
    lines.push(`| ${item.originalId} | ${item.action} | ${(item.changed ?? []).join(', ')} |`);
  }
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set.');
  if (isForbiddenTarget(uri)) {
    throw new Error(`Refusing to import into a cloud database: ${redactUri(uri)}`);
  }

  const raw = JSON.parse(await readFile(args.catalog, 'utf8'));
  const validation = validateCatalog(raw);
  if (!validation.ok) {
    console.error('Catalogue validation failed:');
    for (const error of validation.errors) console.error(`  - ${error}`);
    process.exitCode = 2;
    return;
  }

  const startedAt = new Date().toISOString();
  let photos = {};
  try {
    photos = JSON.parse(await readFile(args.photos, 'utf8')).products ?? {};
  } catch {
    photos = {};
  }
  const documents = validation.products.map((p) => toProductDocument(p, { ...validation.meta, photos }));

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const db = mongoose.connection.db;
    const collection = db.collection('products');
    const ids = documents.map((d) => d.originalId);

    const existing = new Map(
      (await collection.find({ originalId: { $in: ids } }).toArray())
        .map((doc) => [doc.originalId, doc]),
    );
    const otherFilter = { originalId: { $nin: ids } };
    const otherProductsBefore = await collection.countDocuments(otherFilter);

    const items = [];
    const operations = [];
    for (const document of documents) {
      const current = existing.get(document.originalId);
      if (current && current.catalogSource !== CATALOG_SOURCE) {
        items.push({ originalId: document.originalId, action: 'conflict' });
        continue;
      }
      const changed = diffManagedFields(current, document.set);
      const action = !current ? 'insert' : changed.length ? 'update' : 'unchanged';
      items.push({ originalId: document.originalId, action, changed: changed ?? undefined });
      if (action !== 'unchanged') {
        operations.push({
          updateOne: {
            // The catalogSource guard makes the write itself refuse foreign documents.
            filter: current
              ? { originalId: document.originalId, catalogSource: CATALOG_SOURCE }
              : { originalId: document.originalId },
            update: {
              $set: document.set,
              $setOnInsert: { ...document.setOnInsert, createdAt: new Date(startedAt), __v: 0 },
              $currentDate: { updatedAt: true },
            },
            upsert: !current,
          },
        });
      }
    }

    const summary = { insert: 0, update: 0, unchanged: 0, conflict: 0 };
    for (const item of items) summary[item.action] += 1;

    let writeResult = null;
    let otherProductsAfter = null;
    if (args.apply && operations.length) {
      const result = await collection.bulkWrite(operations, { ordered: true });
      writeResult = {
        upserted: result.upsertedCount,
        matched: result.matchedCount,
        modified: result.modifiedCount,
      };
    }
    if (args.apply) {
      otherProductsAfter = await collection.countDocuments(otherFilter);
      if (otherProductsAfter !== otherProductsBefore) {
        throw new Error(
          `Products outside the catalogue changed: ${otherProductsBefore} -> ${otherProductsAfter}`,
        );
      }
    }

    const report = {
      mode: args.apply ? 'apply' : 'dry-run',
      startedAt,
      finishedAt: new Date().toISOString(),
      target: redactUri(uri),
      database: db.databaseName,
      catalogVersion: validation.meta.catalogVersion,
      verifiedAt: validation.meta.verifiedAt,
      validated: validation.products.length,
      validationErrors: validation.errors,
      summary,
      writeResult,
      otherProductsBefore,
      otherProductsAfter,
      items,
    };

    await mkdir(args.reportDir, { recursive: true });
    const stamp = startedAt.replace(/[:.]/g, '-');
    const base = path.join(args.reportDir, `import-${report.mode}-${stamp}`);
    await writeFile(`${base}.json`, `${JSON.stringify(report, null, 2)}\n`);
    await writeFile(`${base}.md`, markdownReport(report));

    console.log(`[${report.mode}] ${report.target} db=${report.database}`);
    console.log(`validated=${report.validated} insert=${summary.insert} update=${summary.update} unchanged=${summary.unchanged} conflict=${summary.conflict}`);
    if (writeResult) console.log(`write: ${JSON.stringify(writeResult)}`);
    console.log(`other products before=${otherProductsBefore} after=${otherProductsAfter ?? 'n/a'}`);
    console.log(`report: ${base}.md`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`Import failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
