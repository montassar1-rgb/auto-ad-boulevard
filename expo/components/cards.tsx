import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { Price } from "@/components/display";
import { FavoriteHeart, type Heart, HEART_OVER_PHOTO } from "@/components/favorite-heart";
import { Photo } from "@/components/photo";
import type { ListListingsOutput, ListNewCarsOutput, ListPartsOutput, ListServicesOutput } from "@/lib/api.gen";
import { formatKm, fuelLabel } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";

export type Listing = ListListingsOutput["listings"][number];
export type NewCar = ListNewCarsOutput["cars"][number];
export type Service = ListServicesOutput["services"][number];
export type Part = ListPartsOutput["parts"][number];

const CARD = "overflow-hidden rounded-card bg-card active:opacity-80";

function useCardEdge() {
  const colors = useThemeColors();
  return { borderWidth: hairline, borderColor: colors.border } as const;
}

/** The placeholder of a photo card while the first page loads. */
export function CardSkeleton() {
  return <View className="rounded-card bg-muted" style={{ aspectRatio: 1.25 }} />;
}

/** A used or export car: the photo full width, then the name with the price beside it. */
export function ListingCard({ item, heart }: { item: Listing; heart?: Heart }) {
  const edge = useCardEdge();
  const flag = item.urgent ? "Urgent" : item.featured ? "À la une" : null;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${item.year}, ${item.city}`}
        className={CARD}
        style={edge}
        onPress={() => router.push({ pathname: "/annonce/[id]", params: { id: item.id } })}
      >
        <View>
          <Photo uri={item.image} style={{ width: "100%", aspectRatio: 16 / 10 }} />
          {flag ? (
            <View className="bg-primary" style={{ position: "absolute", top: space.item, left: space.item, borderRadius: 14, paddingHorizontal: space.item, paddingVertical: 4 }}>
              <Text className="text-[13px] font-semibold text-primary-foreground">{flag}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.item, padding: space.inset }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
              {item.title}
            </Text>
            <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
              {[item.city, String(item.year), formatKm(item.mileage)].filter(Boolean).join(" · ")}
            </Text>
          </View>
          <Price amount={item.price} currency={item.currency} />
        </View>
      </Pressable>
      {heart ? <FavoriteHeart {...heart} title={item.title} style={HEART_OVER_PHOTO} /> : null}
    </View>
  );
}

/** A new model from the catalogue, in the same construction as a used car. */
export function NewCarCard({ item }: { item: NewCar }) {
  const edge = useCardEdge();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.brand} ${item.model}`}
      className={CARD}
      style={edge}
      onPress={() => router.push({ pathname: "/voiture/[id]", params: { id: item.id } })}
    >
      <Photo uri={item.image} style={{ width: "100%", aspectRatio: 16 / 10 }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.item, padding: space.inset }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
            {item.brand} {item.model}
          </Text>
          <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
            {["Neuf", fuelLabel(item.fuel)].filter(Boolean).join(" · ")}
          </Text>
        </View>
        <Price amount={item.priceFrom} prefix="dès" />
      </View>
    </Pressable>
  );
}

const LOGO = 76;

/** A service ad: the photo, the provider's logo in a circle over its lower edge, then who and where. */
export function ServiceCard({ item }: { item: Service }) {
  const colors = useThemeColors();
  const edge = useCardEdge();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${item.providerName}, ${item.city}`}
      className={CARD}
      style={edge}
      onPress={() => router.push({ pathname: "/service/[id]", params: { id: item.id } })}
    >
      <View style={{ alignItems: "center" }}>
        <Photo uri={item.image} style={{ width: "100%", aspectRatio: 16 / 9 }} />
        {item.logo ? (
          <Photo
            uri={item.logo}
            contain
            style={{ position: "absolute", bottom: -LOGO / 2, width: LOGO, height: LOGO, borderRadius: LOGO / 2, borderWidth: 3, borderColor: colors.card, backgroundColor: colors.card }}
          />
        ) : null}
      </View>
      <View style={{ gap: 4, padding: space.inset, paddingTop: item.logo ? LOGO / 2 + space.stack : space.inset }}>
        <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
          {item.title}
        </Text>
        <Text className="text-[15px] text-foreground" numberOfLines={1}>
          {item.categoryLabel}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.stack }}>
          <SymbolView {...symbolProps("mappin")} size={16} tintColor={colors.mutedForeground} />
          <Text className="flex-1 text-[13px] text-muted-foreground" numberOfLines={1}>
            {[item.city, item.delegation].filter(Boolean).join(", ")}
          </Text>
          {item.professional ? (
            <View className="bg-price/10" style={{ borderRadius: 14, paddingHorizontal: space.item, paddingVertical: 4 }}>
              <Text className="text-[13px] font-semibold text-price">Professionnel</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** A spare-part ad: the photo with its condition, then the part, the vehicle it fits and the price. */
export function PartCard({ item, heart }: { item: Part; heart?: Heart }) {
  const edge = useCardEdge();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[item.title, item.conditionLabel, item.vehicle, item.city].filter(Boolean).join(", ")}
        className={CARD}
        style={edge}
        onPress={() => router.push({ pathname: "/piece/[id]", params: { id: item.id } })}
      >
        <View>
          <Photo uri={item.image} style={{ width: "100%", aspectRatio: 16 / 10 }} />
          <View className="bg-card" style={{ position: "absolute", top: space.item, left: space.item, borderRadius: 14, paddingHorizontal: space.item, paddingVertical: 4 }}>
            <Text className="text-[13px] font-semibold text-foreground">{item.conditionLabel}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.item, padding: space.inset }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text className="text-[17px] font-semibold text-foreground" numberOfLines={2}>
              {item.title}
            </Text>
            <Text className="text-[15px] text-foreground" numberOfLines={1}>
              {[item.categoryLabel, item.vehicle].filter(Boolean).join(" · ")}
            </Text>
            <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
              {[item.city, item.delegation].filter(Boolean).join(", ")}
            </Text>
          </View>
          {item.price === null ? <Text className="text-[13px] font-semibold text-price">Prix sur demande</Text> : <Price amount={item.price} />}
        </View>
      </Pressable>
      {heart ? <FavoriteHeart {...heart} title={item.title} style={HEART_OVER_PHOTO} /> : null}
    </View>
  );
}
