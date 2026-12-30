import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import { Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { SITE_URL } from "@/lib/tabs";
import { hairline, space, useThemeColors } from "@/lib/theme";

const KINDS = [
  { value: "voiture", title: "Une voiture", detail: "Voiture d’occasion", icon: "car.fill", path: "/deposer" },
  { value: "service", title: "Un service auto", detail: "Entretien, réparation et plus", icon: "wrench.fill", path: "/deposer-service" },
  { value: "piece", title: "Une pièce détachée", detail: "Pièce neuve ou d’occasion", icon: "gearshape.fill", path: "/deposer-piece" },
] as const satisfies readonly { value: string; title: string; detail: string; icon: SFSymbol; path: string }[];

const STEPS: { label: string; icon: SFSymbol }[] = [
  { label: "Ajouter les informations", icon: "doc.text" },
  { label: "Choisir vos photos", icon: "photo" },
  { label: "Envoyer pour validation", icon: "paperplane" },
];

export default function PublishScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("voiture");
  const chosen = KINDS.find((k) => k.value === kind) ?? KINDS[0];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.inset,
        paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
        paddingBottom: clearance + space.group,
        gap: space.item,
      }}
    >
      <Display size={34} accessibilityRole="header">
        Publier une annonce
      </Display>
      <Text className="text-[17px] text-foreground">Que souhaitez-vous proposer ?</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.item }}>
        {KINDS.map((k) => {
          const selected = k.value === kind;
          return (
            <Pressable
              key={k.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${k.title}, ${k.detail}`}
              onPress={() => setKind(k.value)}
              className="rounded-card bg-card active:bg-secondary"
              style={{ flexBasis: "47%", flexGrow: 1, gap: space.stack, padding: space.inset, borderWidth: selected ? 2 : hairline, borderColor: selected ? colors.primary : colors.border }}
            >
              <View className="bg-primary/10" style={{ width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" }}>
                <SymbolView {...symbolProps(k.icon)} size={34} tintColor={colors.primary} />
              </View>
              <Text className="text-[17px] font-semibold text-foreground">{k.title}</Text>
              <Text className="text-[13px] text-muted-foreground">{k.detail}</Text>
            </Pressable>
          );
        })}
      </View>

      <View className="rounded-card bg-card" style={{ gap: space.item, padding: space.inset, borderWidth: hairline, borderColor: colors.border }}>
        <Display size={22} accessibilityRole="header">
          Votre annonce en 3 étapes
        </Display>
        {STEPS.map((step, index) => (
          <View key={step.label} style={{ flexDirection: "row", alignItems: "center", gap: space.item, minHeight: 44 }}>
            <View className="bg-primary/10" style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" }}>
              <Text className="text-[15px] font-bold text-primary">{index + 1}</Text>
            </View>
            <SymbolView {...symbolProps(step.icon)} size={24} tintColor={colors.foreground} />
            <Text className="flex-1 text-[17px] text-foreground">{step.label}</Text>
          </View>
        ))}
        <View style={{ flexDirection: "row", gap: space.item, paddingTop: space.stack }}>
          <SymbolView {...symbolProps("info.circle")} size={20} tintColor={colors.mutedForeground} />
          <Text className="flex-1 text-[13px] text-muted-foreground">
            Les comptes Services auto sont distincts des comptes vendeurs. Le formulaire s’ouvre sur sayara.tn, avec votre compte Sayara.
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Commencer : ${chosen.title}`}
        onPress={() => void Linking.openURL(`${SITE_URL}${chosen.path}`)}
        className="rounded-control bg-primary active:bg-primary/90"
        style={{ minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.stack, paddingHorizontal: space.inset }}
      >
        <Text className="text-[17px] font-semibold text-primary-foreground">Commencer</Text>
        <SymbolView {...symbolProps("chevron.right")} size={20} tintColor={colors.primaryForeground} />
      </Pressable>
    </ScrollView>
  );
}
