import { SymbolView } from "expo-symbols";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const SIZE = 44;

export type Heart = { on: boolean; onToggle: () => void };

/** The round heart that keeps an ad in the member's favourites. */
export function FavoriteHeart({ on, onToggle, title, style }: Heart & { title?: string; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();
  const action = on ? "Retirer des favoris" : "Ajouter aux favoris";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title ? `${action} : ${title}` : action}
      accessibilityState={{ selected: on }}
      onPress={onToggle}
      className="bg-card active:opacity-70"
      style={[{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: "center", justifyContent: "center" }, style]}
    >
      <SymbolView {...symbolProps(on ? "heart.fill" : "heart")} size={24} tintColor={on ? colors.primary : colors.foreground} />
    </Pressable>
  );
}

/** Where the heart sits over a card's photo: beside the card, not inside it, since a button within a button fails in some previews. */
export const HEART_OVER_PHOTO = { position: "absolute", top: 6, right: 6 } as const;
