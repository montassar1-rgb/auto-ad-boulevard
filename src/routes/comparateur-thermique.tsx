import { createFileRoute } from "@tanstack/react-router";
import { ThermalComparator } from "@/components/thermal-comparator";
import { thermalComparisonQueryOptions } from "@/lib/thermal-comparison";

const TITLE = "Comparateur de voitures thermiques neuves — Sayara";
const DESCRIPTION =
  "Comparez la motorisation, la transmission et la consommation de deux ou trois voitures thermiques neuves, avec un résumé des différences par IA.";

export const Route = createFileRoute("/comparateur-thermique")({
  loader: ({ context }) => context.queryClient.ensureQueryData(thermalComparisonQueryOptions),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ThermalComparisonPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Le comparateur thermique n’a pas pu être chargé. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

function ThermalComparisonPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">
          Voitures neuves · Sayara
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Comparateur thermique</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          Sélectionnez deux ou trois versions pour comparer leurs motorisations, leurs
          transmissions et leurs consommations, puis obtenez un résumé clair des différences.
        </p>
      </header>
      <ThermalComparator />
    </div>
  );
}
