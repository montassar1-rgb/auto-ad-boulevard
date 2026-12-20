import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Plus, Rows3, Settings, UserRound } from "lucide-react";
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

const navLink = "text-sm font-medium text-muted-foreground hover:text-primary";

function NavLinks() {
  return (
    <>
      <Link to="/annonces" className={navLink} activeProps={{ className: "text-primary" }}>
        Occasion
      </Link>
      <Link to="/neuf" className={navLink} activeProps={{ className: "text-primary" }}>
        Neuf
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
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="flex shrink-0 items-center" aria-label="Sayara, accueil">
          <img
            src={logoLight.url}
            alt=""
            width={886}
            height={160}
            fetchPriority="high"
            className="hidden h-10 w-auto sm:block"
          />
          <img
            src="/favicon.png"
            alt=""
            width={64}
            height={64}
            fetchPriority="high"
            className="size-9 sm:hidden"
          />
        </Link>
        <nav className="ml-4 hidden items-center gap-5 sm:flex" aria-label="Rubriques">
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
                  <Link to="/mes-annonces">
                    <Rows3 /> Mes annonces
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
            <Button asChild variant="ghost">
              <Link to="/auth">Connexion</Link>
            </Button>
          )}
          <Button asChild variant="highlight">
            <Link to="/deposer">
              <Plus /> <span className="hidden sm:inline">Déposer une annonce</span>
              <span className="sm:hidden">Déposer</span>
            </Link>
          </Button>
        </div>
      </div>
      <nav
        className="flex items-center justify-center gap-8 border-t border-border py-2.5 sm:hidden"
        aria-label="Rubriques"
      >
        <NavLinks />
      </nav>
    </header>
  );
}
