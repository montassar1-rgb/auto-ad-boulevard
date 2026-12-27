import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { DetailScreen, Facts, Gallery } from "@/components/detail";
import { Display, Price } from "@/components/display";
import { getListing } from "@/lib/api.gen";
import { formatKm, fuelLabel } from "@/lib/format";
import { useDetail } from "@/lib/use-detail";

const SELLERS: Record<string, string> = { particulier: "Particulier", garage: "Professionnel", export: "Export" };

function cap(text: string | null): string | null {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useDetail(id, (value) => getListing({ id: value }));
  const item = state.status === "ready" ? state.data : null;

  return (
    <DetailScreen
      status={state.status}
      failed="L’annonce n’a pas pu être chargée."
      missing="Cette annonce n’est plus en ligne."
      onRetry={retry}
      phone={item?.phone ?? ""}
      gallery={item ? <Gallery images={item.images} label={item.title} /> : null}
    >
      {item ? (
        <>
          <View style={{ gap: 8 }}>
            <Display size={28} accessibilityRole="header">
              {item.title}
            </Display>
            <Price amount={item.price} currency={item.currency} size={28} />
            <Text className="text-[15px] text-muted-foreground">
              {[item.city, item.delegation].filter(Boolean).join(", ")}
            </Text>
          </View>
          <Facts
            rows={[
              ["Marque", item.brand],
              ["Modèle", item.model],
              ["Année", String(item.year)],
              ["Kilométrage", formatKm(item.mileage)],
              ["Carburant", fuelLabel(item.fuel)],
              ["Boîte", cap(item.gearbox)],
              ["Carrosserie", cap(item.bodyType)],
              ["Couleur", cap(item.color)],
              ["Puissance fiscale", item.fiscalHp ? `${item.fiscalHp} CV` : null],
              ["Pays d’origine", item.originCountry],
            ]}
          />
          <Facts
            rows={[
              ["Vendeur", item.sellerName],
              ["Type", SELLERS[item.sellerType] ?? cap(item.sellerType)],
              ["Téléphone", item.phone ? null : "Non affiché par le vendeur"],
            ]}
          />
        </>
      ) : null}
    </DetailScreen>
  );
}
