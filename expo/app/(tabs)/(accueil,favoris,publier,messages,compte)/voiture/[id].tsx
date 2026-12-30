import { SymbolView } from "expo-symbols";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { DetailScreen, Facts, Gallery } from "@/components/detail";
import { Display, Price } from "@/components/display";
import { getNewCar } from "@/lib/api.gen";
import { fuelLabel, group } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useDetail } from "@/lib/use-detail";

function cap(text: string | null): string | null {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

export default function NewCarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const { state, retry } = useDetail(id, (value) => getNewCar({ id: value }));
  const car = state.status === "ready" ? state.data : null;

  return (
    <DetailScreen
      status={state.status}
      failed="La voiture n’a pas pu être chargée."
      missing="Ce modèle n’est plus au catalogue."
      onRetry={retry}
      gallery={car ? <Gallery images={car.images} label={`${car.brand} ${car.model}`} contain /> : null}
    >
      {car ? (
        <>
          <View style={{ gap: 8 }}>
            <Text className="text-[15px] text-muted-foreground">{car.brand}</Text>
            <Display size={28} accessibilityRole="header">
              {car.model}
            </Display>
            <Price amount={car.priceFrom} size={28} prefix="À partir de" />
          </View>
          <Facts
            rows={[
              ["Carburant", fuelLabel(car.fuel)],
              ["Carrosserie", cap(car.bodyType)],
              ["Moteur", car.engine],
              ["Boîte", cap(car.gearbox)],
              ["Puissance", car.powerHp ? `${car.powerHp} ch` : null],
              ["Concessionnaire", car.dealerName],
            ]}
          />
          {car.versions.length > 0 ? (
            <View style={{ gap: 12 }}>
              <Display size={22} accessibilityRole="header">
                Versions et prix
              </Display>
              <Text className="text-[15px] text-muted-foreground">Touchez une version pour ouvrir sa fiche technique.</Text>
              <View className="rounded-card bg-card" style={{ paddingHorizontal: space.inset }}>
                {car.versions.map((v, i) => (
                  <Pressable
                    key={v.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Fiche technique ${v.name}, ${group(v.price)} DT`}
                    className="active:opacity-60"
                    onPress={() => router.push({ pathname: "/version/[id]", params: { id: v.id } })}
                    style={{ flexDirection: "row", gap: space.item, minHeight: 52, alignItems: "center", paddingVertical: 10, borderTopWidth: i === 0 ? 0 : hairline, borderTopColor: colors.border }}
                  >
                    <Text className="text-[15px] font-semibold text-foreground" style={{ flex: 1 }}>
                      {v.name}
                    </Text>
                    <Text className="text-[15px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"], color: colors.price }}>
                      {group(v.price)} DT
                    </Text>
                    <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {car.description ? <Text className="text-[17px] leading-[24px] text-foreground">{car.description}</Text> : null}
        </>
      ) : null}
    </DetailScreen>
  );
}
