import { useState } from "react";
import { Text, View } from "react-native";

import { CardSkeleton, type Part, PartCard } from "@/components/cards";
import { CatalogList } from "@/components/catalog-list";
import { FilterPill } from "@/components/filter-pill";
import { PlaceFilters } from "@/components/place-filters";
import { listParts, type ListPartsOutput } from "@/lib/api.gen";
import { useFavorites } from "@/lib/favorites";
import { vinFrom } from "@/lib/format";
import { space } from "@/lib/theme";
import { brandOptions, modelOptions, useSearchChoices } from "@/lib/use-choices";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Family = ListPartsOutput["families"][number];

const CONDITIONS = [
  { value: "neuf", label: "Neuf" },
  { value: "occasion", label: "Occasion" },
];

export default function PartsScreen() {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const [condition, setCondition] = useState<string | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [delegation, setDelegation] = useState<string | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const choices = useSearchChoices();
  const hearts = useFavorites("part");
  const text = useDebounced(query.trim());
  // A full VIN lists the parts of vehicles of the same type; any other text searches titles and references.
  const vin = vinFrom(text);
  const q = vin ? "" : text;

  const key = [text, family, sub, condition, brand, model, city, delegation].map((v) => v ?? "").join("|");
  const list = usePaged<Part>(key, async (offset) => {
    const page = await listParts({
      offset,
      ...(q ? { q } : {}),
      ...(vin ? { vin } : {}),
      ...(family ? { category: family } : {}),
      ...(sub ? { subcategory: sub } : {}),
      ...(condition ? { condition } : {}),
      ...(brand ? { brand } : {}),
      ...(model ? { model } : {}),
      ...(city ? { city } : {}),
      ...(delegation ? { delegation } : {}),
    });
    setFamilies(page.families);
    return { items: page.parts, nextOffset: page.nextOffset };
  });

  const filtered = Boolean(text || family || sub || condition || brand || model || city || delegation);

  return (
    <CatalogList
      tabbed={false}
      title="Pièces détachées"
      searchLabel="Pièce, référence ou VIN"
      query={query}
      onQuery={setQuery}
      filters={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
          <FilterPill
            label="Catégorie"
            icon="gearshape"
            allLabel="Toutes les catégories"
            options={families}
            value={family}
            onChange={(next) => {
              setFamily(next);
              setSub(null);
            }}
          />
          <FilterPill
            label="Sous-catégorie"
            allLabel="Toutes les sous-catégories"
            hint="Choisissez d’abord une catégorie"
            disabled={!family}
            options={families.find((f) => f.value === family)?.children ?? []}
            value={sub}
            onChange={setSub}
          />
          <FilterPill label="État" allLabel="Neuf et occasion" options={CONDITIONS} value={condition} onChange={setCondition} />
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
          <PlaceFilters
            choices={choices}
            city={city}
            delegation={delegation}
            onChange={(nextCity, nextDelegation) => {
              setCity(nextCity);
              setDelegation(nextDelegation);
            }}
          />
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
      keyOf={(item) => item.id}
      renderItem={(item) => <PartCard item={item} heart={{ on: hearts.saved.has(item.id), onToggle: () => hearts.toggle(item.id) }} />}
      skeleton={<CardSkeleton />}
      failed="Les pièces n’ont pas pu être chargées."
      empty={filtered ? "Aucune pièce ne correspond à cette recherche." : "Aucune pièce en ligne pour le moment."}
    />
  );
}
