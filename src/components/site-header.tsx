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

const navLink = "text-sm font-medium text-muted-foreground hover:text-foreground";

function NavLinks() {
  return (
    <>
      <Link to="/annonces" className={navLink} activeProps={{ className: "text-foreground" }}>
        Occasion
      </Link>
      <Link to="/neuf" className={navLink} activeProps={{ className: "text-foreground" }}>
        Neuf
      </Link>
      <Link to="/blog" className={navLink} activeProps={{ className: "text-foreground" }}>
        Blog
      </Link>
    </>
  );
}

export function LogoMark() {
  return (
    <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-primary" />
      <circle cx="32" cy="32" r="17" fill="none" strokeWidth="6" className="stroke-highlight" />
      <circle cx="32" cy="32" r="5" className="fill-highlight" />
      <path
        d="M32 37v12M16 30l11 1M48 30l-11 1"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-highlight"
      />
    </svg>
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
        <Link to="/" className="flex items-center gap-2" aria-label="Karhba, accueil">
          <LogoMark />
          <span className="font-display text-xl font-extrabold tracking-tight">Karhba</span>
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
