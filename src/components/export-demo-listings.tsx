import { useState } from "react";
import { ListingCard, type ListingCardData } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import bmw from "@/assets/export-demo/bmw.webp.asset.json";
import byd from "@/assets/export-demo/byd.webp.asset.json";
import hyundai from "@/assets/export-demo/hyundai.webp.asset.json";
import toyota from "@/assets/export-demo/toyota.webp.asset.json";

// Visual examples only: never inserted into the real listings or linked to seller contacts.
const EXAMPLES: ListingCardData[] = [
  {
    id: "demo-bmw", ref: 1, title: "BMW Série 3 320d", images: [bmw.url], seller_type: "export",
    seller_name: "Showroom démo Europe", price: 24500, currency: "EUR", year: 2022,
    condition: "occasion", mileage: 48000, fuel: "diesel", city: "Berlin", origin_country: "Allemagne", featured_until: null, urgent_until: null,
  },
  {
    id: "demo-byd", ref: 2, title: "BYD Atto 3 électrique", images: [byd.url], seller_type: "export",
    seller_name: "Showroom démo Chine", price: 21900, currency: "USD", year: 2026,
    condition: "neuf", mileage: 0, fuel: "electrique", city: "Shenzhen", origin_country: "Chine", featured_until: null, urgent_until: null,
  },
  {
    id: "demo-hyundai", ref: 3, title: "Hyundai Tucson", images: [hyundai.url], seller_type: "export",
    seller_name: "Showroom démo Corée", price: 89000, currency: "TND", year: 2023,
    condition: "occasion", mileage: 32000, fuel: "essence", city: "Séoul", origin_country: "Corée du Sud", featured_until: null, urgent_until: null,
  },
  {
    id: "demo-toyota", ref: 4, title: "Toyota Land Cruiser", images: [toyota.url], seller_type: "export",
    seller_name: "Showroom démo Golfe", price: 57000, currency: "USD", year: 2024,
    condition: "occasion", mileage: 18000, fuel: "essence", city: "Dubaï", origin_country: "Émirats arabes unis", featured_until: null, urgent_until: null,
  },
];

export function ExportDemoListings() {
  const [visible, setVisible] = useState(true);
  return (
    <section className="mt-6" aria-label="Annonces de démonstration">
      <div className="grid gap-3 rounded-xl border border-border bg-accent p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          <h2 className="font-semibold">Aperçu du design — annonces de démonstration</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Véhicules, prix et vendeurs fictifs ; photos générées à titre illustratif. Ces exemples ne sont pas à vendre.
            Les filtres concernent uniquement les annonces réelles ci-dessous.
          </p>
        </div>
        <Button type="button" variant="outline" aria-expanded={visible} aria-controls="export-demo-grid" onClick={() => setVisible(!visible)}>
          {visible ? "Masquer les exemples" : "Afficher les exemples"}
        </Button>
      </div>
      {visible ? (
        <div id="export-demo-grid" className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {EXAMPLES.map((listing) => <ListingCard key={listing.id} listing={listing} demonstration />)}
        </div>
      ) : null}
    </section>
  );
}