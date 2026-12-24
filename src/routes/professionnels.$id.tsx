import { absoluteUrl, breadcrumbJsonLd, idFromParam, noindexHead, seoHead, slugParam } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listing-card";
import { ProfessionalLogo } from "@/components/professional-logo";
import {
  professionalQueryOptions,
  professionalListingsQueryOptions,
  parseProfessionalSearch,
} from "@/lib/professionals";
export const Route = createFileRoute("/professionnels/$id")({
  staticData: { sitemap: true },
  validateSearch: (raw: Record<string, unknown>): { page?: number } => {
    const { page } = parseProfessionalSearch(raw);
    return page ? { page } : {};
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ context, params, deps }) => {
    const professional = await context.queryClient.ensureQueryData(
      professionalQueryOptions(idFromParam(params.id)),
    );
    await context.queryClient.ensureQueryData(
      professionalListingsQueryOptions(idFromParam(params.id), deps.page),
    );
    return professional;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return noindexHead("Professional — Sayara");
    const p = loaderData;
    const path = `/professionnels/${slugParam(p.display_name, p.id)}`;
    return seoHead({
      title: `${p.display_name} — Professional seller in ${p.city} | Sayara`,
      description: `Used cars from ${p.display_name}, in ${p.city}${p.full_address ? ` : ${p.full_address}` : ""}.`,
      path,
      jsonLd: [
        {
          "@type": "AutoDealer",
          name: p.display_name,
          url: absoluteUrl(path),
          address: {
            "@type": "PostalAddress",
            ...(p.full_address ? { streetAddress: p.full_address } : {}),
            addressLocality: p.city,
            addressCountry: "TN",
          },
        },
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Showrooms", path: "/professionnels" },
          { name: p.display_name, path },
        ]),
      ],
    });
  },
  component: ProfessionalPage,
  errorComponent: () => (
    <p className="p-8">The page could not be loaded. Reload to try again.</p>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold">Professional not found</h1>
      <p className="mt-2 text-muted-foreground">This page does not exist or is no longer published.</p>
      <Link to="/professionnels" search={{}} className="mt-4 inline-block text-primary">
        Back to professionals
      </Link>
    </div>
  ),
});
function ProfessionalPage() {
  const id = idFromParam(Route.useParams().id);
  const search = Route.useSearch();
  const page = search.page ?? 1;
  const navigate = Route.useNavigate();
  const { data: p } = useSuspenseQuery(professionalQueryOptions(id));
  const { data } = useSuspenseQuery(professionalListingsQueryOptions(id, page));
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/professionnels" search={{}} className="text-sm text-muted-foreground">
        Back to professionals
      </Link>
      <section className="mt-5 grid gap-6 rounded-2xl border border-border bg-card p-6 sm:flex sm:items-center">
        <ProfessionalLogo url={p.logo_url} name={p.display_name} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-primary">Professional seller</p>
          <h1 className="mt-1 text-3xl font-extrabold break-words">{p.display_name}</h1>
          <p className="mt-3 flex gap-2 text-muted-foreground">
            <MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <span className="break-words">
              {p.full_address || "Full address not yet provided"} · {p.city}
            </span>
          </p>
          <Button asChild className="mt-4">
            <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>
              <Phone />
              {p.phone}
            </a>
          </Button>
        </div>
      </section>
      <h2 className="mt-8 text-2xl font-bold">Their used car listings</h2>
      <p className="mt-2 text-muted-foreground">
        {data.count} listing{data.count > 1 ? "s" : ""} online
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {data.items.map((l, i) => (
          <ListingCard key={l.id} listing={l} eager={i < 4} />
        ))}
      </div>
      {!data.items.length ? (
        <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          No live listings yet.
        </p>
      ) : null}
      {page > 1 || data.count > 12 ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => void navigate({ to: ".", search: { page: page - 1 } })}
          >
            Previous
          </Button>
          <span>Page {page}</span>
          <Button
            variant="outline"
            disabled={page * 12 >= data.count}
            onClick={() => void navigate({ to: ".", search: { page: page + 1 } })}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}
