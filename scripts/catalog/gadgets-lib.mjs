// Pure helpers for the gadget best-seller import (no I/O), shared with tests.

export const GADGETS_SHOP = 'gadgets';
export const GADGETS_SOURCE = 'easyshop-gadgets';
export const GADGET_ID_PREFIX = 'gadget-';
export const GADGET_DEMO_STOCK = 25;
export const GADGET_SUBCATEGORIES = [
  'mobiles',
  'laptops',
  'cameras',
  'console',
  'accessories',
  'headphones',
  'routers',
  'watches',
  'soundboxes',
];

const ELECTRONICS_SPEC_LABELS = {
  display: 'Display',
  processor: 'Processor',
  camera: 'Camera',
  battery: 'Battery',
  connectivity: 'Connectivity',
  os: 'Software',
  compat: 'Compatibility',
};

/** Resolve a bestsellers.json entry; "reuse" entries take verified electronics data. */
export function resolveGadget(item, { electronics, electronicsPhotos, gadgetPhotos }) {
  if (!GADGET_SUBCATEGORIES.includes(item.subcategory)) {
    throw new Error(`${item.id}: unknown subcategory ${item.subcategory}`);
  }
  if (item.reuse) {
    const source = electronics.find((p) => p.id === item.reuse);
    if (!source) throw new Error(`${item.id}: reused product ${item.reuse} not in the electronics catalogue`);
    const photo = electronicsPhotos[item.reuse];
    if (!photo) throw new Error(`${item.id}: reused product ${item.reuse} has no verified photo`);
    const specs = {};
    for (const [key, label] of Object.entries(ELECTRONICS_SPEC_LABELS)) {
      if (source[key]) specs[label] = source[key];
    }
    if (source.storage?.length) specs.Storage = source.storage.join(', ');
    return {
      id: item.id,
      subcategory: item.subcategory,
      title: source.title,
      brand: source.brand,
      model: source.model ?? undefined,
      demoPrice: source.demoPrice,
      finishes: source.colors ?? [],
      specs,
      sources: source.sources,
      image: photo.image,
      imageSource: photo.sourcePage,
    };
  }
  const photo = gadgetPhotos[item.id];
  if (!photo) throw new Error(`${item.id}: no verified photo`);
  if (!item.sources?.length || !item.sources.every((u) => u.startsWith('https://'))) {
    throw new Error(`${item.id}: needs https official sources`);
  }
  if (!(typeof item.demoPrice === 'number' && item.demoPrice > 0)) throw new Error(`${item.id}: invalid demo price`);
  return {
    id: item.id,
    subcategory: item.subcategory,
    title: item.title,
    brand: item.brand,
    model: item.model,
    demoPrice: item.demoPrice,
    finishes: item.colors ?? [],
    specs: item.specs ?? {},
    sources: item.sources,
    image: photo.image,
    imageSource: photo.sourcePage,
  };
}

export function describeGadget(g) {
  const parts = Object.entries(g.specs).slice(0, 6).map(([k, v]) => `${k}: ${v}`);
  const finishes = g.finishes.length ? ` Finishes: ${g.finishes.join(', ')}.` : '';
  return (
    `${g.title}. ${parts.join('. ')}.${finishes} ` +
    'Specifications from the manufacturer’s official page; price and stock are demonstration values.'
  );
}

/** -> { originalId, set, setOnInsert } like the electronics importer. */
export function toGadgetDocument(g, meta) {
  const originalId = `${GADGET_ID_PREFIX}${g.id}`;
  const set = {
    title: g.title,
    description: describeGadget(g),
    price: g.demoPrice,
    categories: [GADGETS_SHOP, g.subcategory],
    image: [g.image],
    shop_category: GADGETS_SHOP,
    unit_of_measure: 'piece',
    // Variants stay empty so the item can be added to the cart directly.
    colors: [],
    sizes: [],
    brand: g.brand,
    sources: g.sources,
    verifiedAt: meta.verifiedAt,
    isDemoPrice: true,
    isDemoStock: true,
    imageIsIllustration: false,
    imageSource: g.imageSource,
    catalogSource: GADGETS_SOURCE,
    catalogVersion: meta.catalogVersion,
  };
  if (g.model) set.model = g.model;
  return {
    originalId,
    set,
    setOnInsert: { originalId, amount: GADGET_DEMO_STOCK, sales: 0, rating: 0 },
  };
}
