import { seoHead, websiteJsonLd } from "@/lib/seo";
import { Advertisement } from "@/components/advertisement";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Facebook, Instagram, Music2, Smartphone, User, Users, Wrench } from "lucide-react";
import { AppStoreLogo } from "@/components/app-store-logo";
import heroAsset from "@/assets/cars/hero.webp.asset.json";

// The presentation block is hidden on phones: they get this empty pixel instead of the photo.
const EMPTY_PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
import { ListingCard } from "@/components/listing-card";
import { FeaturedListings } from "@/components/featured-listings";
import { HomeNewCars } from "@/components/home-new-cars";
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { VehicleSearchForm } from "@/components/vehicle-search-form";
import {
  blogCategoriesQueryOptions,
  categoryName,
  featuredNewCarsQueryOptions,
  latestPostsQueryOptions,
} from "@/lib/catalog";
import { latestListingsQueryOptions, parseListingSearch } from "@/lib/listings";
import { mobileAppLinksQueryOptions } from "@/lib/mobile-app-links";

const TITLE = "Sayara — Voitures d'occasion et voitures neuves en Tunisie";
const DESCRIPTION =
  "Annonces de voitures d'occasion en Tunisie, prix des voitures neuves, fiches techniques et voitures électriques. Dépôt d'annonce gratuit.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(latestListingsQueryOptions),
      context.queryClient.ensureQueryData(featuredNewCarsQueryOptions),
      context.queryClient.ensureQueryData(latestPostsQueryOptions),
      context.queryClient.ensureQueryData(blogCategoriesQueryOptions),
      context.queryClient.ensureQueryData(mobileAppLinksQueryOptions),
    ]),
  head: () => {
    const head = seoHead({ title: TITLE, description: DESCRIPTION, path: "/", jsonLd: websiteJsonLd() });
    // Vérification de propriété Bing Webmaster Tools.
    return { ...head, meta: [...head.meta, { name: "msvalidate.01", content: "799996A0151E7D0028A09D153B544C69" }] };
  },
  component: Index,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Les annonces n'ont pas pu être chargées. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

