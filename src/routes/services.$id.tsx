import { SellerBadge } from "@/components/seller-badge";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/listings";
import { idFromParam, noindexHead, seoHead, slugParam } from "@/lib/seo";
import {
  serviceCategoriesQueryOptions,
  serviceCategoryLabel,
  serviceQueryOptions,
  whatsappLink,
} from "@/lib/services";

export const Route = createFileRoute("/services/$id")({
  staticData: { sitemap: true },
  loader: async ({ context, params }) => {
    const [service, categories] = await Promise.all([
      context.queryClient.ensureQueryData(serviceQueryOptions(idFromParam(params.id))),
      context.queryClient.ensureQueryData(serviceCategoriesQueryOptions),
    ]);
    return { service, categories };
  },
  head: ({ loaderData }) =>
    loaderData
      ? seoHead({
          title: `${loaderData.service.title} — ${serviceCategoryLabel(loaderData.service.category, loaderData.categories)} à ${loaderData.service.city} | Sayara`,
          description: loaderData.service.description,
          path: `/services/${slugParam(loaderData.service.title, loaderData.service.id)}`,
          noindex: loaderData.service.status !== "active",
        })
      : noindexHead("Service introuvable — Sayara"),
  component: ServicePage,
  errorComponent: () => (
    <Missing text="Ce service n'a pas pu être chargé. Rechargez la page pour réessayer." />
  ),
  notFoundComponent: () => <Missing text="Ce service n'existe pas ou n'est plus en ligne." />,
});

function Missing({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Service introuvable</h1>
      <p className="mt-2 text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/services" search={{}}>
          Voir tous les services
        </Link>
      </Button>
    </div>
  );
}

function ServicePage() {
  const { id } = Route.useParams();
  const { data: service } = useSuspenseQuery(serviceQueryOptions(idFromParam(id)));
  const { data: categories } = useSuspenseQuery(serviceCategoriesQueryOptions);
  const [cover, ...others] = service.images;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        to="/services"
        search={{}}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Tous les services
      </Link>
      <p className="mt-4 text-sm font-semibold text-primary">
        <Link to="/services" search={{ categorie: service.category }} className="hover:underline">
          {serviceCategoryLabel(service.category, categories)}
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-extrabold break-words sm:text-4xl">{service.title}</h1>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-muted-foreground">
        <SellerBadge type={service.provider_type} />
        {service.provider_name} · publié le {formatDate(service.created_at)}
      </p>
      {service.status !== "active" ? (
        <p className="mt-4 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Cette annonce n'est pas en ligne : elle n'est visible que par son auteur et l'administrateur.
        </p>
      ) : null}

      {cover ? (
        <div className="mt-6 grid gap-3">
          <img
            src={cover}
            alt={service.title}
            width={1280}
            height={960}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-2xl bg-muted object-cover"
          />
          {others.length ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {others.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={`${service.title}, photo ${i + 2}`}
                  width={320}
                  height={240}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-lg bg-muted object-cover"
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0 rounded-2xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Description</h2>
          <p className="mt-3 break-words whitespace-pre-line text-muted-foreground">
            {service.description}
          </p>
        </section>
        <aside className="grid content-start gap-3 rounded-2xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Contacter le prestataire</h2>
          <p className="flex gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="break-words">
              {service.address ? `${service.address} · ` : ""}
              {service.city}
              {service.delegation ? `, ${service.delegation}` : ""}
            </span>
          </p>
          <Button asChild>
            <a href={`tel:${service.phone.replace(/[^\d+]/g, "")}`}>
              <Phone /> {service.phone}
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={whatsappLink(service.phone)} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> WhatsApp
            </a>
          </Button>
        </aside>
      </div>
    </div>
  );
}
