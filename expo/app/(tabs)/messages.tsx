import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { Button } from "@/components/ui/Button";
import { listConversations, type ListConversationsOutput } from "@/lib/api.gen";
import { formatDay } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useSession } from "@/lib/supabase-auth";
import { usePaged } from "@/lib/use-paged";

type Conversation = ListConversationsOutput["conversations"][number];

function Row({ item, first }: { item: Conversation; first: boolean }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Conversation avec ${item.otherName}, ${item.listingTitle}`}
      className="active:bg-secondary"
      style={{ minHeight: 64, justifyContent: "center", gap: 2, paddingVertical: space.item, borderTopWidth: first ? 0 : hairline, borderTopColor: colors.border }}
      onPress={() => router.push({ pathname: "/conversation/[id]", params: { id: item.id } })}
    >
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: space.item }}>
        <Text className="text-[17px] font-semibold text-foreground" style={{ flex: 1 }} numberOfLines={1}>
          {item.otherName}
        </Text>
        <Text className="text-[13px] text-muted-foreground">{formatDay(item.updatedAt)}</Text>
      </View>
      <Text className="text-[15px] text-muted-foreground" numberOfLines={1}>
        {item.listingTitle}
      </Text>
    </Pressable>
  );
}

function Conversations({ userId }: { userId: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const list = usePaged<Conversation>(userId, async (offset) => {
    const page = await listConversations({ offset });
    return { items: page.conversations, nextOffset: page.nextOffset };
  });

  // New messages arrive while the tab is away: read again when it comes back, except on its first showing.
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
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => <Row item={item} first={index === 0} />}
      contentInsetAdjustmentBehavior="automatic"
      onEndReachedThreshold={0.6}
      onEndReached={list.loadMore}
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} />}
      contentContainerStyle={{
        width: "100%",
        maxWidth: READABLE_WIDTH,
        alignSelf: "center",
        paddingHorizontal: space.inset,
        paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
        paddingBottom: clearance + space.group,
      }}
      ListHeaderComponent={
        <View style={{ paddingBottom: space.item }}>
          <Display size={34} accessibilityRole="header">
            Messages
          </Display>
        </View>
      }
      ListEmptyComponent={
        list.status === "loading" ? (
          <View style={{ gap: space.item }} accessibilityLabel="Chargement">
            {[0, 1, 2, 3].map((i) => (
              <View key={i} className="rounded-control bg-muted" style={{ height: 52 }} />
            ))}
          </View>
        ) : list.status === "error" ? (
          <View className="items-start gap-item py-group">
            <Text className="text-[17px] text-foreground">Vos conversations n’ont pas pu être chargées.</Text>
            <Button variant="tinted" onPress={list.retry}>
              Réessayer
            </Button>
          </View>
        ) : (
          <View className="items-start gap-item py-group">
            <Text className="text-[17px] text-muted-foreground">
              Vos échanges avec les vendeurs apparaîtront ici. Ouvrez une annonce et touchez « Message » pour écrire.
            </Text>
            <Button variant="tinted" onPress={() => router.navigate("/")}>
              Voir les annonces
            </Button>
          </View>
        )
      }
      ListFooterComponent={list.loadingMore ? <ActivityIndicator color={colors.primary} style={{ paddingVertical: space.inset }} /> : undefined}
    />
  );
}

export default function MessagesScreen() {
  const { session, loading } = useSession();
  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) {
    return <SignInPrompt title="Messages" reason="Connectez-vous pour retrouver vos conversations avec les vendeurs et les acheteurs." />;
  }
  return <Conversations key={session.user.id} userId={session.user.id} />;
}
