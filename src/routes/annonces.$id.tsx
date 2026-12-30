import {
  breadcrumbJsonLd,
  listingKeyFromParam,
  listingParam,
  noindexHead,
  seoHead,
  vehicleJsonLd,
} from "@/lib/seo";
import { useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Gauge,
  Globe,
  MapPin,
  MessageCircle,
  Phone,
  PhoneOff,
  Settings2,
} from "lucide-react";
import { CompareButton } from "@/components/compare-button";
import { FavoriteButton } from "@/components/favorite-button";
import { ListingTools } from "@/components/listing-tools";
import { PromotionBadges } from "@/components/promotion-badges";
import { ReportListingButton } from "@/components/report-listing-button";
import { ShareButtons } from "@/components/share-buttons";
import { ListingViewTracker } from "@/components/listing-view-tracker";
import { recordListingInteraction } from "@/lib/listing-statistics";
import { whatsappNumber } from "@/lib/share";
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
  optionLabel,
} from "@/lib/listings";

export const Route = createFileRoute("/annonces/$id")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const listing = await context.queryClient.ensureQueryData(
      listingQueryOptions(listingKeyFromParam(params.id)),
    );
    // Older links (long identifier, former title) move for good to the listing's current address.
    const id = listingParam(listing);
    if (params.id !== id) throw redirect({ to: "/annonces/$id", params: { id }, statusCode: 301 });
    return listing;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Annonce — Sayara");
    const l = loaderData;
    const used = l.condition !== "neuf";
    const path = `/annonces/${listingParam(l)}`;
    const title = `${l.title} — ${formatPrice(l.price, l.currency)} | Sayara`;
    const description = `${l.brand} ${l.model} ${l.year}${used ? `, ${formatKm(l.mileage)}` : ", neuve"}, ${optionLabel(FUELS, l.fuel)}, à ${l.city}. ${formatPrice(l.price, l.currency)}. Vendu par ${l.seller_name.replace(/\.$/, "")}.`;
    const section =
      l.seller_type === "export"
        ? { name: "Voiture Export", path: "/export" }
        : { name: "Voitures d'occasion", path: "/annonces" };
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
          ...(l.color ? { color: l.color } : {}),
          ...(l.body_type ? { bodyType: optionLabel(USED_BODY_TYPES, l.body_type) } : {}),
          used,
          sold: l.status === "sold",
          seller: { name: l.seller_name, professional: l.seller_type !== "particulier" },
        }),
        breadcrumbJsonLd([{ name: "Accueil", path: "/" }, section, { name: l.title, path }]),
      ],
    });
  },
  component: ListingPage,
  errorComponent: () => (
    <Missing text="Cette annonce n'a pas pu être chargée. Rechargez la page pour réessayer." />
  ),
  notFoundComponent: () => <Missing text="Cette annonce n'existe pas ou n'est plus en ligne." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Annonce introuvable</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/annonces">Voir toutes les annonces</Link>
      </Button>
    </div>
  );
}

