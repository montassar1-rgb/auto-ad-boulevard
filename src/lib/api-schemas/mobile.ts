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
  /** The seller's own text; empty when none was written. */
  description: z.string(),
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

/** One version's spec sheet as the site shows it: only filled lines, values with their unit. */
export const NewCarVersionSheet = z.object({
  id: z.uuid(),
  carId: z.uuid(),
  brand: z.string(),
  model: z.string(),
  name: z.string(),
  price: z.number(),
  dealerName: z.string().nullable(),
  images: z.array(z.string()),
  sections: z.array(z.object({ title: z.string(), rows: z.array(z.object({ label: z.string(), value: z.string() })) })),
  equipment: z.array(z.object({ label: z.string(), items: z.array(z.string()) })),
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

/** A spare-part ad. `price` is null when the seller gives it on request. */
export const PartCard = z.object({
  id: z.uuid(),
  title: z.string(),
  /** The sub-category, such as « Plaquettes de frein ». */
  categoryLabel: z.string(),
  /** « Neuf » or « Occasion ». */
  conditionLabel: z.string(),
  /** Brand, model and year the part fits; empty when the seller named none. */
  vehicle: z.string(),
  reference: z.string(),
  price: z.number().nullable(),
  sellerName: z.string(),
  professional: z.boolean(),
  city: z.string(),
  delegation: z.string().nullable(),
  image: z.string().nullable(),
});

export const PartDetail = PartCard.extend({
  familyLabel: z.string(),
  description: z.string(),
  engine: z.string(),
  vin: z.string(),
  phone: z.string(),
  images: z.array(z.string()),
});

/** The part families in their order, each with its sub-categories. */
export const PartFamilies = z.array(
  z.object({ value: z.string(), label: z.string(), children: z.array(z.object({ value: z.string(), label: z.string() })) }),
);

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

/** A professional seller approved on Sayara, with its public business contact details. */
export const Showroom = z.object({
  id: z.guid(),
  name: z.string(),
  city: z.string(),
  address: z.string(),
  phone: z.string(),
  logo: z.string().nullable(),
  listingsCount: z.number(),
});

/** The choices of the search lists: models inside their brand, delegations inside their governorate. */
export const SearchChoices = z.object({
  brands: z.array(z.object({ name: z.string(), models: z.array(z.string()) })),
  regions: z.array(z.object({ name: z.string(), delegations: z.array(z.string()) })),
});

/** Groups catalogue rows into brands with their models, both sorted and without duplicates. */
export function groupModels(rows: { brand: string; model: string }[]): { name: string; models: string[] }[] {
  const byBrand = new Map<string, Set<string>>();
  for (const row of rows) {
    if (!row.brand) continue;
    const models = byBrand.get(row.brand) ?? new Set<string>();
    if (row.model) models.add(row.model);
    byBrand.set(row.brand, models);
  }
  return [...byBrand]
    .sort(([a], [b]) => a.localeCompare(b, "fr"))
    .map(([name, models]) => ({ name, models: [...models].sort((a, b) => a.localeCompare(b, "fr", { numeric: true })) }));
}

export const PAGE_SIZE = 20;

/** Keeps letters, digits, spaces and hyphens, so the text is safe inside a filter expression. */
export function searchTerm(q: string | undefined): string {
  return (q ?? "").replace(/[^\p{L}\p{N} -]/gu, " ").replace(/\s+/g, " ").trim();
}

/** The offset of the next page, or null when this page was the last one. */
export function nextOffset(offset: number, received: number): number | null {
  return received < PAGE_SIZE ? null : offset + received;
}

const FormOption = z.object({ value: z.string(), label: z.string() });

/** One line of a form the phone draws as described, so the site can change a form without a new app build. */
export const FormField = z.object({
  name: z.string(),
  label: z.string(),
  /** `text`, `number`, `phone`, `long`, `code`, `choice` or `switch`; the phone draws anything else as text. */
  type: z.string(),
  required: z.boolean(),
  placeholder: z.string(),
  value: z.string(),
  maxLength: z.number().nullable(),
  options: z.array(FormOption),
  /** The field whose value picks this field's choices, such as the brand for a model. */
  parent: z.string().nullable(),
  optionsByParent: z.array(z.object({ parent: z.string(), options: z.array(FormOption) })),
  freeText: z.boolean(),
  onlyWhen: z.object({ field: z.string(), value: z.string() }).nullable(),
});

/** What the Publier page shows a member: the ad form, the profile to fill in first, or why they cannot publish. */
export const PublishForm = z.object({
  /** `annonce`, `profil` or `bloque`. */
  step: z.string(),
  title: z.string(),
  intro: z.string(),
  submitLabel: z.string(),
  sections: z.array(z.object({ title: z.string(), fields: z.array(FormField) })),
  maxPhotos: z.number(),
});

export const AdKindInput = z.enum(["voiture", "service", "piece"]);
/** The values of a form, keyed by field name, as the member typed them. */
export const FormValues = z.record(z.string().max(40), z.string().max(4000));
