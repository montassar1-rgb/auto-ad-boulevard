import { z } from "zod/v4";

/** Schemas of the operations the Sayara phone app calls. Installed builds depend on every field here. */
export const PageInput = z.object({
  q: z.string().trim().max(60).optional(),
  offset: z.number().int().min(0).max(5000).optional(),
});

export const ListingCard = z.object({
  id: z.uuid(),
  title: z.string(),
  price: z.number(),
  currency: z.string(),
  year: z.number(),
  mileage: z.number(),
  fuel: z.string(),
  city: z.string(),
  sellerType: z.string(),
  sellerName: z.string(),
  image: z.string().nullable(),
  urgent: z.boolean(),
  featured: z.boolean(),
});

export const ListingDetail = ListingCard.extend({
  images: z.array(z.string()),
  brand: z.string(),
  model: z.string(),
  condition: z.string(),
  gearbox: z.string(),
  color: z.string().nullable(),
  bodyType: z.string().nullable(),
  delegation: z.string().nullable(),
  fiscalHp: z.number().nullable(),
  originCountry: z.string().nullable(),
  /** Empty when the seller hides the number. */
  phone: z.string(),
  /** The seller's account, so the app hides « Envoyer un message » on the caller's own listing. */
  sellerId: z.guid(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const NewCarCard = z.object({
  id: z.uuid(),
  brand: z.string(),
  model: z.string(),
  priceFrom: z.number(),
  fuel: z.string(),
  bodyType: z.string(),
  image: z.string().nullable(),
});

export const NewCarDetail = NewCarCard.extend({
  description: z.string(),
  engine: z.string(),
  gearbox: z.string(),
  powerHp: z.number().nullable(),
  dealerName: z.string().nullable(),
  images: z.array(z.string()),
  versions: z.array(z.object({ id: z.uuid(), name: z.string(), price: z.number() })),
});

export const ServiceCard = z.object({
  id: z.uuid(),
  title: z.string(),
  categoryLabel: z.string(),
  providerName: z.string(),
  professional: z.boolean(),
  logo: z.string().nullable(),
  city: z.string(),
  delegation: z.string().nullable(),
  image: z.string().nullable(),
});

export const ServiceDetail = ServiceCard.extend({
  description: z.string(),
  address: z.string(),
  phone: z.string(),
  images: z.array(z.string()),
  hours: z.array(z.object({ label: z.string(), time: z.string() })),
});

/** A charging place. Tariffs and sources stay off the public list, as on the site. */
export const ChargingStation = z.object({
  id: z.uuid(),
  name: z.string(),
  region: z.string(),
  delegation: z.string(),
  address: z.string(),
  /** Power and plugs, one per line; empty when unknown. */
  details: z.string(),
  operator: z.string(),
  mapsUrl: z.string(),
});

export const PAGE_SIZE = 20;

/** Keeps letters, digits, spaces and hyphens, so the text is safe inside a filter expression. */
export function searchTerm(q: string | undefined): string {
  return (q ?? "").replace(/[^\p{L}\p{N} -]/gu, " ").replace(/\s+/g, " ").trim();
}

/** The offset of the next page, or null when this page was the last one. */
export function nextOffset(offset: number, received: number): number | null {
  return received < PAGE_SIZE ? null : offset + received;
}
