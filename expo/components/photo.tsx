import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { View, type ViewStyle } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";

/** A photo from the site at a fixed frame; without one, the frame shows a quiet car mark. */
export function Photo({ uri, style, label, contain }: { uri: string | null; style: ViewStyle; label?: string; contain?: boolean }) {
  const colors = useThemeColors();
  return (
    <View
      style={[{ overflow: "hidden", backgroundColor: colors.muted, borderWidth: hairline, borderColor: colors.border, alignItems: "center", justifyContent: "center" }, style]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          contentFit={contain ? "contain" : "cover"}
          transition={200}
          accessibilityLabel={label}
          accessible={Boolean(label)}
        />
      ) : (
        <SymbolView {...symbolProps("car")} size={28} tintColor={colors.mutedForeground} />
      )}
    </View>
  );
}
