#!/usr/bin/env node
// Gives the demo clothing products a size list so shoppers can pick a size and
// add them to the cart (they previously had no sizes and no colours).
//
//   node scripts/catalog/enrich-clothing-sizes.mjs           # dry run (default)
//   node scripts/catalog/enrich-clothing-sizes.mjs --apply   # write
//
// Safety: dry run unless --apply; touches only shop_category "clothing"
// products whose originalId starts with "demo-clothing-" and whose sizes list
// is empty; never deletes; refuses cloud hosts; MONGODB_URI from the
// environment only, never logged unredacted.

import mongoose from 'mongoose';

import { isForbiddenTarget, redactUri } from './catalog-lib.mjs';

export const DEMO_CLOTHING_SIZES = ['sm', 'md', 'lg', 'xl'];
export const DEMO_CLOTHING_FILTER = {
  shop_category: 'clothing',
  originalId: { $regex: '^demo-clothing-' },
  $or: [{ sizes: { $exists: false } }, { sizes: { $size: 0 } }],
};

async function main() {
  const argv = process.argv.slice(2);
  for (const arg of argv) {
    if (arg !== '--apply' && arg !== '--dry-run') throw new Error(`Unknown argument: ${arg}`);
  }
  const apply = argv.includes('--apply');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set.');
  if (isForbiddenTarget(uri)) throw new Error(`Refusing to modify a cloud database: ${redactUri(uri)}`);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const products = mongoose.connection.db.collection('products');
    const matches = await products.find(DEMO_CLOTHING_FILTER, { projection: { originalId: 1, title: 1 } }).toArray();
    console.log(`Target: ${redactUri(uri)} (database ${mongoose.connection.db.databaseName})`);
    console.log(`Mode: ${apply ? 'APPLY' : 'DRY RUN'}`);
    console.log(`Clothing products without sizes: ${matches.length}`);
    for (const p of matches) console.log(`  ${p.originalId}  ${p.title}  -> sizes ${DEMO_CLOTHING_SIZES.join(', ')}`);
    if (apply && matches.length) {
      const result = await products.updateMany(DEMO_CLOTHING_FILTER, { $set: { sizes: DEMO_CLOTHING_SIZES } });
      console.log(`Updated: ${result.modifiedCount}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`[FAIL] ${error.message}`);
  process.exitCode = 1;
});
