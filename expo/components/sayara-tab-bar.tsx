import type { BottomTabBarProps } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CREATE_TAB } from "@/lib/tabs";
import { hairline, useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";

const BAR_HEIGHT = 64;
const CIRCLE = 48;

/** Quick view's tab bar, as in the Sayara mockups: a flat bar with « Publier » as a raised red circle in the middle. */
export function SayaraTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  useToastClearance(BAR_HEIGHT);
  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: BAR_HEIGHT + insets.bottom,
        paddingBottom: insets.bottom,
        flexDirection: "row",
        backgroundColor: colors.card,
        borderTopWidth: hairline,
        borderTopColor: colors.border,
      }}
    >
      {state.routes.map((route) => {
        const { options } = descriptors[route.key];
        const focused = state.routes[state.index]?.key === route.key;
        const create = route.name === CREATE_TAB;
        const tint = focused ? colors.primary : colors.mutedForeground;
        const label = options.title ?? route.name;
        const onPress = () => {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={onPress}
            className="active:opacity-70"
            style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "flex-end", paddingBottom: 8, gap: 2 }}
          >
            {create ? (
              <View
                style={{
                  width: CIRCLE,
                  height: CIRCLE,
                  borderRadius: CIRCLE / 2,
                  marginTop: -14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.primary,
                  borderWidth: 3,
                  borderColor: colors.card,
                }}
              >
                <SymbolView name={{ web: "add" }} tintColor={colors.primaryForeground} size={28} />
              </View>
            ) : (
              options.tabBarIcon?.({ focused, color: tint, size: 26 })
            )}
            <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "600", color: tint }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
