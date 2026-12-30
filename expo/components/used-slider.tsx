import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { FlatList, Pressable, Text, useWindowDimensions, View } from "react-native";

import type { Listing, NewCar } from "@/components/cards";
import { Price } from "@/components/display";
import { Photo } from "@/components/photo";
import { listFavorites, setFavorite } from "@/lib/api.gen";
import { formatKm, fuelLabel } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

const HEART = 44;

/** Used cars in a row that slides sideways: two compact ads on screen and the edge of the third, each with its heart. */
export function UsedSlider({ items, loading }: { items: Listing[]; loading: boolean }) {
  const colors = useThemeColors();
  const { width: screen } = useWindowDimensions();
  const { session } = useSession();
  const userId = session?.user.id;
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState("");

  // Two ads and a sliver of the next one, so the row reads as one that slides.
  const row = Math.min(screen, READABLE_WIDTH) - space.inset;
  const width = Math.floor((row - space.item * 2) / 2.2);

  // Hearts belong to the account and change on other pages: read them each time the home comes back.
  useFocusEffect(
    useCallback(() => {
      if (!userId) {
        setSaved(new Set());
        return;
      }
      let current = true;
      listFavorites()
        .then((answer) => {
          if (current) setSaved(new Set(answer.listings.map((listing) => listing.id)));
        })
        .catch(() => {});
      return () => {
        current = false;
      };
    }, [userId]),
  );

  function toggle(id: string) {
    if (!session) {
      router.push("/connexion");
      return;
    }
    const next = !saved.has(id);
    const apply = (on: boolean) =>
      setSaved((before) => {
        const after = new Set(before);
        if (on) after.add(id);
        else after.delete(id);
        return after;
      });
    apply(next);
    setNote("");
    setFavorite({ id, favorite: next }).catch(() => {
      apply(!next);
      setNote("Vos favoris n’ont pas pu être mis à jour.");
    });
  }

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
              {/* Beside the card, not inside it: a button within a button does not work in every preview. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={on ? `Retirer des favoris : ${item.title}` : `Ajouter aux favoris : ${item.title}`}
                accessibilityState={{ selected: on }}
                onPress={() => toggle(item.id)}
                className="bg-card active:opacity-70"
                style={{ position: "absolute", top: 6, right: 6, width: HEART, height: HEART, borderRadius: HEART / 2, alignItems: "center", justifyContent: "center" }}
              >
                <SymbolView {...symbolProps(on ? "heart.fill" : "heart")} size={24} tintColor={on ? colors.primary : colors.foreground} />
              </Pressable>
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
