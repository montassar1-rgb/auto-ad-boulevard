import type { ReactElement, ReactNode } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AdBanner } from "@/components/ad-banner";
import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useTabSpace } from "@/lib/tab-space";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { READABLE_WIDTH } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { space, useThemeColors } from "@/lib/theme";

type Props<T> = {
  title: string;
  searchLabel: string;
  /** Shown between the title and the search field, such as the sections of a search. */
  beforeSearch?: ReactNode;
  /** False on a screen pushed over the tabs, which has the system bar above it and no tab bar below. */
  tabbed?: boolean;
  query: string;
  onQuery: (text: string) => void;
  /** Filters shown under the search field. */
  filters?: ReactNode;
  items: T[];
  status: "loading" | "ready" | "error";
  loadingMore: boolean;
  refreshing: boolean;
  ended: boolean;
  onRetry: () => void;
  onRefresh: () => void;
  onEnd: () => void;
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactElement;
  /** One placeholder in the shape of an item, repeated while the first page loads. */
  skeleton: ReactElement;
  failed: string;
  empty: string;
  columns?: number;
};

/** A tab's list: title, search, the rows, and the states a list read from the network goes through. */
export function CatalogList<T>(props: Props<T>) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const tabSpace = useTabSpace();
  const columns = props.columns ?? 1;
  const tabbed = props.tabbed ?? true;
  const shown = props.status === "ready" ? props.items : [];

  const body =
    props.status === "loading" ? (
      <View style={{ gap: space.item }} accessibilityLabel="Chargement">
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i}>{props.skeleton}</View>
        ))}
      </View>
    ) : props.status === "error" ? (
      <View className="items-start gap-item py-group">
        <Text className="text-[17px] text-foreground">
          {isBackendAvailable() ? props.failed : "Les données Sayara ne sont pas disponibles dans cet aperçu."}
        </Text>
        <Button variant="tinted" onPress={props.onRetry}>
          Réessayer
        </Button>
      </View>
    ) : (
      <Text className="py-group text-[17px] text-muted-foreground">{props.empty}</Text>
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        key={columns}
        className="flex-1 bg-background"
        data={shown}
        numColumns={columns}
        keyExtractor={props.keyOf}
        renderItem={({ item }) => props.renderItem(item)}
        columnWrapperStyle={columns > 1 ? { gap: space.item } : undefined}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReachedThreshold={0.6}
        onEndReached={props.onEnd}
        refreshControl={<RefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{
          width: "100%",
          maxWidth: columns > 1 ? undefined : READABLE_WIDTH,
          alignSelf: "center",
          paddingHorizontal: space.inset,
          paddingTop: (tabbed && Platform.OS !== "ios" ? insets.top : 0) + space.inset,
          paddingBottom: (tabbed ? clearance : tabSpace) + space.group,
          gap: space.item,
        }}
        ListHeaderComponent={
          <View style={{ gap: space.item, paddingBottom: space.stack }}>
            <Display size={34} accessibilityRole="header">
              {props.title}
            </Display>
            {props.beforeSearch}
            <Input
              value={props.query}
              onChangeText={props.onQuery}
              placeholder={props.searchLabel}
              accessibilityLabel={props.searchLabel}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            {props.filters}
          </View>
        }
        ListEmptyComponent={body}
        ListFooterComponent={
          props.loadingMore ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: space.inset }} />
          ) : props.status === "ready" && props.ended && shown.length > 0 ? (
            <AdBanner />
          ) : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}
