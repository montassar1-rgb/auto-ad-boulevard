import { createFileRoute } from "@tanstack/react-router";
import { ElectricComparator } from "@/components/electric-comparator";
import { electricComparisonQueryOptions } from "@/lib/electric-comparison";

const TITLE = "Comparateur de voitures électriques — Sayara";
const DESCRIPTION =
  "Comparez la batterie, l’autonomie WLTP et la recharge de deux ou trois voitures électriques neuves, avec un résumé des différences par IA.";

export const Route = createFileRoute("/comparateur-electrique")({
  loader: ({ context }) => context.queryClient.ensureQueryData(electricComparisonQueryOptions),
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
  component: ElectricComparisonPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      Le comparateur électrique n’a pas pu être chargé. Rechargez la page pour réessayer.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page introuvable.</p>
  ),
});

function ElectricComparisonPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">
          Voitures électriques · Sayara
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Comparateur électrique</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          Sélectionnez deux ou trois versions pour comparer leurs batteries, leur autonomie et
          leurs temps de recharge, puis obtenez un résumé clair des différences.
        </p>
      </header>
      <ElectricComparator />
    </div>
  );
}
