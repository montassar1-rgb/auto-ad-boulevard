import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Facts } from "@/components/detail";
import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SignInForm } from "@/components/sign-in-form";
import { Button } from "@/components/ui/Button";
import { getMe, type GetMeOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { signOut, useSession } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

const ACCOUNT_TYPES: Record<string, string> = {
  particulier: "Particulier",
  garage: "Professionnel",
  export: "Export",
  service_particulier: "Services auto · Particulier",
  service_pro: "Services auto · Professionnel",
};

type Profile = { status: "loading" | "error" } | { status: "ready"; me: GetMeOutput };

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { session, loading } = useSession();
  const [profile, setProfile] = useState<Profile>({ status: "loading" });
  const userId = session?.user.id;

  const load = useCallback(() => {
    if (!userId) return;
    getMe()
      .then((me) => setProfile({ status: "ready", me }))
      .catch(() => setProfile({ status: "error" }));
  }, [userId]);

  // The profile is edited on the site, so it is read again each time the tab comes back.
  useFocusEffect(load);

  if (!loading && !session) {
    return <SignInForm embedded />;
  }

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
        Compte
      </Display>
      {profile.status === "ready" ? (
        <>
          <Facts
            rows={[
              ["Nom", profile.me.displayName],
              ["E-mail", session?.user.email],
              ["Type de compte", ACCOUNT_TYPES[profile.me.accountType] ?? profile.me.accountType],
              ["Ville", profile.me.city],
            ]}
          />
          {profile.me.profileComplete ? null : (
            <Text className="text-[15px] text-muted-foreground">
              Complétez votre profil sur sayara.tn pour pouvoir écrire aux vendeurs.
            </Text>
          )}
        </>
      ) : profile.status === "error" ? (
        <View className="items-start gap-item">
          <Text className="text-[17px] text-foreground">Votre compte n’a pas pu être chargé.</Text>
          <Button variant="tinted" onPress={load}>
            Réessayer
          </Button>
        </View>
      ) : (
        <View className="rounded-card bg-muted" style={{ height: 176 }} accessibilityLabel="Chargement" />
      )}
      <View style={{ paddingTop: space.group, gap: space.stack }}>
        <Button
          variant="tinted"
          onPress={() => {
            setProfile({ status: "loading" });
            void signOut();
          }}
        >
          Se déconnecter
        </Button>
        <Button variant="ghost" onPress={() => router.push("/confidentialite")}>
          Politique de confidentialité
        </Button>
        <Button variant="ghost" onPress={() => router.push("/supprimer-compte")}>
          Supprimer mon compte
        </Button>
      </View>
    </ScrollView>
  );
}
