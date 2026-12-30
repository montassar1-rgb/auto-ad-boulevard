import logo from "@/assets/brand/sayara-logo-on-light.png.asset.json";
import shareImage from "@/assets/brand/sayara-partage.jpg.asset.json";

// The public address of the site. Canonical links, og:url, the sitemap and structured data all start with it;
// never derive them from the incoming request.
export const SITE_URL = "https://sayara.tn";
export const SITE_NAME = "Sayara";

// Shown by Facebook, WhatsApp and others when a shared page has no picture of its own (1200 × 630).
const SHARE_IMAGE = { url: absoluteUrl(shareImage.url), width: "1200", height: "630" };

const UUID_AT_END = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");
}

// Readable address of a record kept under a UUID: "renault-clio-2019-<uuid>". The words are decoration:
// only the trailing UUID identifies the record, so older links with the bare UUID keep working.
export function slugParam(label: string, id: string) {
  const slug = slugify(label);
  return slug ? `${slug}-${id}` : id;
}

export function idFromParam(param: string) {
  return UUID_AT_END.exec(param)?.[0] ?? param;
}

// Address of a car listing: "renault-clio-2019-1042". The words are decoration: the short number the database
// gave the listing identifies it, so the address survives a title change.
export function listingParam(listing: { title: string; ref: number }) {
  const slug = slugify(listing.title);
  return slug ? `${slug}-${listing.ref}` : String(listing.ref);
}

const REF_AT_END = /(?:^|-)(\d{1,15})$/;

// What identifies the listing in an address: its short number, or the UUID of links made before the numbers.
export function listingKeyFromParam(param: string) {
  return UUID_AT_END.exec(param)?.[0] ?? REF_AT_END.exec(param)?.[1] ?? param;
}

export function clip(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export function pathWithSearch(path: string, search: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

type JsonLd = Record<string, unknown>;

export function seoHead(input: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string | undefined;
  jsonLd?: JsonLd[];
  noindex?: boolean;
}) {
  const url = absoluteUrl(input.path);
  const description = clip(input.description);
  // A picture stored as a site path ("/…", such as a blog cover) is served by the site itself.
  const own = input.image?.startsWith("https://")
    ? input.image
    : input.image?.startsWith("/")
      ? absoluteUrl(input.image)
      : undefined;
  const image = own ?? SHARE_IMAGE.url;
  return {
    meta: [
      { title: input.title },
      { name: "description", content: description },
      { property: "og:title", content: input.title },
      { property: "og:description", content: description },
      { property: "og:type", content: input.type ?? "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: image },
      // With the size declared, Facebook shows the large picture from the very first share.
      ...(own
        ? []
        : [
            { property: "og:image:width", content: SHARE_IMAGE.width },
            { property: "og:image:height", content: SHARE_IMAGE.height },
            { property: "og:image:alt", content: "Sayara — voitures d'occasion et voitures neuves en Tunisie" },
          ]),
      { name: "twitter:image", content: image },
      ...(input.noindex ? [{ name: "robots", content: "noindex" }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: (input.jsonLd ?? []).map((data) => ({
      type: "application/ld+json",
      // "<" is escaped so that text typed by a seller can never close the script tag.
      children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(
        /</g,
        "\\u003c",
      ),
    })),
  };
}

export function noindexHead(title: string) {
  return { meta: [{ title }, { name: "robots", content: "noindex" }] };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const organization = { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/` };
const publisher = {
  ...organization,
  logo: { "@type": "ImageObject", url: absoluteUrl(logo.url) },
};

export function websiteJsonLd(): JsonLd[] {
  return [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: "fr-TN",
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/annonces?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    { ...organization, areaServed: "TN" },
  ];
}

// Only facts stored on the record are published; an empty field is left out rather than guessed.
export function vehicleJsonLd(input: {
  name: string;
  path: string;
  brand: string;
  model: string;
  price: number;
  currency: string;
  images: string[];
  description?: string;
  year?: number;
  mileage?: number;
  fuel?: string;
  gearbox?: string;
  color?: string;
  bodyType?: string;
  used: boolean;
  sold?: boolean;
  fromPrice?: boolean;
  seller?: { name: string; professional: boolean };
}): JsonLd {
  const url = absoluteUrl(input.path);
  const images = input.images.filter((image) => image.startsWith("https://"));
  return {
    "@type": "Car",
    name: input.name,
    url,
    brand: { "@type": "Brand", name: input.brand },
    model: input.model,
    itemCondition: input.used
      ? "https://schema.org/UsedCondition"
      : "https://schema.org/NewCondition",
    ...(images.length ? { image: images } : {}),
    ...(input.description ? { description: clip(input.description, 500) } : {}),
    ...(input.year ? { vehicleModelDate: String(input.year) } : {}),
    ...(input.used && input.mileage !== undefined
      ? {
          mileageFromOdometer: {
            "@type": "QuantitativeValue",
            value: input.mileage,
            unitCode: "KMT",
          },
        }
      : {}),
    ...(input.fuel ? { fuelType: input.fuel } : {}),
    ...(input.gearbox ? { vehicleTransmission: input.gearbox } : {}),
    ...(input.color ? { color: input.color } : {}),
    ...(input.bodyType ? { bodyType: input.bodyType } : {}),
    offers: {
      "@type": input.fromPrice ? "AggregateOffer" : "Offer",
      ...(input.fromPrice ? { lowPrice: input.price } : { price: input.price }),
      priceCurrency: input.currency,
      url,
      availability: input.sold ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      ...(input.seller
        ? {
            seller: {
              "@type": input.seller.professional ? "AutoDealer" : "Person",
              name: input.seller.name,
            },
          }
        : {}),
    },
  };
}

export function articleJsonLd(input: {
  title: string;
  description: string;
  path: string;
  image: string;
  publishedAt: string;
  modifiedAt?: string | null;
  section?: string;
  wordCount?: number;
}): JsonLd {
  // A cover stored as a site path ("/…") is declared with the site address, as in the share tags.
  const image = input.image.startsWith("https://")
    ? input.image
    : input.image.startsWith("/")
      ? absoluteUrl(input.image)
      : undefined;
  return {
    "@type": "BlogPosting",
    headline: input.title,
    description: clip(input.description, 300),
    url: absoluteUrl(input.path),
    mainEntityOfPage: absoluteUrl(input.path),
    datePublished: input.publishedAt,
    dateModified: input.modifiedAt ?? input.publishedAt,
    inLanguage: "fr",
    ...(input.section ? { articleSection: input.section } : {}),
    ...(input.wordCount ? { wordCount: input.wordCount } : {}),
    ...(image ? { image: [image] } : {}),
    author: organization,
    publisher,
  };
}
