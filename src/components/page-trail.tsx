import { useState, type ReactNode } from "react";
import { Link, useMatches } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { accountPageName } from "@/lib/account-pages";
import {
  blogCategoriesQueryOptions,
  blogPostQueryOptions,
  brandModelsQueryOptions,
  carVersionsQueryOptions,
  newCarBrandChoices,
  newCarChoicesQueryOptions,
  newCarQueryOptions,
} from "@/lib/catalog";
import { listingQueryOptions } from "@/lib/listings";
import { partCategoriesQueryOptions, partCategoryLabel, partQueryOptions } from "@/lib/parts";
import { professionalQueryOptions } from "@/lib/professionals";
import { idFromParam, listingKeyFromParam } from "@/lib/seo";
import {
  serviceCategoriesQueryOptions,
  serviceCategoryLabel,
  serviceQueryOptions,
} from "@/lib/services";

// The navigation trail shown under the header of every page except the home page:
// « Accueil | Voitures neuves | Volkswagen ▾ | Virtus ▾ | 1.0 L TSI Confortline ▾ ».
// It reads the records the page itself loaded, so it adds no request of its own; only an opened
// list of brands or models fetches its choices.

const link = "hover:text-foreground hover:underline";
// A missing record is the page's business: the trail simply stops at the section.
const quiet = { retry: false } as const;

function Here({ children }: { children: ReactNode }) {
  return (
    <span aria-current="page" className="font-semibold text-foreground">
      {children}
    </span>
  );
}

