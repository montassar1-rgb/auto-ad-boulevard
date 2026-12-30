import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { DetailScreen, Facts, Gallery } from "@/components/detail";
import { Display, Price } from "@/components/display";
import { getFavorite, getListing, setFavorite, startConversation } from "@/lib/api.gen";
import { formatKm, fuelLabel } from "@/lib/format";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useDetail } from "@/lib/use-detail";

const SELLERS: Record<string, string> = { particulier: "Particulier", garage: "Professionnel", export: "Export" };

function cap(text: string | null): string | null {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useDetail(id, (value) => getListing({ id: value }));
  const item = state.status === "ready" ? state.data : null;
  const { session } = useSession();
  const [opening, setOpening] = useState(false);
  const [note, setNote] = useState("");
  // A seller cannot write to themselves; everyone else can, after signing in.
  const canWrite = item !== null && session?.user.id !== item.sellerId;

  const colors = useThemeColors();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const userId = session?.user.id;
  const listingId = item?.id;

  // Favourites belong to the account: the heart is filled only once the member's own list says so.
  useEffect(() => {
    setSaved(false);
    if (!userId || !listingId) return;
    let current = true;
    getFavorite({ id: listingId })
      .then((answer) => {
        if (current) setSaved(answer.favorite);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [userId, listingId]);

  function toggleSaved() {
    if (!item || saving) return;
    if (!session) {
      router.push("/connexion");
      return;
    }
    const next = !saved;
    setSaved(next);
    setSaving(true);
    setNote("");
    setFavorite({ id: item.id, favorite: next })
      .catch(() => {
        setSaved(!next);
        setNote("Vos favoris n’ont pas pu être mis à jour.");
      })
      .finally(() => setSaving(false));
  }

  function write() {
    if (!item) return;
    if (!session) {
      router.push("/connexion");
      return;
    }
    setOpening(true);
    setNote("");
    startConversation({ listingId: item.id })
      .then(({ id: conversation }) => router.push({ pathname: "/conversation/[id]", params: { id: conversation } }))
      .catch(() => setNote("Impossible de contacter ce vendeur. Vérifiez que votre profil Sayara est complété."))
      .finally(() => setOpening(false));
  }

  return (
    <DetailScreen
      status={state.status}
      failed="L’annonce n’a pas pu être chargée."
      missing="Cette annonce n’est plus en ligne."
      onRetry={retry}
      phone={item?.phone ?? ""}
      action={canWrite ? { label: opening ? "Ouverture…" : "Message", onPress: write, disabled: opening } : undefined}
      note={note}
      gallery={item ? <Gallery images={item.images} label={item.title} /> : null}
    >
      {item ? (
        <>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <Display size={28} accessibilityRole="header" style={{ flex: 1 }}>
                {item.title}
              </Display>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
                accessibilityState={{ selected: saved }}
                onPress={toggleSaved}
                className="rounded-control bg-card active:bg-secondary"
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <SymbolView {...symbolProps(saved ? "heart.fill" : "heart")} size={26} tintColor={saved ? colors.primary : colors.mutedForeground} />
              </Pressable>
            </View>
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
          {item.description ? (
            <View style={{ gap: 8 }}>
              <Display size={20} accessibilityRole="header">
                Description
              </Display>
              <Text className="text-[17px] leading-[24px] text-foreground">{item.description}</Text>
            </View>
          ) : null}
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
