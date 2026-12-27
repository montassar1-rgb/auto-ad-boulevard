import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import { CardSkeleton, ListingCard, type Listing, type NewCar, NewCarCard } from "@/components/cards";
import { CatalogList } from "@/components/catalog-list";
import { Chip, FilterPill } from "@/components/filter-pill";
import { listListings, listNewCars } from "@/lib/api.gen";
import { group } from "@/lib/format";
import { GOVERNORATES } from "@/lib/tabs";
import { space } from "@/lib/theme";
import { useDebounced, usePaged } from "@/lib/use-paged";

const SECTIONS = [
  { value: "occasion", label: "Occasions" },
  { value: "neuf", label: "Neuf" },
  { value: "electrique", label: "Électrique" },
  { value: "export", label: "Export" },
] as const;
type Section = (typeof SECTIONS)[number]["value"];

const CITIES = GOVERNORATES.map((name) => ({ value: name, label: name }));
const BUDGETS = [20000, 30000, 50000, 80000, 120000].map((max) => ({ value: String(max), label: `Jusqu’à ${group(max)} DT` }));

type Item = { kind: "listing"; data: Listing } | { kind: "car"; data: NewCar };

function isSection(value: unknown): value is Section {
  return SECTIONS.some((s) => s.value === value);
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(isSection(params.section) ? params.section : "occasion");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<string | null>(null);
  const [budget, setBudget] = useState<string | null>(null);
  const q = useDebounced(query.trim());

  // A tile on the home screen opens this tab on its section.
  useEffect(() => {
    if (isSection(params.section)) setSection(params.section);
  }, [params.section]);

  const used = section === "occasion" || section === "export";
  const list = usePaged<Item>(`${section}|${q}|${used ? city : ""}|${section === "occasion" ? budget : ""}`, async (offset) => {
    const text = q ? { q } : {};
    if (section === "occasion" || section === "export") {
      const page = await listListings({
        offset,
        section,
        ...text,
        ...(city ? { city } : {}),
        ...(section === "occasion" && budget ? { maxPrice: Number(budget) } : {}),
      });
      return { items: page.listings.map((data) => ({ kind: "listing" as const, data })), nextOffset: page.nextOffset };
    }
    const page = await listNewCars({ offset, ...text, ...(section === "electrique" ? { fuel: "electrique" } : {}) });
    return { items: page.cars.map((data) => ({ kind: "car" as const, data })), nextOffset: page.nextOffset };
  });

  const filtered = Boolean(q || (used && city) || (section === "occasion" && budget));

  return (
    <CatalogList
      title="Trouver une voiture"
      searchLabel={used ? "Marque ou modèle" : "Marque ou modèle neuf"}
      query={query}
      onQuery={setQuery}
      beforeSearch={
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginHorizontal: -space.inset }}
          contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.inset }}
        >
          {SECTIONS.map((s) => (
            <Chip key={s.value} label={s.label} selected={section === s.value} onPress={() => setSection(s.value)} />
          ))}
        </ScrollView>
      }
      filters={
        used ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
            <FilterPill label="Ville" icon="mappin" allLabel="Toutes les villes" options={CITIES} value={city} onChange={setCity} />
            {section === "occasion" ? (
              <FilterPill label="Budget" icon="banknote" allLabel="Tous les budgets" options={BUDGETS} value={budget} onChange={setBudget} />
            ) : null}
          </View>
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
      keyOf={(item) => `${item.kind}-${item.data.id}`}
      renderItem={(item) => (item.kind === "listing" ? <ListingCard item={item.data} /> : <NewCarCard item={item.data} />)}
      skeleton={<CardSkeleton />}
      failed="Les voitures n’ont pas pu être chargées."
      empty={filtered ? "Aucune voiture ne correspond à cette recherche." : "Aucune voiture en ligne ici pour le moment."}
    />
  );
}
