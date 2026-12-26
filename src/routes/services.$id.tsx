import { SellerBadge } from "@/components/seller-badge";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Camera, Clock, MapPin, MessageCircle, Navigation, Phone, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/listings";
import { groupOpeningHours, openingStatus, parseOpeningHours } from "@/lib/opening-hours";
import { logoUrl } from "@/lib/professionals";
import { cn } from "@/lib/utils";
import { idFromParam, noindexHead, seoHead, slugParam } from "@/lib/seo";
import {
  directionsLink,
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

const card = "rounded-2xl border border-border bg-card p-6";

function StatusPill({ open, label }: { open: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-semibold",
        open ? "border-success/30 text-success" : "border-destructive/30 text-destructive",
      )}
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", open ? "bg-success" : "bg-destructive")}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

function ServicePage() {
  const { id } = Route.useParams();
  const { data: service } = useSuspenseQuery(serviceQueryOptions(idFromParam(id)));
  const { data: categories } = useSuspenseQuery(serviceCategoriesQueryOptions);
  const logo = useQuery({
    queryKey: ["professional-logo", service.provider_logo_path],
    queryFn: () => logoUrl(service.provider_logo_path),
    enabled: service.provider_logo_path !== "",
  });
  const hours = parseOpeningHours(service.provider_hours);
  // Open or closed depends on the visitor's clock, so it is worked out in the browser only.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const status = now ? openingStatus(hours, now) : null;
  const tel = `tel:${service.phone.replace(/[^\d+]/g, "")}`;
  const place = `${service.city}${service.delegation ? `, ${service.delegation}` : ""}`;
  const directions = directionsLink(service);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const cover = selectedPhoto && service.images.includes(selectedPhoto) ? selectedPhoto : service.images[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/services"
          search={{}}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Tous les services
        </Link>
        <nav aria-label="Fil d’Ariane" className="min-w-0 text-sm text-muted-foreground">
          <Link to="/services" search={{}} className="hover:underline">
            Services
          </Link>
          {" › "}
          <Link to="/services" search={{ categorie: service.category }} className="hover:underline">
            {serviceCategoryLabel(service.category, categories)}
          </Link>
        </nav>
      </div>

      {service.status !== "active" ? (
        <p className="mt-4 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Cette annonce n'est pas en ligne : elle n'est visible que par son auteur et l'administrateur.
        </p>
      ) : null}

      <header className="mt-4 grid gap-6 rounded-2xl border border-border bg-accent/40 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-card sm:size-24">
            {logo.data ? (
              <img
                src={logo.data}
                alt={`Logo de ${service.provider_name}`}
                width={96}
                height={96}
                className="size-full object-contain"
              />
            ) : (
              <Wrench className="size-9 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            {status ? <StatusPill open={status.open} label={status.label} /> : null}
            <h1 className="mt-2 text-2xl font-extrabold break-words sm:text-3xl">{service.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <SellerBadge type={service.provider_type} />
              <span className="font-semibold text-foreground">{service.provider_name}</span>
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" /> {place}
            </p>
            <a
              href={directions}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <Navigation className="size-4" aria-hidden="true" /> Itinéraire Google Maps
            </a>
          </div>
        </div>
        <div className="grid gap-2 md:w-64">
          <Button asChild size="lg">
            <a href={tel}>
              <Phone /> Appeler ({service.phone})
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href={whatsappLink(service.phone)} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> WhatsApp Direct
            </a>
          </Button>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className={cn(card, "min-w-0 lg:col-start-1")}>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Wrench className="size-5 text-primary" aria-hidden="true" /> Prestation proposée
          </h2>
          <p className="mt-3">
            <Link
              to="/services"
              search={{ categorie: service.category }}
              className="inline-flex rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              {serviceCategoryLabel(service.category, categories)}
            </Link>
          </p>
        </section>

        <section className={cn(card, "min-w-0 lg:col-start-1 lg:row-start-2")}>
          {cover ? (
            <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Camera className="size-5 shrink-0 text-primary" aria-hidden="true" /> Photos
              </h2>
              <span className="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                {service.images.length} photo{service.images.length > 1 ? "s" : ""}
              </span>
            </div>
          ) : null}
          <div className={cn("grid min-w-0 gap-6", cover && "mt-6 md:grid-cols-2")}>
            {cover ? (
              <div className="min-w-0">
                <div className="h-56 overflow-hidden rounded-2xl bg-muted sm:h-72">
                  <img
                    src={cover}
                    alt={service.title}
                    width={1280}
                    height={960}
                    fetchPriority="high"
                    className="size-full object-cover"
                  />
                </div>
                {service.images.length > 1 ? (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {service.images.map((src, i) => (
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
              </div>
            ) : null}
            <div className="min-w-0 rounded-xl border border-border bg-muted/40 p-5">
              <h2 className="text-lg font-bold">Présentation</h2>
              <p className="mt-3 break-words whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">
                {service.description}
              </p>
              <p className="mt-4 text-xs text-muted-foreground">
                Publié le {formatDate(service.created_at)}
              </p>
            </div>
          </div>
        </section>

        <aside className="grid min-w-0 content-start gap-6 lg:col-start-2 lg:row-start-2">
          <section className={cn(card, "grid gap-3")}>
            {hours.length ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-lg font-bold">
                    <Clock className="size-5 text-primary" aria-hidden="true" /> Horaires d’ouverture
                  </h2>
                  {status ? <StatusPill open={status.open} label={status.label} /> : null}
                </div>
                <ul className="grid gap-1 border-t border-border pt-3 text-sm">
                  {groupOpeningHours(hours).map((group) => {
                    const today = status ? group.days.includes(status.today) : false;
                    return (
                      <li
                        key={group.label}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-md px-2 py-1.5",
                          today && "bg-accent font-semibold",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {group.label}
                          {today ? (
                            <span className="rounded bg-primary px-1.5 py-0.5 text-[0.65rem] font-semibold text-primary-foreground">
                              Aujourd’hui
                            </span>
                          ) : null}
                        </span>
                        <span className={group.time === "Fermé" ? "text-muted-foreground" : ""}>
                          {group.time}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <h2 className="text-lg font-bold">Contacter le prestataire</h2>
            )}
            <Button asChild>
              <a href={tel}>
                <Phone /> Appeler ({service.phone})
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={whatsappLink(service.phone)} target="_blank" rel="noopener noreferrer">
                <MessageCircle /> Contacter sur WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={directions} target="_blank" rel="noopener noreferrer">
                <Navigation /> Itinéraire Google Maps
              </a>
            </Button>
          </section>

          <section className={card}>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <MapPin className="size-5 text-primary" aria-hidden="true" /> Localisation
            </h2>
            <dl className="mt-3 grid gap-3 text-sm">
              {service.address ? (
                <div>
                  <dt className="text-xs text-muted-foreground">Adresse</dt>
                  <dd className="break-words font-medium">{service.address}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-muted-foreground">Ville</dt>
                <dd className="font-medium">{place}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
