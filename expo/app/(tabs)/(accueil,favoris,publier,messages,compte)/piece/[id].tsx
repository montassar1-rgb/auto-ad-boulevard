import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { DetailScreen, Facts, Gallery } from "@/components/detail";
import { Display, Price } from "@/components/display";
import { FavoriteHeart } from "@/components/favorite-heart";
import { getPart } from "@/lib/api.gen";
import { useFavorites } from "@/lib/favorites";
import { useDetail } from "@/lib/use-detail";

export default function PartScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useDetail(id, (value) => getPart({ id: value }));
  const item = state.status === "ready" ? state.data : null;
  const hearts = useFavorites("part");

  return (
    <DetailScreen
      status={state.status}
      failed="La pièce n’a pas pu être chargée."
      missing="Cette pièce n’est plus en ligne."
      onRetry={retry}
      phone={item?.phone ?? ""}
      note={hearts.note}
      gallery={item ? <Gallery images={item.images} label={item.title} /> : null}
    >
      {item ? (
        <>
          <View style={{ gap: 4 }}>
            <Text className="text-[13px] font-semibold text-primary">{[item.familyLabel, item.categoryLabel].filter(Boolean).join(" · ")}</Text>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <Display size={28} accessibilityRole="header" style={{ flex: 1 }}>
                {item.title}
              </Display>
              <FavoriteHeart on={hearts.saved.has(item.id)} onToggle={() => hearts.toggle(item.id)} />
            </View>
          </View>
          {item.price === null ? <Text className="text-[17px] font-semibold text-price">Prix sur demande</Text> : <Price amount={item.price} size={28} />}
          <Facts
            rows={[
              ["État", item.conditionLabel],
              ["Référence", item.reference],
              ["Véhicule", item.vehicle],
              ["Motorisation", item.engine],
              ["VIN", item.vin],
              ["Vendeur", item.sellerName],
              ["Type", item.professional ? "Professionnel" : "Particulier"],
              ["Ville", [item.city, item.delegation].filter(Boolean).join(", ")],
            ]}
          />
          {item.description ? <Text className="text-[17px] leading-[24px] text-foreground">{item.description}</Text> : null}
        </>
      ) : null}
    </DetailScreen>
  );
}