function ListingPage() {
  const { data: listing } = useSuspenseQuery(
    listingQueryOptions(listingKeyFromParam(Route.useParams().id)),
  );
  const [current, setCurrent] = useState(0);
  const [showPhone, setShowPhone] = useState(false);
  const image = listing.images[current] ?? listing.images[0];
  const photoCount = listing.images.length;
  const shown = current < photoCount ? current : 0;
  const garage = listing.seller_type === "garage";
  const exportSeller = listing.seller_type === "export";
  const whatsapp = listing.phone_visible && listing.phone ? whatsappNumber(listing.phone) : null;

  const specs = [
    ...(exportSeller
      ? [
          {
            icon: Globe,
            label: "Pays d’origine",
            value: listing.origin_country ?? "Non renseigné",
          },
          { icon: Car, label: "État", value: optionLabel(CONDITIONS, listing.condition) },
        ]
      : []),
    { icon: Car, label: "Marque", value: listing.brand },
    { icon: Car, label: "Modèle", value: listing.model },
    { icon: Car, label: "Couleur du véhicule", value: listing.color || "Non renseignée" },
    {
      icon: Car,
      label: "Type de carrosserie",
      value: listing.body_type ? optionLabel(USED_BODY_TYPES, listing.body_type) : "Non renseigné",
    },
    {
      icon: Settings2,
      label: "Cylindrée",
      value: listing.engine_cc ? `${listing.engine_cc} cm³` : "Non renseignée",
    },
    {
      icon: Gauge,
      label: "Puissance fiscale",
      value: listing.fiscal_hp ? `${listing.fiscal_hp} CV` : "Non renseignée",
    },
    { icon: Calendar, label: "Année", value: String(listing.year) },
    { icon: Gauge, label: "Kilométrage", value: formatKm(listing.mileage) },
    { icon: Fuel, label: "Carburant", value: optionLabel(FUELS, listing.fuel) },
    ...(listing.fuel === "electrique"
      ? [
          { icon: Fuel, label: "Batterie", value: listing.battery || "Non renseignée" },
          {
            icon: Fuel,
            label: "Temps de recharge normale (AC)",
            value: listing.recharge_ac || "Non renseigné",
          },
          {
            icon: Fuel,
            label: "Temps de recharge rapide (DC)",
            value: listing.recharge_dc || "Non renseigné",
          },
        ]
      : []),
    { icon: Settings2, label: "Boîte", value: optionLabel(GEARBOXES, listing.gearbox) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <ListingViewTracker id={listing.id} sellerId={listing.user_id} status={listing.status} />
      <Link
        to={exportSeller ? "/export" : "/annonces"}
        search={{}}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />{" "}
        {exportSeller ? "Retour aux voitures export" : "Retour aux annonces"}
      </Link>

      <div className="mt-4 grid gap-5 sm:gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="contents lg:block lg:min-w-0">
          <div className="order-1 min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
            {listing.images.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Photo précédente"
                  onClick={() => setCurrent((shown + photoCount - 1) % photoCount)}
                  className="absolute left-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="size-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Photo suivante"
                  onClick={() => setCurrent((shown + 1) % photoCount)}
                  className="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronRight className="size-6" aria-hidden="true" />
                </button>
              </>
            ) : null}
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
            {listing.description || "Le vendeur n'a pas ajouté de description."}
          </p>
          </div>
        </div>

        <aside className="order-2 min-w-0 lg:order-none lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6">
            {listing.status !== "active" ? (
              <ListingStatusBadge status={listing.status} className="mb-3" />
            ) : null}
            <PromotionBadges
              featuredUntil={listing.featured_until}
              urgentUntil={listing.urgent_until}
              className="mb-3"
            />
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
              {listing.origin_country ? `, ${listing.origin_country}` : ""} · publiée le{" "}
              {formatDate(listing.created_at)}</span>
            </p>

            <div className="mt-6 border-t border-border pt-5">
              <SellerBadge type={listing.seller_type} />
              <p className="mt-2 [overflow-wrap:anywhere] text-lg font-semibold">{listing.seller_name}</p>
              <p className="text-sm text-muted-foreground">
                {exportSeller
                  ? "Vendeur professionnel à l’étranger — véhicule à envoyer en Tunisie"
                  : garage
                    ? "Vendeur professionnel"
                    : "Vente entre particuliers"}
              </p>
              {garage ? <ListingProfessional userId={listing.user_id} /> : null}
              {!listing.phone_visible || !listing.phone ? (
                <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-center">
                  <PhoneOff className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold">Numéro masqué par le vendeur</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Le vendeur a choisi de ne pas afficher son téléphone sur cette annonce.
                  </p>
                </div>
              ) : showPhone ? (
                <>
                  <Button asChild size="lg" className="mt-4 w-full">
                    <a href={`tel:${listing.phone.replace(/[^\d+]/g, "")}`} onClick={() => void recordListingInteraction(listing.id, "phone")}>
                      <Phone /> {listing.phone}
                    </a>
                  </Button>
                  {whatsapp ? (
                    <Button asChild size="lg" variant="outline" className="mt-3 w-full">
                      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
                        <MessageCircle /> Contacter sur WhatsApp
                      </a>
                    </Button>
                  ) : null}
                </>
              ) : (
                <Button
                  size="lg"
                  variant="highlight"
                  className="mt-4 w-full"
                  onClick={() => setShowPhone(true)}
                >
                  <Phone /> Afficher le numéro
                </Button>
              )}
              <ContactSellerButton
                listingId={listing.id}
                sellerId={listing.user_id}
                status={listing.status}
              />
              {listing.status === "active" ? (
                <FavoriteButton listingId={listing.id} full className="mt-3" />
              ) : null}
              {listing.status === "active" && !exportSeller ? (
                <CompareButton listingId={listing.id} full className="mt-3" />
              ) : null}
            </div>
            {listing.status === "active" ? <ListingTools listing={listing} /> : null}
            {listing.status === "active" ? <ShareButtons title={listing.title} /> : null}
            <ReportListingButton
              listingId={listing.id}
              sellerId={listing.user_id}
              status={listing.status}
            />
          </div>
        </aside>
      </div>
      <SimilarListings key={listing.id} listing={listing} />
    </div>
  );
}
