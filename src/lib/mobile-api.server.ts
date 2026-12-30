const PUBLISHED_SITE = "https://auto-ad-boulevard.lovable.app";

/** Catalogue images are stored as site-relative paths; the phone needs a full address. */
export function absoluteImage(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https:\/\//.test(path)) return path;
  if (!path.startsWith("/")) return null;
  const base = (process.env["LOVABLE_SITE_URL"] ?? PUBLISHED_SITE).replace(/\/$/, "");
  return base + path;
}

export function absoluteImages(paths: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  for (const p of paths) {
    const url = absoluteImage(p);
    if (url) seen.add(url);
  }
  return [...seen];
}

export function isActive(until: string | null): boolean {
  return until !== null && Date.parse(until) > Date.now();
}

/** The columns a listing card is built from. */
export const LISTING_CARD_SELECT =
  "id,images,seller_type,title,price,currency,year,mileage,fuel,city,seller_name,featured_until,urgent_until" as const;

type ListingCardRow = {
  id: string;
  images: string[];
  seller_type: string;
  title: string;
  price: number;
  currency: string;
  year: number;
  mileage: number;
  fuel: string;
  city: string;
  seller_name: string;
  featured_until: string | null;
  urgent_until: string | null;
};

export function toListingCard(row: ListingCardRow) {
  return {
    id: row.id,
    title: row.title,
    price: row.price,
    currency: row.currency,
    year: row.year,
    mileage: row.mileage,
    fuel: row.fuel,
    city: row.city,
    sellerType: row.seller_type,
    sellerName: row.seller_name,
    image: absoluteImage(row.images[0]),
    urgent: isActive(row.urgent_until),
    featured: isActive(row.featured_until),
  };
}
