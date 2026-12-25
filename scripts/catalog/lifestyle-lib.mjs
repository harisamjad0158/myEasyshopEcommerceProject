// Pure helpers for the lifestyle catalogue import (no I/O), shared with tests.

export const LIFESTYLE_SOURCE = 'easyshop-lifestyle';
export const LIFESTYLE_ID_PREFIX = 'life-';
export const LIFESTYLE_DEMO_STOCK = 25;

const note = (photo) =>
  `Price and stock are demonstration values; the picture is ${photo ? "the manufacturer's official photo" : 'an EasyShop illustration'}.`;
const noteDe = (photo) =>
  `Preis und Bestand sind Demowerte; das Bild ist ${photo ? 'ein offizielles Herstellerfoto' : 'eine EasyShop-Illustration'}.`;

/** -> { originalId, set, setOnInsert } like the other catalogue importers. */
export function toLifestyleDocument(product, meta, photo) {
  if (!(typeof product.demoPrice === 'number' && product.demoPrice > 0)) throw new Error(`${product.id}: invalid demo price`);
  const originalId = `${LIFESTYLE_ID_PREFIX}${product.id}`;
  const set = {
    title: product.title,
    titleDe: product.titleDe,
    description: `${product.description} ${note(photo)}`,
    descriptionDe: `${product.descriptionDe} ${noteDe(photo)}`,
    price: product.demoPrice,
    categories: [product.shop, ...product.categories],
    image: photo ? [photo.image, ...(photo.extra ?? [])] : [`/lifestyle/${product.id}.webp`],
    shop_category: product.shop,
    unit_of_measure: product.illustration.kind === 'sneaker' || ['boot', 'sandal', 'loafer'].includes(product.illustration.kind) ? 'pair' : 'piece',
    colors: [],
    sizes: product.sizes,
    isDemoPrice: true,
    isDemoStock: true,
    imageIsIllustration: !photo,
    catalogSource: LIFESTYLE_SOURCE,
    catalogVersion: meta.catalogVersion,
  };
  if (product.brand) set.brand = product.brand;
  return { originalId, set, setOnInsert: { originalId, amount: LIFESTYLE_DEMO_STOCK, sales: 0, rating: 0 } };
}
