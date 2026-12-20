import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-display font-bold text-foreground">Karhba</span> — annonces auto
          entre particuliers et garages.
        </p>
        <nav className="flex gap-5">
          <Link to="/annonces" className="hover:text-foreground">
            Toutes les annonces
          </Link>
          <Link to="/deposer" className="hover:text-foreground">
            Déposer une annonce
          </Link>
        </nav>
      </div>
    </footer>
  );
}
