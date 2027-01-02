import { accountHead } from "@/lib/account-pages";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { savedSearchesQueryOptions, searchAlertsQueryOptions } from "@/lib/saved-searches";
import { formatPrice, parseListingSearch } from "@/lib/listings";
import { listingParam } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/mes-recherches")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(savedSearchesQueryOptions(context.user.id)),
  head: () => accountHead("/_authenticated/mes-recherches"),
  component: SavedSearches,
  errorComponent: () => <p className="p-8">Vos recherches n’ont pas pu être chargées. Rechargez la page pour réessayer.</p>,
  notFoundComponent: () => <p className="p-8">Page introuvable.</p>,
});
function SavedSearches() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(savedSearchesQueryOptions(user.id));
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("saved_searches").delete().eq("id", id).eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["saved-searches", user.id] }); toast.success("Recherche supprimée."); },
    onError: () => toast.error("La recherche n’a pas pu être supprimée."),
  });
  return <div className="mx-auto max-w-3xl px-4 py-8">
    <h1 className="text-3xl font-bold">Mes alertes</h1>
    <p className="mt-2 text-muted-foreground">Les nouvelles annonces d’occasion validées correspondant à vos recherches apparaissent ici. Vos propres annonces sont exclues.</p>
    <p className="mt-3 rounded-lg border border-border bg-muted p-3 text-sm">E-mails : bientôt disponibles, après configuration du domaine d’envoi. Les alertes fonctionnent pour le moment dans votre compte.</p>
    {data.length === 0 ? <p className="mt-6">Vous n’avez pas encore enregistré de recherche.</p> : <ul className="mt-6 grid gap-4">{data.map((item) => <li key={item.id} className="rounded-xl border border-border bg-card p-4">
      <h2 className="[overflow-wrap:anywhere] text-lg font-semibold">{item.name}</h2>
      <SearchMatches userId={user.id} searchId={item.id} />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button asChild><Link to="/annonces" search={parseListingSearch(item.criteria && typeof item.criteria === "object" && !Array.isArray(item.criteria) ? item.criteria : {})}>Voir les annonces</Link></Button>
        <Button variant="outline" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>Supprimer l’alerte</Button>
      </div>
    </li>)}</ul>}
    <Button asChild variant="outline" className="mt-6"><Link to="/annonces">Nouvelle recherche</Link></Button>
    <p className="mt-4 text-sm text-muted-foreground">Les 50 recherches les plus récentes sont affichées.</p>
  </div>;
}

function SearchMatches({ userId, searchId }: { userId: string; searchId: string }) {
  const [page, setPage] = useState(1);
  const client = useQueryClient();
  const query = useQuery(searchAlertsQueryOptions(userId, searchId, page));
  const mark = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("search_alerts").update({ read_at: new Date().toISOString() }).eq("id", id).eq("saved_search_id", searchId);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["search-alerts", userId, searchId] }),
    onError: () => toast.error("Impossible de marquer cette alerte comme lue."),
  });
  if (query.isPending) return <p className="mt-3 text-sm">Chargement des correspondances…</p>;
  if (query.isError) return <div className="mt-3"><p>Les correspondances n’ont pas pu être chargées.</p><Button variant="outline" onClick={() => void query.refetch()}>Réessayer</Button></div>;
  return <div className="mt-3">
    {query.data.items.length === 0 ? <p className="text-sm text-muted-foreground">Aucune nouvelle annonce correspondante pour le moment.</p> : <ul className="divide-y divide-border">{query.data.items.map((alert) => alert.listings ? <li key={alert.id} className="py-3">
      {!alert.read_at ? <span className="text-xs font-semibold text-primary">Nouvelle annonce</span> : <span className="text-xs text-muted-foreground">Consultée</span>}
      <Link to="/annonces/$id" params={{ id: listingParam(alert.listings) }} onClick={() => mark.mutate(alert.id)} className="mt-1 block [overflow-wrap:anywhere] font-semibold hover:underline">{alert.listings.title}</Link>
      <p className="text-price">{formatPrice(alert.listings.price, alert.listings.currency)}</p>
    </li> : null)}</ul>}
    {query.data.count > 10 ? <div className="mt-2 flex items-center gap-2"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</Button><span className="text-sm">Page {page}</span><Button variant="outline" disabled={page * 10 >= query.data.count} onClick={() => setPage(page + 1)}>Suivant</Button></div> : null}
  </div>;
}
