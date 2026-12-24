import { Link } from "@tanstack/react-router";
import { Calculator, Ship, TrendingUp } from "lucide-react";
import type { Listing } from "@/lib/listings";

const link =
  "flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-primary";

/** Shortcuts from a listing to the buyer tools, prefilled with this car. */
export function ListingTools({ listing }: { listing: Listing }) {
  const exportSeller = listing.seller_type === "export";
  return (
    <nav aria-label="Outils pour cette annonce" className="mt-5 grid gap-2 border-t border-border pt-5">
      <p className="text-sm font-semibold">Outils</p>
      {listing.currency === "TND" ? (
        <Link to="/simulateur-credit" search={{ prix: listing.price }} className={link}>
          <Calculator aria-hidden="true" /> Simuler un crédit ou un leasing
        </Link>
      ) : null}
      {exportSeller ? (
        <Link
          to="/guide-import"
          search={{ prix: listing.price, devise: listing.currency }}
          className={link}
        >
          <Ship aria-hidden="true" /> Estimer les frais d’importation
        </Link>
      ) : (
        <Link
          to="/estimation"
          search={{ marque: listing.brand, modele: listing.model, annee: listing.year }}
          className={link}
        >
          <TrendingUp aria-hidden="true" /> Voir l’estimation de ce modèle
        </Link>
      )}
    </nav>
  );
}
