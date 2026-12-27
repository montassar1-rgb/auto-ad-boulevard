import { SymbolView } from "expo-symbols";
import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { DetailScreen, Facts, Gallery } from "@/components/detail";
import { Display, Price } from "@/components/display";
import { getNewCarVersion } from "@/lib/api.gen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useDetail } from "@/lib/use-detail";

export default function NewCarVersionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const { state, retry } = useDetail(id, (value) => getNewCarVersion({ id: value }));
  const sheet = state.status === "ready" ? state.data : null;
  const empty = sheet ? sheet.sections.length === 0 && sheet.equipment.length === 0 : false;

  return (
    <DetailScreen
      status={state.status}
      failed="La fiche technique n’a pas pu être chargée."
      missing="Cette version n’est plus au catalogue."
      onRetry={retry}
      gallery={sheet ? <Gallery images={sheet.images} label={`${sheet.brand} ${sheet.model} ${sheet.name}`} contain /> : null}
    >
      {sheet ? (
        <>
          <View style={{ gap: 8 }}>
            <Text className="text-[13px] font-semibold uppercase text-primary">Fiche technique</Text>
            <Text className="text-[15px] text-muted-foreground">
              {sheet.brand} {sheet.model}
            </Text>
            <Display size={28} accessibilityRole="header">
              {sheet.name}
            </Display>
            <Price amount={sheet.price} size={28} />
            {sheet.dealerName ? <Text className="text-[15px] text-muted-foreground">Concessionnaire : {sheet.dealerName}</Text> : null}
          </View>
          {empty ? (
            <Text className="text-[17px] leading-[24px] text-muted-foreground">
              La fiche technique de cette version n’est pas encore renseignée.
            </Text>
          ) : null}
          {sheet.sections.map((section) => (
            <View key={section.title} style={{ gap: 12 }}>
              <Display size={22} accessibilityRole="header">
                {section.title}
              </Display>
              <Facts rows={section.rows.map((row) => [row.label, row.value])} />
            </View>
          ))}
          {sheet.equipment.map((group) => (
            <View key={group.label} style={{ gap: 12 }}>
              <Display size={22} accessibilityRole="header">
                {group.label}
              </Display>
              <View className="rounded-card bg-card" style={{ padding: space.inset, gap: space.stack }}>
                {group.items.map((item, i) => (
                  <View key={`${i}-${item}`} style={{ flexDirection: "row", alignItems: "flex-start", gap: space.stack }}>
                    <SymbolView {...symbolProps("checkmark")} size={16} tintColor={colors.primary} style={{ marginTop: 3 }} />
                    <Text className="flex-1 text-[15px] leading-[22px] text-foreground">{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </>
      ) : null}
    </DetailScreen>
  );
}
