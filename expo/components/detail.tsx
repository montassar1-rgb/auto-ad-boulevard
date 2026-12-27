import { type ReactNode, useState } from "react";
import { FlatList, Linking, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AdBanner } from "@/components/ad-banner";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/Button";
import { dialLink, formatPhone } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

/** The photos of one item, swiped sideways, with their position. */
export function Gallery({ images, label, contain }: { images: string[]; label: string; contain?: boolean }) {
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, READABLE_WIDTH);
  const height = Math.round(width * 0.66);
  const [index, setIndex] = useState(0);
  if (images.length === 0) return <Photo uri={null} style={{ width, height, alignSelf: "center" }} />;
  return (
    <View style={{ width, alignSelf: "center" }}>
      <FlatList
        horizontal
        pagingEnabled
        data={images}
        keyExtractor={(uri) => uri}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index: i }) => (
          <Photo uri={item} contain={contain} style={{ width, height, borderWidth: 0 }} label={`${label}, photo ${i + 1} sur ${images.length}`} />
        )}
      />
      {images.length > 1 ? (
        <View
          style={{ position: "absolute", right: space.item, bottom: space.item, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: radius.control, paddingHorizontal: 10, paddingVertical: 4 }}
        >
          <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
            {index + 1} / {images.length}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Label and value lines of one item; lines with no value are left out. */
export function Facts({ rows }: { rows: [string, string | null | undefined][] }) {
  const colors = useThemeColors();
  const shown = rows.filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <View className="rounded-card bg-card" style={{ paddingHorizontal: space.inset }}>
      {shown.map(([label, value], i) => (
        <View
          key={label}
          style={{ flexDirection: "row", gap: space.item, minHeight: 44, alignItems: "center", paddingVertical: 10, borderTopWidth: i === 0 ? 0 : hairline, borderTopColor: colors.border }}
        >
          <Text className="text-[15px] text-muted-foreground" style={{ flex: 1 }}>
            {label}
          </Text>
          <Text className="text-right text-[15px] font-semibold text-foreground" style={{ flex: 1.4 }}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

type DetailProps = {
  status: "loading" | "ready" | "error" | "missing";
  failed: string;
  missing: string;
  onRetry: () => void;
  gallery: ReactNode;
  children: ReactNode;
  /** The number the bottom button calls; empty hides the button. */
  phone?: string;
  /** A second way to reach the seller, beside the call button. */
  action?: { label: string; onPress: () => void; disabled?: boolean };
  /** One line above the buttons, for an action that could not be done. */
  note?: string;
};

/** A detail screen: photos to the edges, the item's facts in one column, and the call button within thumb reach. */
export function DetailScreen({ status, failed, missing, onRetry, gallery, children, phone, action, note }: DetailProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const hasBar = Boolean(phone || action);
  const bar = hasBar ? 44 + space.item * 2 + insets.bottom + (note ? 44 : 0) : insets.bottom;

  if (status !== "ready") {
    return (
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.inset, gap: space.item }}>
        {status === "loading" ? (
          <View style={{ gap: space.item }} accessibilityLabel="Chargement">
            <View className="rounded-card bg-muted" style={{ height: 220 }} />
            <View className="rounded-control bg-muted" style={{ height: 28, width: "70%" }} />
            <View className="rounded-control bg-muted" style={{ height: 24, width: "40%" }} />
            <View className="rounded-card bg-muted" style={{ height: 180 }} />
          </View>
        ) : (
          <View className="items-start gap-item py-group">
            <Text className="text-[17px] text-foreground">
              {status === "missing" ? missing : isBackendAvailable() ? failed : "Les données Sayara ne sont pas disponibles dans cet aperçu."}
            </Text>
            {status === "error" ? (
              <Button variant="tinted" onPress={onRetry}>
                Réessayer
              </Button>
            ) : null}
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: bar + space.group }}>
        {gallery}
        <View style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", padding: space.inset, gap: space.inset }}>
          {children}
          <AdBanner />
        </View>
      </ScrollView>
      {hasBar ? (
        <View
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.inset, paddingTop: space.item, paddingBottom: insets.bottom + space.item, backgroundColor: colors.background }}
        >
          <View style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", gap: space.stack }}>
            {note ? (
              <Text className="text-[15px] text-foreground" accessibilityLiveRegion="polite">
                {note}
              </Text>
            ) : null}
            <View style={{ flexDirection: "row", gap: space.item }}>
              {action ? (
                <View style={{ flex: 1 }}>
                  <Button variant={phone ? "tinted" : "default"} disabled={action.disabled} onPress={action.onPress}>
                    {action.label}
                  </Button>
                </View>
              ) : null}
              {phone ? (
                <View style={{ flex: 1 }}>
                  <Button accessibilityLabel={`Appeler le ${formatPhone(phone)}`} onPress={() => void Linking.openURL(dialLink(phone))}>
                    {action ? "Appeler" : `Appeler · ${formatPhone(phone)}`}
                  </Button>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
