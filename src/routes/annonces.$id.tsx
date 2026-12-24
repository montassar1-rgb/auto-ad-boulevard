import { countryLabel } from "@/lib/export-countries";
import { breadcrumbJsonLd, idFromParam, noindexHead, seoHead, slugParam, vehicleJsonLd } from "@/lib/seo";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  Car,
  Fuel,
  Gauge,
  Globe,
  MapPin,
  Phone,
  PhoneOff,
  Settings2,
} from "lucide-react";
import { ListingProfessional } from "@/components/listing-professional";
import { ContactSellerButton } from "@/components/contact-seller-button";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { SimilarListings } from "@/components/similar-listings";
import { SellerBadge } from "@/components/seller-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CONDITIONS,
  FUELS,
  GEARBOXES,
  USED_BODY_TYPES,
  formatDate,
  formatKm,
  formatPrice,
  listingQueryOptions,
  colorLabel,
  optionLabel,
} from "@/lib/listings";

export const Route = createFileRoute("/annonces/$id")({
  staticData: { sitemap: true },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(listingQueryOptions(idFromParam(params.id))),
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Listing — Sayara");
    const l = loaderData;
    const used = l.condition !== "neuf";
    const path = `/annonces/${slugParam(l.title, l.id)}`;
    const title = `${l.title} — ${formatPrice(l.price, l.currency)} | Sayara`;
    const description = `${l.brand} ${l.model} ${l.year}${used ? `, ${formatKm(l.mileage)}` : ", new"}, ${optionLabel(FUELS, l.fuel)}, in ${l.city}. ${formatPrice(l.price, l.currency)}. Sold by ${l.seller_name.replace(/\.$/, "")}.`;
    const section =
      l.seller_type === "export"
        ? { name: "Export cars", path: "/export" }
        : { name: "Used cars", path: "/annonces" };
    return seoHead({
      title,
      description,
      path,
      type: "article",
      image: l.images[0],
      noindex: l.status !== "active",
      jsonLd: [
        vehicleJsonLd({
          name: l.title,
          path,
          brand: l.brand,
          model: l.model,
          price: l.price,
          currency: l.currency,
          images: l.images,
          description: l.description,
          year: l.year,
          mileage: l.mileage,
          fuel: optionLabel(FUELS, l.fuel),
          gearbox: optionLabel(GEARBOXES, l.gearbox),
          ...(l.color ? { color: colorLabel(l.color) } : {}),
          ...(l.body_type ? { bodyType: optionLabel(USED_BODY_TYPES, l.body_type) } : {}),
          used,
          sold: l.status === "sold",
          seller: { name: l.seller_name, professional: l.seller_type !== "particulier" },
        }),
        breadcrumbJsonLd([{ name: "Home", path: "/" }, section, { name: l.title, path }]),
      ],
    });
  },
  component: ListingPage,
  errorComponent: () => (
    <Missing text="This listing could not be loaded. Reload the page to try again." />
  ),
  notFoundComponent: () => <Missing text="This listing does not exist or is no longer online." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Listing not found</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/annonces">View all listings</Link>
      </Button>
    </div>
  );
}

