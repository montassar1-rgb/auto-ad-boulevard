import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Display } from "@/components/display";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export type Option = { value: string; label: string };

type Props = {
  /** Names the filter while nothing is picked, such as « Ville ». */
  label: string;
  icon?: SFSymbol;
  /** The row that clears the filter, such as « Toutes les villes ». */
  allLabel: string;
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** True while the list depends on another choice, such as a model before its brand. */
  disabled?: boolean;
  /** Read by screen readers while disabled, such as « Choisissez d’abord une marque ». */
  hint?: string;
  /** Shown while nothing is picked, in a form whose field already carries its label. */
  placeholder?: string;
  /** Fills the row, as a form field does. */
  wide?: boolean;
};

/** A rounded filter with a chevron; it opens its choices in a sheet from the bottom. */
export function FilterPill({ label, icon, allLabel, options, value, onChange, disabled = false, hint, placeholder, wide = false }: Props) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const { height } = useWindowDimensions();
  const picked = options.find((o) => o.value === value);
  const tint = picked ? colors.primary : colors.foreground;
  const rows: { value: string | null; label: string }[] = [{ value: null, label: allLabel }, ...options];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={picked ? `${label} : ${picked.label}` : label}
        accessibilityState={{ disabled }}
        accessibilityHint={disabled ? hint : undefined}
        disabled={disabled}
        onPress={() => setOpen(true)}
        className="bg-card active:bg-secondary"
        style={{
          minHeight: 44,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: space.item,
          borderRadius: 22,
          borderWidth: hairline,
          borderColor: picked ? colors.primary : colors.border,
          opacity: disabled ? 0.45 : 1,
          ...(wide ? { alignSelf: "stretch" as const, justifyContent: "space-between" as const } : {}),
        }}
      >
        {icon ? <SymbolView {...symbolProps(icon)} size={18} tintColor={tint} /> : null}
        <Text className={picked ? "text-[15px] font-semibold text-primary" : "text-[15px] text-foreground"}>
          {picked ? picked.label : (placeholder ?? label)}
        </Text>
        <SymbolView {...symbolProps("chevron.down")} size={16} tintColor={tint} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            onPress={() => setOpen(false)}
            className="bg-black/40"
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <View
            className="bg-card"
            style={{ maxHeight: Math.round(height * 0.7), borderTopLeftRadius: radius.hero, borderTopRightRadius: radius.hero, paddingTop: space.margin }}
          >
            <Display size={22} accessibilityRole="header" style={{ paddingHorizontal: space.margin, paddingBottom: space.stack }}>
              {label}
            </Display>
            <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingBottom: insets.bottom + space.inset }}>
              {rows.map((item) => {
                const selected = item.value === value;
                return (
                  <Pressable
                    key={item.value ?? ""}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    className="active:bg-secondary"
                    style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: space.item, paddingHorizontal: space.margin }}
                  >
                    <Text className={selected ? "flex-1 text-[17px] font-semibold text-primary" : "flex-1 text-[17px] text-foreground"}>
                      {item.label}
                    </Text>
                    {selected ? <SymbolView {...symbolProps("checkmark")} size={20} tintColor={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

/** A section of a search: filled red when chosen, as in the mockups. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={selected ? "bg-primary active:opacity-80" : "bg-card active:bg-secondary"}
      style={{ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: space.inset, borderRadius: 22, borderWidth: hairline, borderColor: selected ? colors.primary : colors.border }}
    >
      <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>{label}</Text>
    </Pressable>
  );
}
