import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#fafafa",
    foreground: "#1f2631",
    card: "#ffffff",
    cardForeground: "#1f2631",
    primary: "#e4161a",
    primaryForeground: "#ffffff",
    secondary: "#f0f1f3",
    secondaryForeground: "#1f2631",
    muted: "#f0f1f3",
    mutedForeground: "#545f68",
    destructive: "#b91c1c",
    destructiveForeground: "#ffffff",
    border: "#e5e7eb",
    input: "#f0f1f3",
    price: "#004459",
  },
  dark: {
    background: "#0b0f1a",
    foreground: "#f8fafc",
    card: "#141a2a",
    cardForeground: "#f8fafc",
    primary: "#ff6b6b",
    primaryForeground: "#1a0606",
    secondary: "#1d293d",
    secondaryForeground: "#f8fafc",
    muted: "#1d293d",
    mutedForeground: "#90a1b9",
    destructive: "#ff786e",
    destructiveForeground: "#1a0606",
    border: "#26324a",
    input: "#1d293d",
    price: "#92cee7",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
