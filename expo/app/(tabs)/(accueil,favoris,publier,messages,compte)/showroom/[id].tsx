import { useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { CardSkeleton, ListingCard, type Listing } from "@/components/cards";
import { CatalogList } from "@/components/catalog-list";
import { listListings } from "@/lib/api.gen";
import { useDebounced, usePaged } from "@/lib/use-paged";

/** The ads of one showroom, opened from the showrooms list. */
export default function ShowroomListingsScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());
  const list = usePaged<Listing>(`${id}|${q}`, async (offset) => {
    const page = await listListings({ offset, sellerId: id, ...(q ? { q } : {}) });
    return { items: page.listings, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      tabbed={false}
      title={name || "Showroom"}
      searchLabel="Rechercher dans ses annonces"
      query={query}
      onQuery={setQuery}
      items={list.items}
      status={list.status}
      loadingMore={list.loadingMore}
      refreshing={list.refreshing}
      ended={list.nextOffset === null}
      onRetry={list.retry}
      onRefresh={list.refresh}
      onEnd={list.loadMore}
      keyOf={(item) => item.id}
      renderItem={(item) => <ListingCard item={item} />}
      skeleton={<CardSkeleton />}
      failed="Les annonces n’ont pas pu être chargées."
      empty={q ? "Aucune annonce ne correspond à cette recherche." : "Ce showroom n’a pas d’annonce en ligne pour le moment."}
    />
  );
}
