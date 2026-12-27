import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Linking, Text, View } from "react-native";

import { CatalogList } from "@/components/catalog-list";
import { PlaceFilters } from "@/components/place-filters";
import { Button } from "@/components/ui/Button";
import { listChargingStations, type ListChargingStationsOutput } from "@/lib/api.gen";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useSearchChoices } from "@/lib/use-choices";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Station = ListChargingStationsOutput["stations"][number];

function StationCard({ item }: { item: Station }) {
  const colors = useThemeColors();
  const place = [item.region, item.delegation === "Non renseignée" ? "" : item.delegation].filter(Boolean).join(", ");
  return (
    <View
      className="rounded-card bg-card"
      style={{ gap: space.stack, padding: space.inset, borderWidth: hairline, borderColor: colors.border }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.item }}>
        <SymbolView {...symbolProps("bolt.fill")} size={24} tintColor={colors.price} />
        <Text className="flex-1 text-[17px] font-semibold text-foreground">{item.name}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.stack }}>
        <SymbolView {...symbolProps("mappin")} size={16} tintColor={colors.mutedForeground} />
        <Text className="flex-1 text-[15px] text-muted-foreground">{[place, item.address].filter(Boolean).join(" · ")}</Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text className="text-[13px] font-semibold text-foreground">Puissance et prises</Text>
        <Text className="text-[15px] text-muted-foreground">{item.details || "Non renseignées"}</Text>
      </View>
      {item.operator ? (
        <View style={{ gap: 2 }}>
          <Text className="text-[13px] font-semibold text-foreground">Opérateur</Text>
          <Text className="text-[15px] text-muted-foreground">{item.operator}</Text>
        </View>
      ) : null}
      <View style={{ alignItems: "flex-start" }}>
        <Button variant="tinted" accessibilityLabel={`Itinéraire vers ${item.name}`} onPress={() => void Linking.openURL(item.mapsUrl)}>
          Itinéraire
        </Button>
      </View>
    </View>
  );
}

export default function ChargingStationsScreen() {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string | null>(null);
  const [delegation, setDelegation] = useState<string | null>(null);
  const choices = useSearchChoices();
  const q = useDebounced(query.trim());
  const list = usePaged<Station>(`${q}|${region ?? ""}|${delegation ?? ""}`, async (offset) => {
    const page = await listChargingStations({ offset, ...(q ? { q } : {}), ...(region ? { region } : {}), ...(delegation ? { delegation } : {}) });
    return { items: page.stations, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      tabbed={false}
      title="Listes des Bornes"
      searchLabel="Rechercher une borne"
      query={query}
      onQuery={setQuery}
      filters={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
          <PlaceFilters
            choices={choices}
            city={region}
            delegation={delegation}
            onChange={(nextRegion, nextDelegation) => {
              setRegion(nextRegion);
              setDelegation(nextDelegation);
            }}
          />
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
      renderItem={(item) => <StationCard item={item} />}
      skeleton={<View className="rounded-card bg-muted" style={{ height: 168 }} />}
      failed="Les bornes n’ont pas pu être chargées."
      empty={q || region || delegation ? "Aucune borne ne correspond à cette recherche." : "Aucune borne enregistrée pour le moment."}
    />
  );
}
