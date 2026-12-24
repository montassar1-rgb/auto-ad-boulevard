import { seoHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { ThermalComparator } from "@/components/thermal-comparator";
import { thermalComparisonQueryOptions } from "@/lib/thermal-comparison";

const TITLE = "Compare new cars in Tunisia | Sayara";
const DESCRIPTION =
  "Compare the powertrain, transmission and consumption of two or three new combustion-engine cars, with an AI summary of the differences.";

export const Route = createFileRoute("/comparateur-thermique")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(thermalComparisonQueryOptions),
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/comparateur-thermique" }),
  component: ThermalComparisonPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      The car comparison could not be loaded. Reload the page to try again.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page not found.</p>
  ),
});

function ThermalComparisonPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">
          New cars · Sayara
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Car comparison</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          Select two or three trims to compare their powertrains, transmissions and consumption, then get a clear summary of the differences.
        </p>
      </header>
      <ThermalComparator />
    </div>
  );
}
