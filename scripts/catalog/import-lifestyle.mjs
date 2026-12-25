#!/usr/bin/env node
// Idempotent import of the perfume, shoes, leather, gaming, computer,
// film, book and cable range (src/data/lifestyle/catalog.json).
//
//   node scripts/catalog/import-lifestyle.mjs            # dry run (default, no writes)
//   node scripts/catalog/import-lifestyle.mjs --apply    # upsert
//
// Safety: dry run unless --apply; upserts on originalId "life-<id>"; never
// deletes; a document with the same originalId from another source is a
// conflict and is skipped; stock, sales and rating are only set on insert;
// refuses cloud hosts; MONGODB_URI from the environment only, never logged
// unredacted.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

import { diffManagedFields, isForbiddenTarget, redactUri } from './catalog-lib.mjs';
import { LIFESTYLE_SOURCE, toLifestyleDocument } from './lifestyle-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = async (...parts) => JSON.parse(await readFile(path.join(root, ...parts), 'utf8'));

async function main() {
  const argv = process.argv.slice(2);
  for (const arg of argv) if (arg !== '--apply' && arg !== '--dry-run') throw new Error(`Unknown argument: ${arg}`);
  const apply = argv.includes('--apply');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set.');
  if (isForbiddenTarget(uri)) throw new Error(`Refusing to import into a cloud database: ${redactUri(uri)}`);

  const data = await readJson('src', 'data', 'lifestyle', 'catalog.json');
  const photos = (await readJson('src', 'data', 'lifestyle', 'photos.json')).products;
  const documents = data.products.map((item) => toLifestyleDocument(item, data, photos[item.id]));

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const products = mongoose.connection.db.collection('products');
    const othersBefore = await products.countDocuments({ catalogSource: { $ne: LIFESTYLE_SOURCE } });
    const counts = { insert: 0, update: 0, unchanged: 0, conflict: 0 };
    const ops = [];
    for (const doc of documents) {
      const existing = await products.findOne({ originalId: doc.originalId });
      let action;
      if (!existing) action = 'insert';
      else if (existing.catalogSource !== LIFESTYLE_SOURCE) action = 'conflict';
      else action = diffManagedFields(existing, doc.set).length ? 'update' : 'unchanged';
      counts[action] += 1;
      console.log(`  ${action.padEnd(9)} ${doc.originalId}  [${doc.set.shop_category}]`);
      if (action === 'insert' || action === 'update') {
        ops.push({
          updateOne: {
            // Updates only touch our own documents; inserts upsert a new originalId.
            filter: action === 'update' ? { originalId: doc.originalId, catalogSource: LIFESTYLE_SOURCE } : { originalId: doc.originalId },
            update: { $set: doc.set, $setOnInsert: doc.setOnInsert },
            upsert: action === 'insert',
          },
        });
      }
    }
    console.log(`[${apply ? 'apply' : 'dry-run'}] ${redactUri(uri)} db=${mongoose.connection.db.databaseName}`);
    console.log(`insert=${counts.insert} update=${counts.update} unchanged=${counts.unchanged} conflict=${counts.conflict}`);
    if (apply && ops.length) {
      const result = await products.bulkWrite(ops, { ordered: true });
      console.log(`write: upserted=${result.upsertedCount} matched=${result.matchedCount} modified=${result.modifiedCount}`);
    }
    const othersAfter = await products.countDocuments({ catalogSource: { $ne: LIFESTYLE_SOURCE } });
    console.log(`products from other sources before/after: ${othersBefore}/${othersAfter}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`[FAIL] ${error.message}`);
  process.exitCode = 1;
});
