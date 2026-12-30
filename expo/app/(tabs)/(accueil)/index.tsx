import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type Listing, type NewCar, type Service, ServiceCard } from "@/components/cards";
import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/Button";
import { listListings, listNewCars, listServices, type ListServicesOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Category = ListServicesOutput["categories"][number];
type Home = { status: "loading" } | { status: "error" } | { status: "ready"; car: NewCar | null; used: Listing | null; categories: Category[]; services: Service[] };

const SECTIONS: { section: string | null; label: string; icon: SFSymbol }[] = [
  { section: "occasion", label: "Occasions", icon: "car.fill" },
  { section: "neuf", label: "Neuf", icon: "sparkles" },
  { section: "electrique", label: "Électrique", icon: "leaf.fill" },
  // Services have a list of their own, outside the car search.
  { section: null, label: "Services auto", icon: "wrench.fill" },
];

const LINKS: { path: "/bornes" | "/showrooms" | "/pieces"; label: string; icon: SFSymbol }[] = [
  { path: "/bornes", label: "Listes des Bornes", icon: "bolt.fill" },
  { path: "/showrooms", label: "Showrooms", icon: "storefront" },
  { path: "/pieces", label: "Pièces détachées", icon: "gearshape.fill" },
];

const logoLight = require("../../../assets/logo-light.png");
const logoDark = require("../../../assets/logo-dark.png");

function openSearch(section?: string) {
  router.push({ pathname: "/recherche", params: section ? { section } : {} });
}

function SectionTitle({ title, onAll }: { title: string; onAll: () => void }) {
  const colors = useThemeColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.item }}>
      <Display size={22} accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Display>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Voir tout : ${title}`}
        onPress={onAll}
        className="active:opacity-60"
        style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 2 }}
      >
        <Text className="text-[15px] text-muted-foreground">Voir tout</Text>
        <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
      </Pressable>
    </View>
  );
}

/** A photo card that opens one rubric of the search. */
function Showcase({ label, title, image, onPress }: { label: string; title: string; image: string | null; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="overflow-hidden rounded-card bg-card active:opacity-80"
      style={{ borderWidth: hairline, borderColor: colors.border }}
    >
      <Photo uri={image} style={{ width: "100%", aspectRatio: 2 }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.item, padding: space.inset }}>
        <Text className="flex-1 text-[17px] font-semibold text-foreground">{title}</Text>
        <View className="bg-primary" style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" }}>
          <SymbolView {...symbolProps("chevron.right")} size={24} tintColor={colors.primaryForeground} />
        </View>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const colors = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const [home, setHome] = useState<Home>({ status: "loading" });
  const edge = { borderWidth: hairline, borderColor: colors.border } as const;

  const load = useCallback(() => {
    setHome({ status: "loading" });
    Promise.all([listNewCars(), listServices(), listListings({ section: "occasion" })])
      .then(([cars, services, used]) =>
        setHome({
          status: "ready",
          car: cars.cars.find((car) => car.image) ?? null,
          used: used.listings.find((listing) => listing.image) ?? null,
          categories: services.categories.slice(0, 4),
          services: services.services.slice(0, 2),
        }),
      )
      .catch(() => setHome({ status: "error" }));
  }, []);

  useEffect(load, [load]);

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
      <Image
        source={dark ? logoDark : logoLight}
        style={{ width: 188, height: 34, alignSelf: "center" }}
        contentFit="contain"
        accessibilityLabel="Sayara"
      />
      <Display size={28} accessibilityRole="header" style={{ paddingTop: space.stack }}>
        Votre prochaine voiture est ici
      </Display>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Rechercher une voiture"
        onPress={() => openSearch()}
        className="rounded-control bg-card active:bg-secondary"
        style={[edge, { minHeight: 52, flexDirection: "row", alignItems: "center", gap: space.item, paddingHorizontal: space.inset }]}
      >
        <SymbolView {...symbolProps("magnifyingglass")} size={22} tintColor={colors.mutedForeground} />
        <Text className="flex-1 text-[17px] text-muted-foreground">Rechercher une voiture</Text>
      </Pressable>

      <View style={{ flexDirection: "row", gap: space.stack }}>
        {SECTIONS.map((s) => (
          <Pressable
            key={s.label}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            onPress={() => (s.section ? openSearch(s.section) : router.push("/services"))}
            className="rounded-control bg-card active:bg-secondary"
            style={[edge, { flex: 1, minHeight: 76, alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: space.item, paddingHorizontal: 4 }]}
          >
            <SymbolView {...symbolProps(s.icon)} size={26} tintColor={colors.primary} />
            <Text className="text-center text-[13px] font-medium text-foreground">{s.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
        {LINKS.map((link) => (
          <Pressable
            key={link.path}
            accessibilityRole="button"
            accessibilityLabel={link.label}
            onPress={() => router.push(link.path)}
            className="rounded-control bg-card active:bg-secondary"
            style={[edge, { flexBasis: "47%", flexGrow: 1, minHeight: 64, flexDirection: "row", alignItems: "center", gap: space.stack, padding: space.item }]}
          >
            <SymbolView {...symbolProps(link.icon)} size={24} tintColor={colors.primary} />
            <Text className="flex-1 text-[15px] font-semibold text-foreground">{link.label}</Text>
            <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
          </Pressable>
        ))}
      </View>

      <View style={{ paddingTop: space.stack }}>
        <SectionTitle title="Voitures neuves" onAll={() => openSearch("neuf")} />
      </View>
      <Showcase
        label="Découvrir le catalogue des voitures neuves"
        title="Découvrir le catalogue"
        image={home.status === "ready" && home.car ? home.car.image : null}
        onPress={() => openSearch("neuf")}
      />

      <View style={{ paddingTop: space.stack }}>
        <SectionTitle title="Voitures d’occasion" onAll={() => openSearch("occasion")} />
      </View>
      <Showcase
        label="Découvrir les annonces de voitures d’occasion"
        title="Découvrir les annonces"
        image={home.status === "ready" && home.used ? home.used.image : null}
        onPress={() => openSearch("occasion")}
      />

      <View style={{ paddingTop: space.stack }}>
        <SectionTitle title="Services auto" onAll={() => router.push("/services")} />
      </View>
      {home.status === "loading" ? (
        <View style={{ flexDirection: "row", gap: space.stack }} accessibilityLabel="Chargement">
          <View className="rounded-control bg-muted" style={{ flex: 1, height: 64 }} />
          <View className="rounded-control bg-muted" style={{ flex: 1, height: 64 }} />
        </View>
      ) : home.status === "error" ? (
        <View className="items-start gap-item">
          <Text className="text-[17px] text-foreground">
            {isBackendAvailable() ? "Les services n’ont pas pu être chargés." : "Les données Sayara ne sont pas disponibles dans cet aperçu."}
          </Text>
          <Button variant="tinted" onPress={load}>
            Réessayer
          </Button>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.stack }}>
            {home.categories.map((category) => (
              <Pressable
                key={category.value}
                accessibilityRole="button"
                accessibilityLabel={category.label}
                onPress={() => router.push({ pathname: "/services", params: { category: category.value } })}
                className="rounded-control bg-card active:bg-secondary"
                style={[edge, { flexBasis: "47%", flexGrow: 1, minHeight: 64, flexDirection: "row", alignItems: "center", gap: space.stack, padding: space.item }]}
              >
                <SymbolView {...symbolProps("wrench.fill")} size={24} tintColor={colors.primary} />
                <Text className="flex-1 text-[15px] font-semibold text-foreground">{category.label}</Text>
                <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
              </Pressable>
            ))}
          </View>
          {home.services.map((service) => (
            <ServiceCard key={service.id} item={service} />
          ))}
        </>
      )}
    </ScrollView>
  );
}
