import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Linking, Text, View } from "react-native";

import { CatalogList } from "@/components/catalog-list";
import { FilterPill } from "@/components/filter-pill";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/Button";
import { listShowrooms, type ListShowroomsOutput } from "@/lib/api.gen";
import { dialLink, formatPhone } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { cityOptions, useSearchChoices } from "@/lib/use-choices";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Showroom = ListShowroomsOutput["showrooms"][number];

const LOGO = 64;

function ShowroomCard({ item }: { item: Showroom }) {
  const colors = useThemeColors();
  const count = item.listingsCount;
  return (
    <View className="rounded-card bg-card" style={{ gap: space.item, padding: space.inset, borderWidth: hairline, borderColor: colors.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.item }}>
        {item.logo ? (
          <Photo uri={item.logo} contain label={`Logo de ${item.name}`} style={{ width: LOGO, height: LOGO, borderRadius: LOGO / 2, backgroundColor: colors.card }} />
        ) : (
          <View className="bg-muted" style={{ width: LOGO, height: LOGO, borderRadius: LOGO / 2, alignItems: "center", justifyContent: "center" }}>
            <SymbolView {...symbolProps("storefront")} size={28} tintColor={colors.mutedForeground} />
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
            {item.name}
          </Text>
          <Text className="text-[13px] text-muted-foreground">
            {count === 0 ? "Aucune annonce en ligne" : `${count} annonce${count > 1 ? "s" : ""} en ligne`}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.stack }}>
        <SymbolView {...symbolProps("mappin")} size={16} tintColor={colors.mutedForeground} />
        <Text className="flex-1 text-[15px] text-muted-foreground">{[item.city, item.address].filter(Boolean).join(" · ")}</Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
        <Button
          accessibilityLabel={`Voir les annonces de ${item.name}`}
          onPress={() => router.push({ pathname: "/showroom/[id]", params: { id: item.id, name: item.name } })}
        >
          Voir les annonces
        </Button>
        {item.phone ? (
          <Button variant="tinted" accessibilityLabel={`Appeler ${item.name} au ${formatPhone(item.phone)}`} onPress={() => void Linking.openURL(dialLink(item.phone))}>
            Appeler
          </Button>
        ) : null}
      </View>
    </View>
  );
}

export default function ShowroomsScreen() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<string | null>(null);
  const choices = useSearchChoices();
  const q = useDebounced(query.trim());
  const list = usePaged<Showroom>(`${q}|${city ?? ""}`, async (offset) => {
    const page = await listShowrooms({ offset, ...(q ? { q } : {}), ...(city ? { city } : {}) });
    return { items: page.showrooms, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      tabbed={false}
      title="Showrooms"
      searchLabel="Rechercher un showroom"
      query={query}
      onQuery={setQuery}
      filters={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
          <FilterPill label="Ville" icon="mappin" allLabel="Toutes les villes" options={cityOptions(choices)} value={city} onChange={setCity} />
        </View>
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
      renderItem={(item) => <ShowroomCard item={item} />}
      skeleton={<View className="rounded-card bg-muted" style={{ height: 176 }} />}
      failed="Les showrooms n’ont pas pu être chargés."
      empty={q || city ? "Aucun showroom ne correspond à cette recherche." : "Aucun showroom professionnel pour le moment."}
    />
  );
}