function ListingPage() {
  const id = idFromParam(Route.useParams().id);
  const { data: listing } = useSuspenseQuery(listingQueryOptions(id));
  const [current, setCurrent] = useState(0);
  const [showPhone, setShowPhone] = useState(false);
  const image = listing.images[current] ?? listing.images[0];
  const garage = listing.seller_type === "garage";
  const exportSeller = listing.seller_type === "export";

  const specs = [
    ...(exportSeller
      ? [
          {
            icon: Globe,
            label: "Country of origin",
            value: listing.origin_country ? countryLabel(listing.origin_country) : "Not specified",
          },
          { icon: Car, label: "Status", value: optionLabel(CONDITIONS, listing.condition) },
        ]
      : []),
    { icon: Car, label: "Brand", value: listing.brand },
    { icon: Car, label: "Model", value: listing.model },
    { icon: Car, label: "Vehicle colour", value: listing.color ? colorLabel(listing.color) : "Not specified" },
    {
      icon: Car,
      label: "Body type",
      value: listing.body_type ? optionLabel(USED_BODY_TYPES, listing.body_type) : "Not specified",
    },
    {
      icon: Settings2,
      label: "Engine capacity",
      value: listing.engine_cc ? `${listing.engine_cc} cm³` : "Not specified",
    },
    {
      icon: Gauge,
      label: "Tax horsepower",
      value: listing.fiscal_hp ? `${listing.fiscal_hp} CV` : "Not specified",
    },
    { icon: Calendar, label: "Year", value: String(listing.year) },
    { icon: Gauge, label: "Mileage", value: formatKm(listing.mileage) },
    { icon: Fuel, label: "Fuel", value: optionLabel(FUELS, listing.fuel) },
    ...(listing.fuel === "electrique"
      ? [
          { icon: Fuel, label: "Battery", value: listing.battery || "Not specified" },
          {
            icon: Fuel,
            label: "Standard charging time (AC)",
            value: listing.recharge_ac || "Not specified",
          },
          {
            icon: Fuel,
            label: "Fast charging time (DC)",
            value: listing.recharge_dc || "Not specified",
          },
        ]
      : []),
    { icon: Settings2, label: "Transmission", value: optionLabel(GEARBOXES, listing.gearbox) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link
        to={exportSeller ? "/export" : "/annonces"}
        search={{}}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />{" "}
        {exportSeller ? "Back to export cars" : "Back to listings"}
      </Link>

      <div className="mt-4 grid gap-5 sm:gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="contents lg:block lg:min-w-0">
          <div className="order-1 min-w-0">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
            {image ? (
              <img
                src={image}
                alt={listing.title}
                width={1200}
                height={900}
                fetchPriority="high"
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <Car className="size-16" aria-hidden="true" />
              </div>
            )}
          </div>
          {listing.images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {listing.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={`Photo ${i + 1}`}
                  aria-pressed={i === current}
                  className={cn(
                    "size-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2",
                    i === current ? "border-primary" : "border-transparent opacity-70",
                  )}
                >
                  <img src={src} alt="" width={80} height={80} loading="lazy" decoding="async" className="size-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
          </div>

          <div className="order-3 min-w-0">
          <div className="grid grid-cols-2 gap-2 sm:mt-6 sm:grid-cols-4 sm:gap-3">
            {specs.map((s) => (
              <div key={s.label} className="min-w-0 rounded-xl border border-border bg-card p-3 sm:p-4">
                <s.icon className="size-5 text-primary" aria-hidden="true" />
                <p className="mt-2 text-xs text-muted-foreground">{s.label}</p>
                <p className="[overflow-wrap:anywhere] text-sm font-semibold sm:text-base">{s.value}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-8 text-xl font-bold">Description</h2>
          <p className="mt-3 [overflow-wrap:anywhere] leading-relaxed whitespace-pre-line text-muted-foreground">
            {listing.description || "The seller has not added a description."}
          </p>
          </div>
        </div>

        <aside className="order-2 min-w-0 lg:order-none lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6">
            {listing.status !== "active" ? (
              <ListingStatusBadge status={listing.status} className="mb-3" />
            ) : null}
            <h1 className="[overflow-wrap:anywhere] text-2xl leading-tight font-bold">{listing.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {listing.brand} {listing.model}
            </p>
            <p className="mt-4 [overflow-wrap:anywhere] font-display text-3xl font-extrabold text-price sm:text-4xl">
              {formatPrice(listing.price, listing.currency)}
            </p>
            <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span className="min-w-0 [overflow-wrap:anywhere]">{listing.city}
              {listing.delegation ? ` · ${listing.delegation}` : ""}
              {listing.origin_country ? `, ${countryLabel(listing.origin_country)}` : ""} · published on{" "}
              {formatDate(listing.created_at)}</span>
            </p>

            <div className="mt-6 border-t border-border pt-5">
              <SellerBadge type={listing.seller_type} />
              <p className="mt-2 [overflow-wrap:anywhere] text-lg font-semibold">{listing.seller_name}</p>
              <p className="text-sm text-muted-foreground">
                {exportSeller
                  ? "Professional seller abroad — vehicle for shipment to Tunisia"
                  : garage
                    ? "Professional seller"
                    : "Private sale"}
              </p>
              {garage ? <ListingProfessional userId={listing.user_id} /> : null}
              {!listing.phone_visible || !listing.phone ? (
                <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-center">
                  <PhoneOff className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold">Phone number hidden by seller</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The seller chose not to display their phone number on this listing.
                  </p>
                </div>
              ) : showPhone ? (
                <Button asChild size="lg" className="mt-4 w-full">
                  <a href={`tel:${listing.phone.replace(/[^\d+]/g, "")}`}>
                    <Phone /> {listing.phone}
                  </a>
                </Button>
              ) : (
                <Button
                  size="lg"
                  variant="highlight"
                  className="mt-4 w-full"
                  onClick={() => setShowPhone(true)}
                >
                  <Phone /> Show phone number
                </Button>
              )}
              <ContactSellerButton
                listingId={listing.id}
                sellerId={listing.user_id}
                status={listing.status}
              />
            </div>
          </div>
        </aside>
      </div>
      <SimilarListings key={listing.id} listing={listing} />
    </div>
  );
}
