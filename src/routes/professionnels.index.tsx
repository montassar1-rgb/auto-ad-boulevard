import { seoHead, slugParam } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CitySelect } from "@/components/city-select";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MapPin, Phone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProfessionalLogo } from "@/components/professional-logo";
import { parseProfessionalSearch, professionalsQueryOptions } from "@/lib/professionals";
const title = "Showrooms and professional car sellers in Tunisia | Sayara";
const description =
  "Discover professional sellers in Tunisia, their addresses, contact details and used car listings.";
export const Route = createFileRoute("/professionnels/")({
  staticData: { sitemap: true },
  validateSearch: parseProfessionalSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(professionalsQueryOptions(deps)),
  head: () => seoHead({ title, description, path: "/professionnels" }),
  component: ProfessionalsPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16">
      The directory could not be loaded. Reload the page to try again.
    </p>
  ),
  notFoundComponent: () => <p className="p-8">Page not found.</p>,
});
function ProfessionalsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(professionalsQueryOptions(search));
  const page = search.page ?? 1;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
        <p className="text-sm font-semibold text-primary">The Sayara directory</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Automotive professionals</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Find a professional seller near you and discover their used cars.
        </p>
      </div>
      <form
        key={`${search.q ?? ""}-${search.ville ?? ""}`}
        className="mt-6 grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void navigate({ to: ".", search: parseProfessionalSearch(Object.fromEntries(form)) });
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="professional-search">Professional seller name</Label>
          <Input
            id="professional-search"
            name="q"
            defaultValue={search.q ?? ""}
            placeholder="Search for a business"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="professional-city-search">City</Label>
          <CitySelect
            id="professional-city-search"
            name="ville"
            defaultValue={search.ville ?? ""}
          />
        </div>
        <Button type="submit">Search</Button>
      </form>
      {search.q || search.ville ? (
        <Link
          to="/professionnels"
          search={{}}
          className="mt-3 inline-block text-sm font-medium text-primary"
        >
          Clear filters
        </Link>
      ) : null}
      <p className="mt-6 text-sm text-muted-foreground">
        {data.count} professional{data.count > 1 ? "s" : ""}
        {search.q || search.ville ? "for your search" : "in the directory"}
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((p) => (
          <article
            key={p.id}
            className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-6 shadow-card"
          >
            <ProfessionalLogo url={p.logo_url} name={p.display_name} />
            <h2 className="mt-4 text-xl font-bold break-words">{p.display_name}</h2>
            <p className="mt-2 flex gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="break-words">
                {p.full_address || "Full address not yet provided"} · {p.city}
              </span>
            </p>
            <a
              className="mt-3 flex items-center gap-2 text-sm font-medium"
              href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}
            >
              <Phone className="size-4" aria-hidden="true" />
              {p.phone}
            </a>
            <p className="mt-4 text-sm text-muted-foreground">
              {p.listings_count} listing{p.listings_count > 1 ? "s" : ""} online
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/professionnels/$id" params={{ id: slugParam(p.display_name, p.id) }} search={{}}>
                View listings <ArrowRight />
              </Link>
            </Button>
          </article>
        ))}
      </div>
      {!data.items.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          {search.q || search.ville
            ? "No professionals match your search."
            : "No professionals in the directory yet."}
        </p>
      ) : null}
      {page > 1 || data.count > 12 ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => void navigate({ to: ".", search: { ...search, page: page - 1 } })}
          >
            Previous
          </Button>
          <span>Page {page}</span>
          <Button
            variant="outline"
            disabled={page * 12 >= data.count}
            onClick={() => void navigate({ to: ".", search: { ...search, page: page + 1 } })}
          >
            Next
          </Button>
        </div>
      ) : null}
      <section className="mt-10 rounded-2xl bg-accent p-6">
        <h2 className="text-xl font-bold">Are you a professional seller?</h2>
        <p className="mt-2 text-muted-foreground">
          Add your logo and address in “My account” to complete your profile and showcase your cars.
        </p>
        <Button asChild className="mt-4">
          <Link to="/mon-compte">Create my professional profile</Link>
        </Button>
      </section>
    </div>
  );
}
