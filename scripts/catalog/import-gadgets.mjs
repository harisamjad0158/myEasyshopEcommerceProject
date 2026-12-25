#!/usr/bin/env node
// Idempotent import of the gadget best sellers (src/data/gadgets/bestsellers.json).
//
//   node scripts/catalog/import-gadgets.mjs            # dry run (default, no writes)
//   node scripts/catalog/import-gadgets.mjs --apply    # upsert
//
// Safety: dry run unless --apply; upserts on originalId "gadget-<id>"; never
// deletes; a document with the same originalId from another source is a
// conflict and is skipped; stock, sales and rating are only set on insert;
// refuses cloud hosts; MONGODB_URI from the environment only, never logged
// unredacted.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

import { diffManagedFields, isForbiddenTarget, redactUri } from './catalog-lib.mjs';
import { GADGETS_SHOP, GADGETS_SOURCE, resolveGadget, toGadgetDocument } from './gadgets-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = async (...parts) => JSON.parse(await readFile(path.join(root, ...parts), 'utf8'));

async function main() {
  const argv = process.argv.slice(2);
  for (const arg of argv) if (arg !== '--apply' && arg !== '--dry-run') throw new Error(`Unknown argument: ${arg}`);
  const apply = argv.includes('--apply');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set.');
  if (isForbiddenTarget(uri)) throw new Error(`Refusing to import into a cloud database: ${redactUri(uri)}`);

  const data = await readJson('src', 'data', 'gadgets', 'bestsellers.json');
  const context = {
    electronics: (await readJson('src', 'data', 'electronics', 'catalog.json')).products,
    electronicsPhotos: (await readJson('src', 'data', 'electronics', 'photos.json')).products,
    gadgetPhotos: (await readJson('src', 'data', 'gadgets', 'photos.json')).products,
  };
  const meta = { catalogVersion: data.catalogVersion, verifiedAt: data.verifiedAt };
  const documents = data.products.map((item) => toGadgetDocument(resolveGadget(item, context), meta));

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const products = mongoose.connection.db.collection('products');
    const othersBefore = await products.countDocuments({ catalogSource: { $ne: GADGETS_SOURCE } });
    const counts = { insert: 0, update: 0, unchanged: 0, conflict: 0 };
    const ops = [];
    for (const doc of documents) {
      const existing = await products.findOne({ originalId: doc.originalId });
      let action;
      if (!existing) action = 'insert';
      else if (existing.catalogSource !== GADGETS_SOURCE) action = 'conflict';
      else action = diffManagedFields(existing, doc.set).length ? 'update' : 'unchanged';
      counts[action] += 1;
      console.log(`  ${action.padEnd(9)} ${doc.originalId}  [${doc.set.categories[1]}]`);
      if (action === 'insert' || action === 'update') {
        ops.push({
          updateOne: {
            // Updates only touch our own documents; inserts upsert a new originalId.
            filter: action === 'update' ? { originalId: doc.originalId, catalogSource: GADGETS_SOURCE } : { originalId: doc.originalId },
            update: { $set: doc.set, $setOnInsert: doc.setOnInsert },
            upsert: action === 'insert',
          },
        });
      }
    }
    console.log(`[${apply ? 'apply' : 'dry-run'}] ${redactUri(uri)} db=${mongoose.connection.db.databaseName} shop=${GADGETS_SHOP}`);
    console.log(`insert=${counts.insert} update=${counts.update} unchanged=${counts.unchanged} conflict=${counts.conflict}`);
    if (apply && ops.length) {
      const result = await products.bulkWrite(ops, { ordered: true });
      console.log(`write: upserted=${result.upsertedCount} matched=${result.matchedCount} modified=${result.modifiedCount}`);
    }
    const othersAfter = await products.countDocuments({ catalogSource: { $ne: GADGETS_SOURCE } });
    console.log(`products from other sources before/after: ${othersBefore}/${othersAfter}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`[FAIL] ${error.message}`);
  process.exitCode = 1;
});