function Index() {
  const { data: listings } = useSuspenseQuery(latestListingsQueryOptions);
  const { data: newCars } = useSuspenseQuery(featuredNewCarsQueryOptions);
  const { data: posts } = useSuspenseQuery(latestPostsQueryOptions);
  const { data: categories } = useSuspenseQuery(blogCategoriesQueryOptions);
  const { data: appLinks } = useSuspenseQuery(mobileAppLinksQueryOptions);
  const navigate = useNavigate();

  return (
    <>
      <section className="mx-auto hidden max-w-6xl items-center gap-10 px-4 pt-10 pb-14 md:grid lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
            Particuliers & professionnels, au même endroit
          </p>
          <h1 className="text-4xl leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-6xl">
            La bonne voiture, <span className="text-primary">au bon vendeur.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Parcourez les annonces de voitures d'occasion publiées par des particuliers et des
            professionnels, ou déposez la vôtre en quelques minutes.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to="/neuf">Explorer les voitures neuves</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/annonces">
                Trouver une occasion <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative">
          <picture>
            <source media="(min-width: 768px)" srcSet={heroAsset.url} />
          <img
            src={EMPTY_PIXEL}
            alt="Citadine bleue garée dans une ruelle ensoleillée du bord de mer"
            width={1200}
            height={900}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-3xl object-cover shadow-card"
          />
          </picture>
          <div className="absolute -bottom-5 left-5 rounded-2xl bg-highlight px-5 py-3 text-highlight-foreground shadow-card">
            <p className="font-display text-2xl leading-none font-extrabold">Gratuit</p>
            <p className="text-sm font-medium">pour déposer une annonce</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10" aria-label="Trouver votre voiture">
        <h2 className="text-2xl font-bold">Trouvez l’occasion qui vous correspond</h2>
        <VehicleSearchForm
          primaryFilter="ville"
          onSearch={(values) =>
            void navigate({ to: "/annonces", search: parseListingSearch(values) })
          }
        />
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-2">
        <SellerIntro
          icon={<User className="size-5" aria-hidden="true" />}
          title="Vous êtes un particulier"
          text="Vendez votre voiture directement à un acheteur : photos, prix, description, et vos coordonnées pour être contacté."
          vendeur="particulier"
          cta="Voir les annonces de particuliers"
        />
        <SellerIntro
          icon={<Wrench className="size-5" aria-hidden="true" />}
          title="Vous êtes un professionnel"
          text="Présentez votre stock sous le nom de votre entreprise. Vos annonces portent le badge « Professionnel » pour rassurer les acheteurs."
          vendeur="garage"
          cta="Voir les annonces de professionnels"
        />
      </section>

      {newCars.length > 0 ? (
        <HomeNewCars cars={newCars} />
      ) : null}

      <div className="mx-auto max-w-6xl px-4"><Advertisement placement="home" /></div>

      <FeaturedListings section="local" className="mx-auto max-w-6xl px-4 pt-16" />

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold sm:text-3xl">Dernières annonces</h2>
          <Link
            to="/annonces"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Tout voir <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        {listings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            Aucune annonce pour le moment. Soyez le premier à en déposer une.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-2xl font-bold sm:text-3xl">Votre prochain départ commence ici</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Link
            to="/neuf"
            className="rounded-2xl border border-border bg-accent p-6 transition-shadow hover:shadow-card"
          >
            <span className="text-sm font-semibold text-primary">01 · Choisir</span>
            <h3 className="mt-3 text-xl font-bold">Neuf, prix et versions</h3>
            <p className="mt-2 text-muted-foreground">
              Explorez les modèles et consultez les fiches techniques de chaque version.
            </p>
          </Link>
          <Link
            to="/annonces"
            search={{ vendeur: "garage" }}
            className="rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-card"
          >
            <span className="text-sm font-semibold text-primary">02 · Trouver</span>
            <h3 className="mt-3 text-xl font-bold">Les offres des professionnels</h3>
            <p className="mt-2 text-muted-foreground">
              Découvrez leurs véhicules et contactez directement le vendeur.
            </p>
          </Link>
          <Link
            to="/blog"
            search={categories.some((category) => category.slug === "conseils") ? { rubrique: "conseils" } : {}}
            className="rounded-2xl border border-border bg-secondary p-6 transition-shadow hover:shadow-card"
          >
            <span className="text-sm font-semibold text-primary">03 · S’informer</span>
            <h3 className="mt-3 text-xl font-bold">Les conseils auto</h3>
            <p className="mt-2 text-muted-foreground">
              Préparez votre achat ou votre vente avec les articles du blog.
            </p>
          </Link>
        </div>
      </section>

      {posts.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold sm:text-3xl">Le blog auto</h2>
            <Link
              to="/blog"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Tous les articles <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                categoryName={categoryName(categories, post.category)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <div className="mx-auto grid max-w-6xl gap-4 px-4 pt-12 md:grid-cols-2">
      <section className="grid min-w-0 content-start gap-4 rounded-2xl border border-primary/15 bg-accent p-5 sm:p-6" aria-label="Télécharger notre application">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-3">
              <Smartphone className="size-7 shrink-0 text-primary" aria-hidden="true" />
              <h2 className="min-w-0 text-xl font-bold sm:text-2xl">Télécharger notre application</h2>
            </div>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Sayara sur votre téléphone, pour Android et iOS.
            </p>
            {!appLinks.android_url && !appLinks.ios_url ? (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Les liens de téléchargement seront disponibles prochainement.
              </p>
            ) : null}
          </div>
          <div className="grid gap-3">
            {[
              { name: "iOS", store: "App Store" as const, url: appLinks.ios_url },
              { name: "Android", store: "Google Play" as const, url: appLinks.android_url },
            ].map((platform) =>
              platform.url ? (
                <Button
                  key={platform.name}
                  asChild
                  size="lg"
                  className="h-auto min-h-16 min-w-0 justify-start gap-3 px-4 py-3 whitespace-normal [&_svg]:size-8"
                >
                  <a
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Télécharger pour ${platform.name} sur ${platform.store}`}
                  >
                    <AppStoreLogo store={platform.store} />
                    <span className="min-w-0 text-left">
                      <span className="block text-xs font-normal">
                        Télécharger pour {platform.name}
                      </span>
                      <span className="block text-base font-bold">{platform.store}</span>
                    </span>
                  </a>
                </Button>
              ) : (
                <div
                  key={platform.name}
                  className="flex min-h-16 min-w-0 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 [&>svg]:size-8"
                >
                  <AppStoreLogo store={platform.store} />
                  <div className="min-w-0">
                    <p className="text-base leading-tight font-semibold">
                      {platform.name} · {platform.store}
                    </p>
                    <p className="mt-1 text-xs leading-tight text-muted-foreground">Bientôt disponible</p>
                  </div>
                </div>
              ),
            )}
          </div>
      </section>
      <section className="min-w-0 rounded-2xl border border-primary/15 bg-accent p-5 sm:p-6" aria-label="Suivez-nous sur les réseaux sociaux">
        <div className="flex min-w-0 items-center gap-3">
          <Users className="size-7 shrink-0 text-primary" aria-hidden="true" />
          <h2 className="min-w-0 text-xl font-bold sm:text-2xl">Suivez-nous</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Retrouvez Sayara sur Facebook, Instagram et TikTok.</p>
        <div className="mt-4 grid gap-2">
          {[
            { name: "Facebook", icon: Facebook, url: appLinks.facebook_url },
            { name: "Instagram", icon: Instagram, url: appLinks.instagram_url },
            { name: "TikTok", icon: Music2, url: appLinks.tiktok_url },
          ].map((network) => {
            const Icon = network.icon;
            const content = <><Icon className="size-5 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0"><span className="block text-sm font-semibold">{network.name}</span><span className="block text-xs text-muted-foreground">{network.url ? "Rejoindre notre page" : "Lien à venir"}</span></span></>;
            const style = "flex min-h-12 min-w-0 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2";
            return network.url ? <a key={network.name} href={network.url} target="_blank" rel="noopener noreferrer" aria-label={`Suivre Sayara sur ${network.name}`} className={`${style} transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}>{content}</a> : <div key={network.name} className={style}>{content}</div>;
          })}
        </div>
      </section>
      </div>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex flex-col items-start gap-5 rounded-3xl bg-brand-ink p-8 text-brand-ink-foreground sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Une voiture à vendre ?</h2>
            <p className="mt-2 max-w-lg text-brand-ink-foreground/75">
              Créez votre compte particulier ou professionnel et publiez votre annonce gratuitement.
            </p>
          </div>
          <Button asChild variant="highlight" size="lg">
            <Link to="/deposer">Déposer une annonce</Link>
          </Button>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4"><Advertisement placement="home_bottom" /></div>
    </>
  );
}

function SellerIntro(props: {
  icon: React.ReactNode;
  title: string;
  text: string;
  vendeur: string;
  cta: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="mb-3 inline-flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
        {props.icon}
      </div>
      <h2 className="text-xl font-bold">{props.title}</h2>
      <p className="mt-2 text-muted-foreground">{props.text}</p>
      <Link
        to="/annonces"
        search={{ vendeur: props.vendeur }}
        className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        {props.cta} <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
