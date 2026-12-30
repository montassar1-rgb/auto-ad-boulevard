import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Cog, MapPin, MessageCircle, Phone } from "lucide-react";
import { SellerBadge } from "@/components/seller-badge";
import { ShareButtons } from "@/components/share-buttons";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/listings";
import {
  formatPartPrice,
  partCategoriesQueryOptions,
  partCategoryLabel,
  partConditionLabel,
  partQueryOptions,
  partVehicle,
} from "@/lib/parts";
import { idFromParam, noindexHead, seoHead, slugParam } from "@/lib/seo";
import { whatsappLink } from "@/lib/services";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pieces-detachees/$id")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const [part, categories] = await Promise.all([
      context.queryClient.ensureQueryData(partQueryOptions(idFromParam(params.id))),
      context.queryClient.ensureQueryData(partCategoriesQueryOptions),
    ]);
    return { part, categories };
  },
  head: ({ loaderData }) =>
    loaderData
      ? seoHead({
          title: `${loaderData.part.title} — ${partCategoryLabel(loaderData.part.subcategory, loaderData.categories)} à ${loaderData.part.city} | Sayara`,
          description: loaderData.part.description,
          path: `/pieces-detachees/${slugParam(loaderData.part.title, loaderData.part.id)}`,
          image: loaderData.part.images[0],
          noindex: loaderData.part.status !== "active",
        })
      : noindexHead("Pièce introuvable — Sayara"),
  component: PartPage,
  errorComponent: () => (
    <Missing text="Cette pièce n'a pas pu être chargée. Rechargez la page pour réessayer." />
  ),
  notFoundComponent: () => <Missing text="Cette annonce n'existe pas ou n'est plus en ligne." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Pièce introuvable</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/pieces-detachees" search={{}}>
          Voir toutes les pièces
        </Link>
      </Button>
    </div>
  );
}

const card = "rounded-2xl border border-border bg-card p-6";

function PartPage() {
  const { id } = Route.useParams();
  const { data: part } = useSuspenseQuery(partQueryOptions(idFromParam(id)));
  const { data: categories } = useSuspenseQuery(partCategoriesQueryOptions);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const cover = selectedPhoto && part.images.includes(selectedPhoto) ? selectedPhoto : part.images[0];
  const tel = `tel:${part.phone.replace(/[^\d+]/g, "")}`;
  const place = `${part.city}${part.delegation ? `, ${part.delegation}` : ""}`;
  const vehicle = partVehicle(part);
  const details = [
    { label: "État", value: partConditionLabel(part.condition) },
    { label: "Catégorie", value: partCategoryLabel(part.category, categories) },
    { label: "Sous-catégorie", value: partCategoryLabel(part.subcategory, categories) },
    { label: "Référence", value: part.reference },
    { label: "Véhicule compatible", value: vehicle },
    { label: "Motorisation", value: part.engine },
    { label: "Numéro de châssis (VIN)", value: part.vin },
  ].filter((d) => d.value);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pieces-detachees"
          search={{}}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Toutes les pièces
        </Link>
        <nav aria-label="Fil d’Ariane" className="min-w-0 text-sm text-muted-foreground">
          <Link to="/pieces-detachees" search={{}} className="hover:underline">
            Pièces détachées
          </Link>
          {" › "}
          <Link to="/pieces-detachees" search={{ categorie: part.category }} className="hover:underline">
            {partCategoryLabel(part.category, categories)}
          </Link>
          {" › "}
          <Link
            to="/pieces-detachees"
            search={{ categorie: part.category, sous: part.subcategory }}
            className="hover:underline"
          >
            {partCategoryLabel(part.subcategory, categories)}
          </Link>
        </nav>
      </div>

      {part.status !== "active" ? (
        <p className="mt-4 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Cette annonce n'est pas en ligne : elle n'est visible que par son auteur et l'administrateur.
        </p>
      ) : null}

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 content-start gap-6">
          <section className={cn(card, "min-w-0")}>
            <div className="aspect-[3/2] overflow-hidden rounded-2xl bg-muted">
              {cover ? (
                <img
                  src={cover}
                  alt={part.title}
                  width={1280}
                  height={853}
                  fetchPriority="high"
                  className="size-full object-contain"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground">
                  <Cog className="size-16" aria-hidden="true" />
                </div>
              )}
            </div>
            {part.images.length > 1 ? (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {part.images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSelectedPhoto(src)}
                    aria-label={`Photo ${i + 1}`}
                    aria-pressed={src === cover}
                    className={cn(
                      "size-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2",
                      src === cover ? "border-primary" : "border-transparent opacity-70",
                    )}
                  >
                    <img
                      src={src}
                      alt=""
                      width={80}
                      height={80}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </section>

          <section className={cn(card, "min-w-0")}>
            <h2 className="text-lg font-bold">Description</h2>
            <p className="mt-2 break-words whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">
              {part.description}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">Publiée le {formatDate(part.created_at)}</p>
          </section>
        </div>

        <aside className="grid min-w-0 content-start gap-6">
          <section className={cn(card, "grid gap-3")}>
            <p className="text-sm font-semibold text-primary">
              {partCategoryLabel(part.subcategory, categories)}
            </p>
            <h1 className="text-2xl font-extrabold break-words">{part.title}</h1>
            <p className="text-3xl font-extrabold text-price">{formatPartPrice(part.price)}</p>
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <SellerBadge type={part.seller_type} />
              <span className="font-semibold text-foreground">{part.seller_name}</span>
            </p>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" /> {place}
            </p>
            <Button asChild>
              <a href={tel}>
                <Phone /> Appeler ({part.phone})
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={whatsappLink(part.phone)} target="_blank" rel="noopener noreferrer">
                <MessageCircle /> Contacter sur WhatsApp
              </a>
            </Button>
            {part.status === "active" ? <ShareButtons title={part.title} /> : null}
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold">Caractéristiques</h2>
            <dl className="mt-3 grid gap-3 text-sm">
              {details.map((d) => (
                <div key={d.label}>
                  <dt className="text-xs text-muted-foreground">{d.label}</dt>
                  <dd className="break-words font-medium">{d.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Vérifiez la compatibilité de la pièce avec votre véhicule auprès du vendeur avant l'achat.
            </p>
          </section>

        </aside>
      </div>
    </div>
  );
}
