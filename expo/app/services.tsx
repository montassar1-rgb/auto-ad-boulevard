import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { CardSkeleton, type Service, ServiceCard } from "@/components/cards";
import { CatalogList } from "@/components/catalog-list";
import { FilterPill } from "@/components/filter-pill";
import { PlaceFilters } from "@/components/place-filters";
import { listServices, type ListServicesOutput } from "@/lib/api.gen";
import { space } from "@/lib/theme";
import { useSearchChoices } from "@/lib/use-choices";
import { useDebounced, usePaged } from "@/lib/use-paged";

type Category = ListServicesOutput["categories"][number];

export default function ServicesScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(params.category || null);
  const [city, setCity] = useState<string | null>(null);
  const [delegation, setDelegation] = useState<string | null>(null);
  const choices = useSearchChoices();
  const [categories, setCategories] = useState<Category[]>([]);
  const q = useDebounced(query.trim());
  const list = usePaged<Service>(`${q}|${category ?? ""}|${city ?? ""}|${delegation ?? ""}`, async (offset) => {
    const page = await listServices({ offset, ...(q ? { q } : {}), ...(category ? { category } : {}), ...(city ? { city } : {}), ...(delegation ? { delegation } : {}) });
    setCategories(page.categories);
    return { items: page.services, nextOffset: page.nextOffset };
  });

  return (
    <CatalogList
      tabbed={false}
      title="Services auto"
      searchLabel="Rechercher un service"
      query={query}
      onQuery={setQuery}
      filters={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
          <FilterPill label="Catégorie" icon="wrench" allLabel="Toutes les catégories" options={categories} value={category} onChange={setCategory} />
          <PlaceFilters
            choices={choices}
            city={city}
            delegation={delegation}
            onChange={(nextCity, nextDelegation) => {
              setCity(nextCity);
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
      renderItem={(item) => <ServiceCard item={item} />}
      skeleton={<CardSkeleton />}
      failed="Les services n’ont pas pu être chargés."
      empty={q || category || city || delegation ? "Aucun service ne correspond à cette recherche." : "Aucun service en ligne pour le moment."}
    />
  );
}
