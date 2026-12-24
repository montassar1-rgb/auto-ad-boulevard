import { Link, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronDown, LogOut, MessageCircle, Plus, Rows3, Settings, UserRound, UserRoundCog } from "lucide-react";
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
    matchRoute({ to: "/professionnels", fuzzy: true }),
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
            Used cars <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <Link to="/annonces" search={{}}>
              All listings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/professionnels" search={{}}>
              Showrooms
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
            New cars <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <Link to="/neuf" search={{}} hash="marques">
              Browse by brand
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/concessionnaires" search={{}}>
              Browse by dealership
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/comparateur-thermique">Car comparison</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`${navLink} flex items-center gap-1 rounded-sm py-2 focus-visible:outline-2 focus-visible:outline-ring ${isElectricCars ? "text-primary" : ""}`}
          >
            Electric cars <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <Link to="/neuf" search={{ carburant: "electrique" }} hash="marques">
              Browse by brand
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/comparateur-electrique">Electric car comparison</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/bornes-de-recharge" search={{}}>Charging stations</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link to="/export" search={{}} className={navLink} activeProps={{ className: "text-primary" }}>
        Export cars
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
        <Link to="/" className="flex shrink-0 items-center" aria-label="Sayara, home">
          <img
            src={logoLight.url}
            alt=""
            width={886}
            height={160}
            fetchPriority="high"
            className="h-8 w-auto max-w-[32vw] object-contain object-left sm:h-10 sm:max-w-none"
          />
        </Link>
        <nav className="ml-4 hidden items-center gap-3 xl:flex" aria-label="Categories">
          <NavLinks />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {loading ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="My account">
                  <UserRound />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/messages" search={{}}><MessageCircle /> My messages</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-recherches"><Bell /> My alerts</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mes-annonces">
                    <Rows3 /> My listings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/mon-compte">
                    <UserRoundCog /> My account
                  </Link>
                </DropdownMenuItem>
                {admin.data ? (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <Settings /> Site management
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => void handleSignOut()}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" className="px-2 sm:px-4">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
          <Button asChild variant="highlight" className="px-2 sm:px-4">
            <Link to="/deposer">
              <Plus /> <span className="hidden sm:inline">Post a listing</span>
              <span className="sm:hidden">Post</span>
            </Link>
          </Button>
        </div>
      </div>
      <nav
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-border px-3 py-1.5 xl:hidden"
        aria-label="Categories"
      >
        <NavLinks />
      </nav>
    </header>
  );
}
