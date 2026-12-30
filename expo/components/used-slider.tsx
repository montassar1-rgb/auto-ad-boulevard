import { router } from "expo-router";
import { FlatList, Pressable, Text, useWindowDimensions, View } from "react-native";

import type { Listing, NewCar } from "@/components/cards";
import { Price } from "@/components/display";
import { Photo } from "@/components/photo";
import { FavoriteHeart, HEART_OVER_PHOTO } from "@/components/favorite-heart";
import { useFavorites } from "@/lib/favorites";
import { formatKm, fuelLabel } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { space } from "@/lib/theme";

/** Used cars in a row that slides sideways: two compact ads on screen and the edge of the third, each with its heart. */
export function UsedSlider({ items, loading }: { items: Listing[]; loading: boolean }) {
  const { width: screen } = useWindowDimensions();
  const { saved, toggle, note } = useFavorites("listing");

  // Two ads and a sliver of the next one, so the row reads as one that slides.
  const row = Math.min(screen, READABLE_WIDTH) - space.inset;
  const width = Math.floor((row - space.item * 2) / 2.2);

  if (loading) {
    return (
      <View style={{ flexDirection: "row", gap: space.item }} accessibilityLabel="Chargement">
        <View className="rounded-card bg-muted" style={{ width, aspectRatio: 0.72 }} />
        <View className="rounded-card bg-muted" style={{ width, aspectRatio: 0.72 }} />
      </View>
    );
  }
  if (items.length === 0) {
    return <Text className="text-[15px] text-muted-foreground">Aucune annonce d’occasion pour le moment.</Text>;
  }

  return (
    <View style={{ gap: space.stack }}>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + space.item}
        decelerationRate="fast"
        // The row runs to both screen edges; its first ad stays aligned with the page.
        style={{ marginHorizontal: -space.inset }}
        contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
        renderItem={({ item }) => {
          const on = saved.has(item.id);
          return (
            <View style={{ width }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.title}, ${item.year}, ${item.city}`}
                onPress={() => router.push({ pathname: "/annonce/[id]", params: { id: item.id } })}
                className="active:opacity-80"
                style={{ gap: 4 }}
              >
                <Photo uri={item.image} style={{ width: "100%", aspectRatio: 0.9, borderRadius: 12 }} />
                <Text className="pt-1 text-[15px] font-semibold text-foreground" numberOfLines={2}>
                  {item.title}
                </Text>
                <Price amount={item.price} currency={item.currency} size={17} />
                <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
                  {[String(item.year), formatKm(item.mileage)].filter(Boolean).join(" · ")}
                </Text>
                <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
                  {item.city}
                </Text>
              </Pressable>
              <FavoriteHeart on={on} onToggle={() => toggle(item.id)} title={item.title} style={HEART_OVER_PHOTO} />
            </View>
          );
        }}
      />
      {note ? <Text className="text-[13px] text-destructive">{note}</Text> : null}
    </View>
  );
}

/** New models in the same sliding row: two compact cards on screen and the edge of the third. */
export function NewCarSlider({ items, loading }: { items: NewCar[]; loading: boolean }) {
  const { width: screen } = useWindowDimensions();
  const row = Math.min(screen, READABLE_WIDTH) - space.inset;
  const width = Math.floor((row - space.item * 2) / 2.2);

  if (loading) {
    return (
      <View style={{ flexDirection: "row", gap: space.item }} accessibilityLabel="Chargement">
        <View className="rounded-card bg-muted" style={{ width, aspectRatio: 0.85 }} />
        <View className="rounded-card bg-muted" style={{ width, aspectRatio: 0.85 }} />
      </View>
    );
  }
  if (items.length === 0) {
    return <Text className="text-[15px] text-muted-foreground">Aucune voiture neuve pour le moment.</Text>;
  }

  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) => item.id}
      showsHorizontalScrollIndicator={false}
      snapToInterval={width + space.item}
      decelerationRate="fast"
      style={{ marginHorizontal: -space.inset }}
      contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.item }}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.brand} ${item.model}`}
          onPress={() => router.push({ pathname: "/voiture/[id]", params: { id: item.id } })}
          className="active:opacity-80"
          style={{ width, gap: 4 }}
        >
          <Photo uri={item.image} contain style={{ width: "100%", aspectRatio: 1.25, borderRadius: 12 }} />
          <Text className="pt-1 text-[15px] font-semibold text-foreground" numberOfLines={2}>
            {item.brand} {item.model}
          </Text>
          <Price amount={item.priceFrom} prefix="dès" size={17} />
          <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
            {["Neuf", fuelLabel(item.fuel)].filter(Boolean).join(" · ")}
          </Text>
        </Pressable>
      )}
    />
  );
}
