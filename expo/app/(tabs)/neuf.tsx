import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { CatalogList } from "@/components/catalog-list";
import { Price } from "@/components/display";
import { Photo } from "@/components/photo";
import { listNewCars, type ListNewCarsOutput } from "@/lib/api.gen";
import { fuelLabel } from "@/lib/format";
import { useColumns } from "@/lib/layout";
import { radius, space } from "@/lib/theme";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Car = ListNewCarsOutput["cars"][number];

function CarCard({ item, width }: { item: Car; width: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.brand} ${item.model}`}
      className="rounded-card bg-card active:bg-secondary"
      style={{ width, padding: space.stack, gap: space.stack }}
      onPress={() => router.push({ pathname: "/voiture/[id]", params: { id: item.id } })}
    >
      <Photo uri={item.image} contain style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: radius.card - space.stack }} />
      <View style={{ gap: 2, paddingHorizontal: space.inline, paddingBottom: space.inline }}>
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {[item.brand, fuelLabel(item.fuel)].filter(Boolean).join(" · ")}
        </Text>
        <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
          {item.model}
        </Text>
        <Price amount={item.priceFrom} size={17} prefix="dès" />
      </View>
    </Pressable>
  );
}

export default function NewCarsScreen() {
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());
  const { columns, width } = useColumns(150, space.item, space.inset);
  const list = usePaged<Car>(q, async (offset) => {
    const page = await listNewCars(q ? { q, offset } : { offset });
    return { items: page.cars, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      title="Voitures neuves"
      searchLabel="Rechercher une marque ou un modèle"
      query={query}
      onQuery={setQuery}
      columns={columns}
      items={list.items}
      status={list.status}
      loadingMore={list.loadingMore}
      refreshing={list.refreshing}
      ended={list.nextOffset === null}
      onRetry={list.retry}
      onRefresh={list.refresh}
      onEnd={list.loadMore}
      keyOf={(item) => item.id}
      renderItem={(item) => <CarCard item={item} width={width} />}
      skeleton={<View className="rounded-card bg-muted" style={{ height: 150 }} />}
      failed="Les voitures neuves n’ont pas pu être chargées."
      empty={q ? `Aucun modèle pour « ${q} ».` : "Aucun modèle au catalogue pour le moment."}
    />
  );
}
