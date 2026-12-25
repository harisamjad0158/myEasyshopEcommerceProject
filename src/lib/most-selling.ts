/**
 * "Most selling products" on the homepage. Products are ranked by units in real
 * orders; the picks below (in this order) fill the places without sales yet.
 */
const life = (...ids: string[]) => ids.map((id) => `life-${id}`);

export const MOST_SELLING_GROUPS = [
  {
    id: "phones",
    label: "Phones",
    href: "/shops/mobile-electronics",
    shops: ["mobile-electronics", "gadgets"],
    picks: ["elec-apple-iphone-18-pro", "elec-samsung-galaxy-s26-ultra", "elec-google-pixel-11-pro", "elec-samsung-galaxy-z-fold8", ...life("anker-maggo-10k-slim", "usb-c-cable", "anker-737-power-bank", "usb-c-lightning-cable")],
  },
  {
    id: "shoes",
    label: "Shoes",
    href: "/shops/shoes",
    shops: ["shoes"],
    picks: life("mens-running-shoes", "womens-casual-sneakers", "mens-winter-boots", "womens-summer-sandals", "mens-gym-shoes", "sports-socks", "sports-headband", "sports-wristbands"),
  },
  {
    id: "perfume",
    label: "Perfume",
    href: "/shops/perfume",
    shops: ["perfume"],
    picks: life("dior-sauvage", "ysl-libre", "lancome-la-vie-est-belle", "prada-paradoxe", "davidoff-cool-water", "elizabeth-arden-green-tea", "calvin-klein-ck-one", "adidas-dynamic-pulse"),
  },
  {
    id: "gaming",
    label: "Gaming",
    href: "/shops/gaming",
    shops: ["gaming"],
    picks: life("playstation-5", "gta-6-ps5", "xbox-series-x", "dualsense-controller", "nba-2k27-xbox", "resident-evil-requiem-ps5", "xbox-wireless-controller", "playstation-4"),
  },
  {
    id: "leather",
    label: "Leather",
    href: "/shops/leather",
    shops: ["leather"],
    picks: life("mens-leather-jacket", "womens-leather-purse", "mens-leather-wallet", "mens-leather-belt", "womens-winter-leather-jacket", "kids-leather-jacket", "womens-leather-wallet", "kids-leather-belt"),
  },
  {
    id: "computer",
    label: "Computer",
    href: "/shops/computer",
    shops: ["computer"],
    picks: life("jbl-flip-7", "epson-ecotank-et-4950", "logitech-mx-master-3s", "logitech-z207", "canon-lide-400", "logitech-k380", "usb-c-hub", "logitech-c920"),
  },
  {
    id: "movies",
    label: "Movies",
    href: "/shops/movies",
    shops: ["movies"],
    picks: life("spider-man-brand-new-day", "super-mario-galaxy-movie", "project-hail-mary", "the-odyssey", "how-to-rob-a-bank", "forgotten-island"),
  },
  {
    id: "books",
    label: "Books",
    href: "/shops/books",
    shops: ["books"],
    picks: life("novel-1984", "magazine-national-geographic", "novel-pride-and-prejudice", "magazine-time", "novel-dracula", "magazine-der-spiegel", "novel-great-gatsby", "magazine-vogue"),
  },
] as const;

export const MOST_SELLING_LIMIT = 8;

type Rankable = { originalId: string; shop_category: string };

/** Products per tab ("all" first): most units sold, then the picks in order. */
export function rankMostSelling<T extends Rankable>(products: T[], unitsSold: ReadonlyMap<string, number>) {
  const pickRank = new Map<string, number>();
  MOST_SELLING_GROUPS.forEach((group, g) =>
    // Position first, then group: "all" shows the first pick of every group.
    group.picks.forEach((id, i) => pickRank.set(id, i * MOST_SELLING_GROUPS.length + g))
  );
  const rank = (p: T) => pickRank.get(p.originalId) ?? Number.MAX_SAFE_INTEGER;
  const units = (p: T) => unitsSold.get(p.originalId) ?? 0;
  const sorted = [...products].sort((a, b) => units(b) - units(a) || rank(a) - rank(b));

  const groups: Record<string, T[]> = { all: sorted.slice(0, MOST_SELLING_LIMIT) };
  for (const group of MOST_SELLING_GROUPS) {
    groups[group.id] = sorted
      .filter((p) => (group.shops as readonly string[]).includes(p.shop_category))
      .slice(0, MOST_SELLING_LIMIT);
  }
  return groups;
}
