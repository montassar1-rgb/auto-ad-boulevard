import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import { FlatList, Platform, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CardSkeleton, type Listing, ListingCard, type Part, PartCard } from "@/components/cards";
import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { Button } from "@/components/ui/Button";
import { listFavorites, listPartFavorites } from "@/lib/api.gen";
import { useFavorites } from "@/lib/favorites";
import { READABLE_WIDTH } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";
import { usePaged } from "@/lib/use-paged";

type Row = { kind: "listing"; data: Listing } | { kind: "part"; data: Part } | { kind: "heading"; label: string };

function Favorites({ userId }: { userId: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const list = usePaged<Row>(userId, async () => {
    const [cars, parts] = await Promise.all([listFavorites(), listPartFavorites()]);
    const rows: Row[] = cars.listings.map((data) => ({ kind: "listing", data }));
    // The heading separates the two kinds only when both are there.
    if (parts.parts.length > 0 && rows.length > 0) rows.push({ kind: "heading", label: "Pièces détachées" });
    for (const data of parts.parts) rows.push({ kind: "part", data });
    return { items: rows, nextOffset: null };
  });
  const cars = useFavorites("listing");
  const parts = useFavorites("part");

  // Hearts are added and removed on the ads: read the list again when the tab comes back, except on its first showing.
  const shown = useRef(false);
  const refresh = list.refresh;
  useFocusEffect(
    useCallback(() => {
      if (shown.current) refresh();
      shown.current = true;
      // `refresh` restarts the same request each time; it does not need to re-arm the effect.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={list.status === "ready" ? list.items : []}
      keyExtractor={(item) => (item.kind === "heading" ? item.label : `${item.kind}-${item.data.id}`)}
      renderItem={({ item }) =>
        item.kind === "heading" ? (
          <Text className="pt-2 text-[20px] font-semibold text-foreground" accessibilityRole="header">
            {item.label}
          </Text>
        ) : item.kind === "part" ? (
          <PartCard item={item.data} heart={{ on: parts.saved.has(item.data.id), onToggle: () => parts.toggle(item.data.id) }} />
        ) : (
          <ListingCard item={item.data} heart={{ on: cars.saved.has(item.data.id), onToggle: () => cars.toggle(item.data.id) }} />
        )
      }
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} />}
      contentContainerStyle={{
        width: "100%",
        maxWidth: READABLE_WIDTH,
        alignSelf: "center",
        paddingHorizontal: space.inset,
        paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
        paddingBottom: clearance + space.group,
        gap: space.item,
      }}
      ListHeaderComponent={
        <View style={{ gap: space.stack }}>
          <Display size={34} accessibilityRole="header">
            Favoris
          </Display>
          {cars.note || parts.note ? <Text className="text-[13px] text-destructive">{cars.note || parts.note}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        list.status === "loading" ? (
          <View style={{ gap: space.item }} accessibilityLabel="Chargement">
            <CardSkeleton />
            <CardSkeleton />
          </View>
        ) : list.status === "error" ? (
          <View className="items-start gap-item py-group">
            <Text className="text-[17px] text-foreground">
              {isBackendAvailable() ? "Vos favoris n’ont pas pu être chargés." : "Les données Sayara ne sont pas disponibles dans cet aperçu."}
            </Text>
            <Button variant="tinted" onPress={list.retry}>
              Réessayer
            </Button>
          </View>
        ) : (
          <View className="items-start gap-item py-group">
            <Text className="text-[17px] text-muted-foreground">
              Les voitures et les pièces que vous aimez apparaîtront ici. Touchez le cœur d’une annonce pour la garder.
            </Text>
            <Button variant="tinted" onPress={() => router.push({ pathname: "/recherche", params: { section: "occasion" } })}>
              Voir les annonces
            </Button>
          </View>
        )
      }
    />
  );
}

export default function FavoritesScreen() {
  const { session, loading } = useSession();
  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) {
    return <SignInPrompt title="Favoris" reason="Connectez-vous pour retrouver les annonces que vous avez gardées, ici et sur sayara.tn." />;
  }
  return <Favorites key={session.user.id} userId={session.user.id} />;
}
