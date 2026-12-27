import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { DetailScreen, Facts, Gallery } from "@/components/detail";
import { Display } from "@/components/display";
import { Photo } from "@/components/photo";
import { getService } from "@/lib/api.gen";
import { useDetail } from "@/lib/use-detail";

export default function ServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useDetail(id, (value) => getService({ id: value }));
  const item = state.status === "ready" ? state.data : null;

  return (
    <DetailScreen
      status={state.status}
      failed="Le service n’a pas pu être chargé."
      missing="Ce service n’est plus en ligne."
      onRetry={retry}
      phone={item?.phone ?? ""}
      gallery={item ? <Gallery images={item.images} label={item.title} /> : null}
    >
      {item ? (
        <>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            {item.logo ? <Photo uri={item.logo} contain style={{ width: 64, height: 64, borderRadius: 32 }} /> : null}
            <View style={{ flex: 1, gap: 4 }}>
              <Text className="text-[13px] font-semibold text-primary">{item.categoryLabel}</Text>
              <Display size={28} accessibilityRole="header">
                {item.title}
              </Display>
            </View>
          </View>
          <Facts
            rows={[
              ["Prestataire", item.providerName],
              ["Type", item.professional ? "Professionnel" : "Particulier"],
              ["Ville", [item.city, item.delegation].filter(Boolean).join(", ")],
              ["Adresse", item.address],
            ]}
          />
          {item.hours.length > 0 ? (
            <View style={{ gap: 12 }}>
              <Display size={22} accessibilityRole="header">
                Horaires d’ouverture
              </Display>
              <Facts rows={item.hours.map((h) => [h.label, h.time])} />
            </View>
          ) : null}
          {item.description ? <Text className="text-[17px] leading-[24px] text-foreground">{item.description}</Text> : null}
        </>
      ) : null}
    </DetailScreen>
  );
}
