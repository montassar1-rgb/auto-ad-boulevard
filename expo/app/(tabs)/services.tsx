import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { CatalogList } from "@/components/catalog-list";
import { Photo } from "@/components/photo";
import { listServices, type ListServicesOutput } from "@/lib/api.gen";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Service = ListServicesOutput["services"][number];
type Category = ListServicesOutput["categories"][number];

function ServiceRow({ item }: { item: Service }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${item.providerName}, ${item.city}`}
      className="rounded-card bg-card active:bg-secondary"
      style={{ flexDirection: "row", gap: space.item, padding: space.stack }}
      onPress={() => router.push({ pathname: "/service/[id]", params: { id: item.id } })}
    >
      <View>
        <Photo uri={item.image} style={{ width: 124, height: 96, borderRadius: radius.card - space.stack }} />
        {item.logo ? (
          <Photo
            uri={item.logo}
            contain
            style={{ position: "absolute", right: -8, bottom: -4, width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.card, backgroundColor: colors.card }}
          />
        ) : null}
      </View>
      <View style={{ flex: 1, justifyContent: "center", gap: 4, paddingLeft: space.inline, paddingRight: space.inline }}>
        <Text className="text-[13px] font-semibold text-primary" numberOfLines={1}>
          {item.categoryLabel}
        </Text>
        <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
          {item.title}
        </Text>
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {item.providerName}
        </Text>
        <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
          {[item.city, item.delegation].filter(Boolean).join(", ")}
        </Text>
      </View>
    </Pressable>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={selected ? "bg-primary active:opacity-80" : "bg-card active:bg-secondary"}
      style={{ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: space.inset, borderRadius: 22, borderWidth: hairline, borderColor: selected ? colors.primary : colors.border }}
    >
      <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>{label}</Text>
    </Pressable>
  );
}

export default function ServicesScreen() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const q = useDebounced(query.trim());
  const list = usePaged<Service>(`${q}|${category ?? ""}`, async (offset) => {
    const page = await listServices({ offset, ...(q ? { q } : {}), ...(category ? { category } : {}) });
    setCategories(page.categories);
    return { items: page.services, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      title="Services auto"
      searchLabel="Rechercher un service"
      query={query}
      onQuery={setQuery}
      filters={
        categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ marginHorizontal: -space.inset }}
            contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.inset }}
          >
            <Chip label="Tous" selected={category === null} onPress={() => setCategory(null)} />
            {categories.map((c) => (
              <Chip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
            ))}
          </ScrollView>
        ) : undefined
      }
      items={list.items}
      status={list.status}
      loadingMore={list.loadingMore}
      refreshing={list.refreshing}
      ended={list.nextOffset === null}
      onRetry={list.retry}
      onRefresh={list.refresh}
      onEnd={list.loadMore}
      keyOf={(item) => item.id}
      renderItem={(item) => <ServiceRow item={item} />}
      skeleton={<View className="rounded-card bg-muted" style={{ height: 112 }} />}
      failed="Les services n’ont pas pu être chargés."
      empty={q || category ? "Aucun service ne correspond à cette recherche." : "Aucun service en ligne pour le moment."}
    />
  );
}