function Menu({
  label,
  name,
  current,
  onOpenChange,
  children,
}: {
  label: string;
  name: string;
  current?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <DropdownMenu {...(onOpenChange ? { onOpenChange } : {})}>
      <DropdownMenuTrigger
        aria-label={`${label} : ${name}`}
        {...(current ? { "aria-current": "page" as const } : {})}
        className={`inline-flex min-h-6 items-center gap-1 rounded-sm text-left uppercase hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden ${current ? "font-semibold text-foreground" : ""}`}
      >
        {label}
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 min-w-44 overflow-y-auto">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Loading() {
  return <p className="px-2 py-1.5 text-sm text-muted-foreground">Chargement…</p>;
}

function BrandMenu({ brand, electric }: { brand: string; electric?: boolean }) {
  const [open, setOpen] = useState(false);
  const choices = useQuery({ ...newCarChoicesQueryOptions, enabled: open });
  const brands = newCarBrandChoices((choices.data ?? []).map((c) => c.brand));
  return (
    <Menu label={brand} name="changer de marque" onOpenChange={setOpen}>
      {choices.data ? (
        brands.map((b) => (
          <DropdownMenuItem key={b} asChild>
            <Link to="/neuf" search={electric ? { marque: b, carburant: "electrique" } : { marque: b }}>
              {b}
            </Link>
          </DropdownMenuItem>
        ))
      ) : (
        <Loading />
      )}
    </Menu>
  );
}

function ModelMenu({ brand, model, current }: { brand: string; model: string; current: boolean }) {
  const [open, setOpen] = useState(false);
  const models = useQuery({ ...brandModelsQueryOptions(brand), enabled: open });
  return (
    <Menu label={model} name="changer de modèle" current={current} onOpenChange={setOpen}>
      {models.data ? (
        models.data.map((m) => (
          <DropdownMenuItem key={m.slug} asChild>
            <Link to="/neuf/$slug" params={{ slug: m.slug }}>
              {m.model}
            </Link>
          </DropdownMenuItem>
        ))
      ) : (
        <Loading />
      )}
    </Menu>
  );
}

function NewCarCrumbs({ slug, versionSlug }: { slug: string; versionSlug?: string }) {
  const car = useQuery({ ...newCarQueryOptions(slug), ...quiet }).data;
  const versions = useQuery({
    ...carVersionsQueryOptions(car?.id ?? ""),
    enabled: Boolean(car),
  }).data;
  const version = versionSlug ? versions?.find((v) => v.slug === versionSlug) : undefined;
  const items: ReactNode[] = [
    <Link key="neuf" to="/neuf" className={link}>
      Voitures neuves
    </Link>,
  ];
  if (!car) return <Trail items={items} />;
  items.push(
    <BrandMenu key="marque" brand={car.brand} />,
    <ModelMenu key="modele" brand={car.brand} model={car.model} current={!versionSlug} />,
  );
  if (version && versions) {
    items.push(
      <Menu key="version" label={version.name} name="changer de version" current>
        {versions.map((v) => (
          <DropdownMenuItem key={v.id} asChild>
            <Link to="/neuf/$slug/$version" params={{ slug: car.slug, version: v.slug }}>
              {v.name}
            </Link>
          </DropdownMenuItem>
        ))}
      </Menu>,
    );
  }
  return <Trail items={items} />;
}

function ListingCrumbs({ param }: { param: string }) {
  const listing = useQuery({ ...listingQueryOptions(listingKeyFromParam(param)), ...quiet }).data;
  const items: ReactNode[] = [
    <Link key="annonces" to="/annonces" search={{}} className={link}>
      Occasions
    </Link>,
  ];
  if (listing) {
    items.push(
      <Link key="marque" to="/annonces" search={{ marque: listing.brand }} className={link}>
        {listing.brand}
      </Link>,
      <Here key="ici">{listing.title}</Here>,
    );
  }
  return <Trail items={items} />;
}

function PartCrumbs({ param }: { param: string }) {
  const part = useQuery({ ...partQueryOptions(idFromParam(param)), ...quiet }).data;
  const categories = useQuery(partCategoriesQueryOptions).data;
  const items: ReactNode[] = [
    <Link key="pieces" to="/pieces-detachees" search={{}} className={link}>
      Pièces détachées
    </Link>,
  ];
  if (part) {
    items.push(
      <Link key="cat" to="/pieces-detachees" search={{ categorie: part.category }} className={link}>
        {partCategoryLabel(part.category, categories)}
      </Link>,
      <Link
        key="sous"
        to="/pieces-detachees"
        search={{ categorie: part.category, sous: part.subcategory }}
        className={link}
      >
        {partCategoryLabel(part.subcategory, categories)}
      </Link>,
      <Here key="ici">{part.title}</Here>,
    );
  }
  return <Trail items={items} />;
}

function ServiceCrumbs({ param }: { param: string }) {
  const service = useQuery({ ...serviceQueryOptions(idFromParam(param)), ...quiet }).data;
  const categories = useQuery(serviceCategoriesQueryOptions).data;
  const items: ReactNode[] = [
    <Link key="services" to="/services" search={{}} className={link}>
      Services auto
    </Link>,
  ];
  if (service) {
    items.push(
      <Link key="cat" to="/services" search={{ categorie: service.category }} className={link}>
        {serviceCategoryLabel(service.category, categories)}
      </Link>,
      <Here key="ici">{service.title}</Here>,
    );
  }
  return <Trail items={items} />;
}

function PostCrumbs({ slug }: { slug: string }) {
  const post = useQuery({ ...blogPostQueryOptions(slug), ...quiet }).data;
  const categories = useQuery(blogCategoriesQueryOptions).data;
  const items: ReactNode[] = [
    <Link key="blog" to="/blog" className={link}>
      Blog
    </Link>,
  ];
  if (post) {
    const category = categories?.find((c) => c.slug === post.category);
    if (category) {
      items.push(
        <Link key="rubrique" to="/blog" search={{ rubrique: post.category }} className={link}>
          {category.name}
        </Link>,
      );
    }
    items.push(<Here key="ici">{post.title}</Here>);
  }
  return <Trail items={items} />;
}

function ProfessionalCrumbs({ param }: { param: string }) {
  const pro = useQuery({ ...professionalQueryOptions(idFromParam(param)), ...quiet }).data;
  const items: ReactNode[] = [
    <Link key="pros" to="/professionnels" search={{}} className={link}>
      Showrooms
    </Link>,
  ];
  if (pro) items.push(<Here key="ici">{pro.display_name}</Here>);
  return <Trail items={items} />;
}

function Trail({ items }: { items: ReactNode[] }) {
  return (
    <nav aria-label="Fil d’Ariane" className="border-b border-border">
      <ol className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2.5 text-xs tracking-wide text-muted-foreground uppercase sm:text-sm">
        <li>
          <Link to="/" className={link}>
            Accueil
          </Link>
        </li>
        {items.map((item, index) => (
          <li key={index} className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
            <span aria-hidden="true" className="text-primary">
              |
            </span>
            {item}
          </li>
        ))}
      </ol>
    </nav>
  );
}

const newCars = (
  <Link key="neuf" to="/neuf" className={link}>
    Voitures neuves
  </Link>
);
const electricCars = (
  <Link key="electrique" to="/neuf" search={{ carburant: "electrique" }} className={link}>
    Voitures électriques
  </Link>
);

// Pages whose trail is only their own name, after an optional section.
const SIMPLE: Record<string, { name: string; section?: ReactNode }> = {
  "/annonces/": { name: "Occasions" },
  "/blog/": { name: "Blog" },
  "/services/": { name: "Services auto" },
  "/pieces-detachees/": { name: "Pièces détachées" },
  "/professionnels/": { name: "Showrooms" },
  "/concessionnaires": { name: "Concessionnaires", section: newCars },
  "/comparateur-thermique": { name: "Comparateur", section: newCars },
  "/comparateur-electrique": { name: "Comparateur électrique", section: electricCars },
  "/bornes-de-recharge": { name: "Listes des Bornes", section: electricCars },
  "/comparateur-occasion": { name: "Comparateur d’occasions" },
  "/estimation": { name: "Estimer une voiture" },
  "/guide-import": { name: "Importer une voiture" },
  "/contact": { name: "Contact" },
  "/faq": { name: "Questions fréquentes" },
  "/a-propos": { name: "À propos" },
  "/mentions-legales": { name: "Mentions légales" },
  "/conditions-utilisation": { name: "Conditions d’utilisation" },
  "/confidentialite": { name: "Politique de confidentialité" },
  "/auth": { name: "Connexion" },
  "/reset-password": { name: "Nouveau mot de passe" },
};

export function PageTrail() {
  const match = useMatches({ select: (matches) => matches.at(-1) });
  if (!match) return null;
  const id: string = match.routeId;
  const params = match.params as Record<string, string | undefined>;
  const search = match.search as Record<string, unknown>;

  if (id === "/neuf/$slug" && params["slug"]) return <NewCarCrumbs slug={params["slug"]} />;
  if (id === "/neuf/$slug_/$version" && params["slug"] && params["version"])
    return <NewCarCrumbs slug={params["slug"]} versionSlug={params["version"]} />;
  if (id === "/annonces/$id" && params["id"]) return <ListingCrumbs param={params["id"]} />;
  if (id === "/pieces-detachees/$id" && params["id"]) return <PartCrumbs param={params["id"]} />;
  if (id === "/services/$id" && params["id"]) return <ServiceCrumbs param={params["id"]} />;
  if (id === "/blog/$slug" && params["slug"]) return <PostCrumbs slug={params["slug"]} />;
  if (id === "/professionnels/$id" && params["id"])
    return <ProfessionalCrumbs param={params["id"]} />;

  if (id === "/neuf/") {
    const electric = search["carburant"] === "electrique";
    const brand = typeof search["marque"] === "string" ? search["marque"] : "";
    const name = electric ? "Voitures électriques" : "Voitures neuves";
    return (
      <Trail
        items={
          brand
            ? [electric ? electricCars : newCars, <BrandMenu key="marque" brand={brand} electric={electric} />]
            : [<Here key="ici">{name}</Here>]
        }
      />
    );
  }

  const simple = SIMPLE[id];
  if (simple) {
    return (
      <Trail
        items={[...(simple.section ? [simple.section] : []), <Here key="ici">{simple.name}</Here>]}
      />
    );
  }

  const account = accountPageName(id);
  if (account) {
    const admin = id.startsWith("/_authenticated/admin_/");
    return (
      <Trail
        items={[
          ...(admin
            ? [
                <Link key="admin" to="/admin" search={{}} className={link}>
                  Gestion du site
                </Link>,
              ]
            : []),
          <Here key="ici">{account}</Here>,
        ]}
      />
    );
  }
  return null;
}
