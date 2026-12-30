import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Listing, NewCar } from "@/components/cards";
import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { NewCarSlider, UsedSlider } from "@/components/used-slider";
import { listListings, listNewCars } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Home = { status: "loading" } | { status: "error" } | { status: "ready"; cars: NewCar[]; used: Listing[] };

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

export default function HomeScreen() {
  const colors = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const [home, setHome] = useState<Home>({ status: "loading" });
  const edge = { borderWidth: hairline, borderColor: colors.border } as const;

  const load = useCallback(() => {
    setHome({ status: "loading" });
    Promise.all([listNewCars(), listListings({ section: "occasion" })])
      .then(([cars, used]) =>
        setHome({
          status: "ready",
          cars: cars.cars.filter((car) => car.image).slice(0, 12),
          used: used.listings.slice(0, 12),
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
      <NewCarSlider items={home.status === "ready" ? home.cars : []} loading={home.status === "loading"} />

      <View style={{ paddingTop: space.stack }}>
        <SectionTitle title="Voitures d’occasion" onAll={() => openSearch("occasion")} />
      </View>
      <UsedSlider items={home.status === "ready" ? home.used : []} loading={home.status === "loading"} />
    </ScrollView>
  );
}
