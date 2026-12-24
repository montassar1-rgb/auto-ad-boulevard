import { seoHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { ElectricComparator } from "@/components/electric-comparator";
import { electricComparisonQueryOptions } from "@/lib/electric-comparison";

const TITLE = "Compare electric cars in Tunisia | Sayara";
const DESCRIPTION =
  "Compare the battery, WLTP range and charging of two or three new electric cars, with an AI summary of the differences.";

export const Route = createFileRoute("/comparateur-electrique")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(electricComparisonQueryOptions),
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/comparateur-electrique" }),
  component: ElectricComparisonPage,
  errorComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">
      The electric car comparison could not be loaded. Reload the page to try again.
    </p>
  ),
  notFoundComponent: () => (
    <p className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">Page not found.</p>
  ),
});

function ElectricComparisonPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
        <p className="text-sm font-semibold tracking-widest uppercase text-primary-foreground/75">
          Electric cars · Sayara
        </p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">Electric car comparison</h1>
        <p className="mt-4 max-w-2xl text-primary-foreground/80">
          Select two or three trims to compare their batteries, range and charging times, then get a clear summary of the differences.
        </p>
      </header>
      <ElectricComparator />
    </div>
  );
}
