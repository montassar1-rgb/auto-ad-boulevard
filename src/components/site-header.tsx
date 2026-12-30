import { Link, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronDown, Cog, Heart, LogOut, MessageCircle, Plus, Rows3, Settings, UserRound, UserRoundCog, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { isAdminQueryOptions } from "@/lib/catalog";
import logoLight from "@/assets/brand/sayara-logo-on-light.png.asset.json";

const navLink = "text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-primary";

function NavLinks() {
  const matchRoute = useMatchRoute();
  const isElectricCars = Boolean(
    matchRoute({ to: "/neuf", search: { carburant: "electrique" }, includeSearch: true, fuzzy: true }) ||
    matchRoute({ to: "/comparateur-electrique", fuzzy: true }) ||
    matchRoute({ to: "/bornes-de-recharge", fuzzy: true }),
  );
  const isUsedCars = Boolean(
    matchRoute({ to: "/annonces", fuzzy: true }) ||
    matchRoute({ to: "/professionnels", fuzzy: true }) ||
    matchRoute({ to: "/comparateur-occasion", fuzzy: true }) ||
    matchRoute({ to: "/estimation", fuzzy: true }),
  );
  const isNewCars = Boolean(
    (!isElectricCars && matchRoute({ to: "/neuf", fuzzy: true })) ||
      matchRoute({ to: "/concessionnaires" }) ||
      matchRoute({ to: "/comparateur-thermique", fuzzy: true }),
  );
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`${navLink} flex items-center gap-1 rounded-sm py-2 focus-visible:outline-2 focus-visible:outline-ring ${isUsedCars ? "text-primary" : ""}`}
          >
            Voitures d'occasion <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <Link to="/annonces" search={{}}>
              Toutes les annonces
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/professionnels" search={{}}>
              Showrooms
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/comparateur-occasion" search={{}}>
              Comparateur d’occasions
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/estimation" search={{}}>
              Estimer une voiture
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`${navLink} flex items-center gap-1 rounded-sm py-2 focus-visible:outline-2 focus-visible:outline-ring ${isNewCars ? "text-primary" : ""}`}
          >
            Voitures Neuves <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <Link to="/neuf" search={{}} hash="marques">
              Recherche par marque
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/concessionnaires" search={{}}>
              Recherche par concessionnaires
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/comparateur-thermique">Comparateur</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`${navLink} flex items-center gap-1 rounded-sm py-2 focus-visible:outline-2 focus-visible:outline-ring ${isElectricCars ? "text-primary" : ""}`}
          >
            Voitures électriques <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <Link to="/neuf" search={{ carburant: "electrique" }} hash="marques">
              Recherche par marque
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/comparateur-electrique">Comparateur électrique</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/bornes-de-recharge" search={{}}>Listes des Bornes</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link to="/services" search={{}} className={navLink} activeProps={{ className: "text-primary" }}>
        Services auto
      </Link>
      <Link to="/pieces-detachees" search={{}} className={navLink} activeProps={{ className: "text-primary" }}>
        Pièces détachées
      </Link>
      <Link to="/blog" className={navLink} activeProps={{ className: "text-primary" }}>
        Blog
      </Link>
    </>
  );
}

export function SiteHeader() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const admin = useQuery({ ...isAdminQueryOptions(user?.id ?? ""), enabled: user !== null });

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 xl:max-w-7xl">
        <Link to="/" className="flex shrink-0 items-center" aria-label="Sayara, accueil">
          <img
            src={logoLight.url}
            alt=""
            width={886}
            height={160}
            fetchPriority="high"
            className="h-8 w-auto max-w-[32vw] object-contain object-left sm:h-10 sm:max-w-none"
          />
        </Link>
        <nav className="ml-4 hidden items-center gap-3 xl:flex" aria-label="Rubriques">
          <NavLinks />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {loading ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Mon compte">
                  <UserRound />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/messages" search={{}}><MessageCircle /> Mes messages</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-recherches"><Bell /> Mes alertes</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-favoris"><Heart /> Mes favoris</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-annonces">
                    <Rows3 /> Mes annonces
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-services">
                    <Wrench /> Mes services
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-pieces">
                    <Cog /> Mes pièces
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mon-compte">
                    <UserRoundCog /> Mon compte
                  </Link>
                </DropdownMenuItem>
                {admin.data ? (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <Settings /> Gestion du site
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => void handleSignOut()}>
                  <LogOut /> Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" className="px-2 sm:px-4">
              <Link to="/auth">Connexion</Link>
            </Button>
          )}
          <Button asChild variant="highlight" className="px-2 sm:px-4">
            <Link to="/deposer">
              <Plus /> <span className="hidden sm:inline">Déposer une annonce</span>
              <span className="sm:hidden">Déposer</span>
            </Link>
          </Button>
        </div>
      </div>
      <nav
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-border px-3 py-1.5 xl:hidden"
        aria-label="Rubriques"
      >
        <NavLinks />
      </nav>
    </header>
  );
}
