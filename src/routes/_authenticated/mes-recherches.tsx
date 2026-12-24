import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { savedSearchesQueryOptions, searchAlertsQueryOptions } from "@/lib/saved-searches";
import { formatPrice, parseListingSearch } from "@/lib/listings";
import { noindexHead, slugParam } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/mes-recherches")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(savedSearchesQueryOptions(context.user.id)),
  head: () => noindexHead("My alerts — Sayara"),
  component: SavedSearches,
  errorComponent: () => <p className="p-8">Your searches could not be loaded. Reload the page to try again.</p>,
  notFoundComponent: () => <p className="p-8">Page not found.</p>,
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
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["saved-searches", user.id] }); toast.success("Search deleted."); },
    onError: () => toast.error("The search could not be deleted."),
  });
  return <div className="mx-auto max-w-3xl px-4 py-8">
    <h1 className="text-3xl font-bold">My alerts</h1>
    <p className="mt-2 text-muted-foreground">Newly approved used car listings matching your searches appear here. Your own listings are excluded.</p>
    <p className="mt-3 rounded-lg border border-border bg-muted p-3 text-sm">Email alerts are coming soon, once the sender domain is configured. Alerts are currently available in your account.</p>
    {data.length === 0 ? <p className="mt-6">You have not saved any searches yet.</p> : <ul className="mt-6 grid gap-4">{data.map((item) => <li key={item.id} className="rounded-xl border border-border bg-card p-4">
      <h2 className="[overflow-wrap:anywhere] text-lg font-semibold">{item.name}</h2>
      <SearchMatches userId={user.id} searchId={item.id} />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button asChild><Link to="/annonces" search={parseListingSearch(item.criteria && typeof item.criteria === "object" && !Array.isArray(item.criteria) ? item.criteria : {})}>View listings</Link></Button>
        <Button variant="outline" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>Delete alert</Button>
      </div>
    </li>)}</ul>}
    <Button asChild variant="outline" className="mt-6"><Link to="/annonces">New search</Link></Button>
    <p className="mt-4 text-sm text-muted-foreground">The 50 most recent searches are shown.</p>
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
    onError: () => toast.error("Unable to mark this alert as read."),
  });
  if (query.isPending) return <p className="mt-3 text-sm">Loading matches…</p>;
  if (query.isError) return <div className="mt-3"><p>Matches could not be loaded.</p><Button variant="outline" onClick={() => void query.refetch()}>Try again</Button></div>;
  return <div className="mt-3">
    {query.data.items.length === 0 ? <p className="text-sm text-muted-foreground">No new matching listings yet.</p> : <ul className="divide-y divide-border">{query.data.items.map((alert) => alert.listings ? <li key={alert.id} className="py-3">
      {!alert.read_at ? <span className="text-xs font-semibold text-primary">New listing</span> : <span className="text-xs text-muted-foreground">Accessed</span>}
      <Link to="/annonces/$id" params={{ id: slugParam(alert.listings.title, alert.listings.id) }} onClick={() => mark.mutate(alert.id)} className="mt-1 block [overflow-wrap:anywhere] font-semibold hover:underline">{alert.listings.title}</Link>
      <p className="text-price">{formatPrice(alert.listings.price, alert.listings.currency)}</p>
    </li> : null)}</ul>}
    {query.data.count > 10 ? <div className="mt-2 flex items-center gap-2"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm">Page {page}</span><Button variant="outline" disabled={page * 10 >= query.data.count} onClick={() => setPage(page + 1)}>Next</Button></div> : null}
  </div>;
}
