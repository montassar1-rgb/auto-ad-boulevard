import { useState } from "react";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BatteryCharging, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatPrice } from "@/lib/listings";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import {
  COMPARISON_ROWS,
  MAX_COMPARISON_VERSIONS,
  comparisonValue,
  electricComparisonQueryOptions,
  electricVersionLabel,
  type ComparisonSummaryResult,
} from "@/lib/electric-comparison";
import { summarizeElectricComparison } from "@/lib/electric-comparison.functions";
import { usesExternalAccountDeletion } from "@/lib/account-deletion-client";
import { requestCloudComparisonSummary } from "@/lib/comparison-summary-client";
import { supabase } from "@/integrations/supabase/client";

export function ElectricComparator() {
  const { data: versions } = useSuspenseQuery(electricComparisonQueryOptions);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    versions.slice(0, 2).map((version) => version.id),
  );
  const { user, loading: authLoading } = useAuth();
  const [result, setResult] = useState<ComparisonSummaryResult | null>(null);
  const runSummary = useServerFn(summarizeElectricComparison);
  const summary = useMutation({
    // sayara.tn is hosted outside Cloud and holds no AI credentials: it asks the Cloud service instead.
    mutationFn: async (versionIds: string[]): Promise<ComparisonSummaryResult> => {
      if (!usesExternalAccountDeletion(window.location.origin)) {
        return runSummary({ data: { versionIds } });
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) return { summary: null, error: "Veuillez vous reconnecter." };
      return requestCloudComparisonSummary("electric", versionIds, data.session.access_token);
    },
    onSuccess: setResult,
    onError: () =>
      setResult({
        summary: null,
        error: "Le résumé IA n’a pas pu être généré. Réessayez plus tard.",
      }),
  });

  const selected = selectedIds.flatMap((id) => {
    const version = versions.find((candidate) => candidate.id === id);
    return version ? [version] : [];
  });
  const hasEnoughVersions = selected.length >= 2;

  function toggleVersion(id: string) {
    if (summary.isPending) return;
    setResult(null);
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((selectedId) => selectedId !== id);
      if (current.length >= MAX_COMPARISON_VERSIONS) return current;
      return [...current, id];
    });
  }

  function compare() {
    if (!user || !hasEnoughVersions || summary.isPending) return;
    setResult(null);
    summary.mutate(selectedIds);
  }

  return (
    <section
      aria-labelledby="electric-comparator-title"
      className="mt-8 min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <BatteryCharging className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="electric-comparator-title" className="text-xl font-bold">
            Comparateur électrique
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Comparez la batterie, l’autonomie et la recharge de deux ou trois versions.
          </p>
        </div>
      </div>

      {versions.length < 2 ? (
        <p className="mt-5 rounded-xl bg-muted p-4 text-sm text-muted-foreground">
          Le comparateur sera disponible lorsqu’au moins deux versions électriques seront publiées.
        </p>
      ) : (
        <>
          <fieldset className="mt-5">
            <legend className="sr-only">Versions électriques à comparer</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {versions.map((version) => {
                const checked = selectedIds.includes(version.id);
                const disabled =
                  summary.isPending || (!checked && selectedIds.length >= MAX_COMPARISON_VERSIONS);
                return (
                  <label
                    key={version.id}
                    htmlFor={`compare-${version.id}`}
                    className={cn(
                      "flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm",
                      checked ? "border-primary bg-primary/5" : "border-border",
                      disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <Checkbox
                      id={`compare-${version.id}`}
                      checked={checked}
                      disabled={disabled}
                      onCheckedChange={() => toggleVersion(version.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block font-semibold">{electricVersionLabel(version)}</span>
                      <span className="mt-1 block text-price">{formatPrice(version.price)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {authLoading ? null : user ? (
              <Button
                type="button"
                onClick={compare}
                disabled={!hasEnoughVersions || summary.isPending}
              >
                {summary.isPending ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles aria-hidden="true" />
                )}
                {summary.isPending ? "Analyse en cours…" : "Résumer les différences avec l’IA"}
              </Button>
            ) : (
              <Button asChild>
                <Link to="/auth">
                  <Sparkles aria-hidden="true" />
                  Se connecter pour obtenir le résumé IA
                </Link>
              </Button>
            )}
            <span className="text-sm text-muted-foreground">
              {selected.length}/{MAX_COMPARISON_VERSIONS} versions sélectionnées
            </span>
          </div>

          {hasEnoughVersions ? (
            <div className="mt-6 max-w-full overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[620px] border-collapse text-sm">
                <caption className="sr-only">
                  Différences de batterie, autonomie et recharge entre les versions sélectionnées
                </caption>
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className="p-3 text-left font-semibold">
                      Critère
                    </th>
                    {selected.map((version) => (
                      <th key={version.id} scope="col" className="p-3 text-left font-semibold">
                        <Link
                          to="/neuf/$slug/$version"
                          params={{ slug: version.carSlug, version: version.versionSlug }}
                          className="hover:text-primary hover:underline"
                        >
                          {electricVersionLabel(version)}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.key} className="border-t border-border">
                      <th scope="row" className="p-3 text-left font-medium text-muted-foreground">
                        {row.label}
                      </th>
                      {selected.map((version) => (
                        <td key={version.id} className="p-3 align-top">
                          {comparisonValue(version, row.key)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">
              Sélectionnez au moins deux versions pour afficher le tableau.
            </p>
          )}

          {summary.isPending ? (
            <p role="status" className="mt-5 rounded-xl bg-muted p-4 text-sm">
              L’IA analyse les informations renseignées dans les fiches…
            </p>
          ) : null}
          {result?.error ? (
            <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-4 text-sm">
              {result.error}
            </p>
          ) : null}
          {result?.summary ? (
            <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                Résumé des différences
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{result.summary}</p>
            </div>
          ) : null}
          <p className="mt-4 text-xs text-muted-foreground">
            Le résumé IA est réservé aux membres connectés et utilise uniquement les fiches Sayara. « Non renseigné » signifie que la
            donnée n’a pas encore été ajoutée par l’administrateur.
          </p>
        </>
      )}
    </section>
  );
}
