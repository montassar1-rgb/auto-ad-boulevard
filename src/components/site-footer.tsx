import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-display font-bold text-foreground">Karhba</span> — annonces auto
          entre particuliers et garages.
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/annonces" className="hover:text-foreground">
            Toutes les annonces
          </Link>
          <Link to="/neuf" className="hover:text-foreground">
            Voitures neuves
          </Link>
          <Link to="/blog" className="hover:text-foreground">
            Blog
          </Link>
          <Link to="/deposer" className="hover:text-foreground">
            Déposer une annonce
          </Link>
        </nav>
      </div>
    </footer>
  );
}
