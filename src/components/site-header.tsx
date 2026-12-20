import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Plus, Rows3, UserRound } from "lucide-react";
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
        <nav className="ml-4 hidden sm:block">
          <Link
            to="/annonces"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
            activeProps={{ className: "text-foreground" }}
          >
            Annonces
          </Link>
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
    </header>
  );
}
