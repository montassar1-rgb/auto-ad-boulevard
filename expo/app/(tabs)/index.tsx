import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CatalogList } from "@/components/catalog-list";
import { Price } from "@/components/display";
import { Photo } from "@/components/photo";
import { listListings, type ListListingsOutput } from "@/lib/api.gen";
import { formatKm } from "@/lib/format";
import { radius, space } from "@/lib/theme";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Listing = ListListingsOutput["listings"][number];

function ListingRow({ item }: { item: Listing }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${item.year}, ${item.city}`}
      className="rounded-card bg-card active:bg-secondary"
      style={{ flexDirection: "row", gap: space.item, padding: space.stack }}
      onPress={() => router.push({ pathname: "/annonce/[id]", params: { id: item.id } })}
    >
      <Photo uri={item.image} style={{ width: 124, height: 96, borderRadius: radius.card - space.stack }} />
      <View style={{ flex: 1, justifyContent: "center", gap: 4, paddingRight: space.inline }}>
        {item.urgent || item.featured ? (
          <Text className="text-[13px] font-semibold text-primary">{item.urgent ? "Urgent" : "À la une"}</Text>
        ) : null}
        <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
          {item.title}
        </Text>
        <Price amount={item.price} currency={item.currency} />
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {[String(item.year), formatKm(item.mileage), item.city].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </Pressable>
  );
}

export default function ListingsScreen() {
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());
  const list = usePaged<Listing>(q, async (offset) => {
    const page = await listListings(q ? { q, offset } : { offset });
    return { items: page.listings, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      title="Annonces"
      searchLabel="Rechercher une voiture d’occasion"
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
      renderItem={(item) => <ListingRow item={item} />}
      skeleton={<View className="rounded-card bg-muted" style={{ height: 112 }} />}
      failed="Les annonces n’ont pas pu être chargées."
      empty={q ? `Aucune annonce pour « ${q} ».` : "Aucune annonce en ligne pour le moment."}
    />
  );
}
