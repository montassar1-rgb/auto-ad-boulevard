import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { CardSkeleton, ListingCard, type Listing, type NewCar, NewCarCard } from "@/components/cards";
import { CatalogList } from "@/components/catalog-list";
import { Chip, FilterPill } from "@/components/filter-pill";
import { PlaceFilters } from "@/components/place-filters";
import { listListings, listNewCars } from "@/lib/api.gen";
import { useFavorites } from "@/lib/favorites";
import { group } from "@/lib/format";
import { space } from "@/lib/theme";
import { brandOptions, modelOptions, useSearchChoices } from "@/lib/use-choices";
import { useDebounced, usePaged } from "@/lib/use-paged";

const SECTIONS = [
  { value: "occasion", label: "Occasions" },
  { value: "neuf", label: "Neuf" },
  { value: "electrique", label: "Électrique" },
] as const;
type Section = (typeof SECTIONS)[number]["value"];

const BUDGETS = [20000, 30000, 50000, 80000, 120000].map((max) => ({ value: String(max), label: `Jusqu’à ${group(max)} DT` }));

// The values the site stores for a used car's fuel.
const FUELS = [
  { value: "essence", label: "Essence" },
  { value: "diesel", label: "Diesel" },
  { value: "hybride", label: "Hybride" },
  { value: "electrique", label: "Électrique" },
  { value: "gpl", label: "GPL" },
];

type Item = { kind: "listing"; data: Listing } | { kind: "car"; data: NewCar };

function isSection(value: unknown): value is Section {
  return SECTIONS.some((s) => s.value === value);
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(isSection(params.section) ? params.section : "occasion");
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [delegation, setDelegation] = useState<string | null>(null);
  const [budget, setBudget] = useState<string | null>(null);
  const [fuel, setFuel] = useState<string | null>(null);
  const q = useDebounced(query.trim());
  const hearts = useFavorites("listing");

  const used = section === "occasion";
  const choices = useSearchChoices(used ? "occasion" : section);
  // Tunisian places and budgets in dinars only filter local used cars.
  const local = section === "occasion";

  // Each section has its own brands and models, so a choice made in one does not carry over.
  const pick = (next: Section) => {
    if (next === section) return;
    setSection(next);
    setBrand(null);
    setModel(null);
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;

  // A tile on the home screen opens this page on its section.
  useEffect(() => {
    if (isSection(params.section)) pickRef.current(params.section);
  }, [params.section]);

  const key = [section, q, brand, model, local ? city : "", local ? delegation : "", local ? budget : "", local ? fuel : ""].join("|");
  const list = usePaged<Item>(key, async (offset) => {
    const common = { offset, ...(q ? { q } : {}), ...(brand ? { brand } : {}), ...(model ? { model } : {}) };
    if (section === "occasion") {
      const page = await listListings({
        ...common,
        section,
        ...(local && city ? { city } : {}),
        ...(local && delegation ? { delegation } : {}),
        ...(local && budget ? { maxPrice: Number(budget) } : {}),
        ...(local && fuel ? { fuel } : {}),
      });
      return { items: page.listings.map((data) => ({ kind: "listing" as const, data })), nextOffset: page.nextOffset };
    }
    const page = await listNewCars({ ...common, ...(section === "electrique" ? { fuel: "electrique" } : {}) });
    return { items: page.cars.map((data) => ({ kind: "car" as const, data })), nextOffset: page.nextOffset };
  });

  const filtered = Boolean(q || brand || model || (local && (city || delegation || budget || fuel)));

  return (
    <CatalogList
      title="Trouver une voiture"
      tabbed={false}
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
            <Chip key={s.value} label={s.label} selected={section === s.value} onPress={() => pick(s.value)} />
          ))}
        </ScrollView>
      }
      filters={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
          <FilterPill
            label="Marque"
            icon="car"
            allLabel="Toutes les marques"
            options={brandOptions(choices)}
            value={brand}
            onChange={(next) => {
              setBrand(next);
              setModel(null);
            }}
          />
          <FilterPill
            label="Modèle"
            allLabel="Tous les modèles"
            hint="Choisissez d’abord une marque"
            disabled={!brand}
            options={modelOptions(choices, brand)}
            value={model}
            onChange={setModel}
          />
          {local ? (
            <PlaceFilters
              choices={choices}
              city={city}
              delegation={delegation}
              onChange={(nextCity, nextDelegation) => {
                setCity(nextCity);
                setDelegation(nextDelegation);
              }}
            />
          ) : null}
          {local ? (
            <FilterPill label="Carburant" allLabel="Tous les carburants" options={FUELS} value={fuel} onChange={setFuel} />
          ) : null}
          {local ? (
            <FilterPill label="Budget" icon="banknote" allLabel="Tous les budgets" options={BUDGETS} value={budget} onChange={setBudget} />
          ) : null}
          {hearts.note ? <Text className="w-full text-[13px] text-destructive">{hearts.note}</Text> : null}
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
      keyOf={(item) => `${item.kind}-${item.data.id}`}
      renderItem={(item) =>
        item.kind === "listing" ? (
          <ListingCard
            item={item.data}
            // Favourites keep used cars only.
            heart={local ? { on: hearts.saved.has(item.data.id), onToggle: () => hearts.toggle(item.data.id) } : undefined}
          />
        ) : (
          <NewCarCard item={item.data} />
        )
      }
      skeleton={<CardSkeleton />}
      failed="Les voitures n’ont pas pu être chargées."
      empty={filtered ? "Aucune voiture ne correspond à cette recherche." : "Aucune voiture en ligne ici pour le moment."}
    />
  );
}
