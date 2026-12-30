import { router, Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Display } from "@/components/display";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/integrations/supabase/client";
import { ApiError, deleteMyAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useTabSpace } from "@/lib/tab-space";
import { space } from "@/lib/theme";

type Step = "ask" | "deleting" | "deleted";

/** Permanent removal of the signed-in member's own account, asked for by the App Store for any app with accounts. */
export default function DeleteAccountScreen() {
  const tabSpace = useTabSpace();
  const [step, setStep] = useState<Step>("ask");
  const [failed, setFailed] = useState("");

  function remove() {
    if (step !== "ask") return;
    setStep("deleting");
    setFailed("");
    deleteMyAccount()
      .then(async () => {
        // The account no longer exists on the site, so only the phone's copy of the session is left to clear.
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
        setStep("deleted");
      })
      .catch((error: unknown) => {
        const status = error instanceof ApiError ? error.status : 0;
        setFailed(
          status === 403
            ? "Un compte administrateur ne peut pas être supprimé depuis l’application."
            : status === 401
              ? "Votre session a expiré. Reconnectez-vous, puis réessayez."
              : "Votre compte n’a pas pu être supprimé. Vérifiez votre connexion internet et réessayez.",
        );
        setStep("ask");
      });
  }

  const content = { ...readable, padding: space.inset, paddingBottom: tabSpace + space.group, gap: space.item };

  if (step === "deleted") {
    return (
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={content}>
        <Stack.Screen options={{ title: "Compte supprimé", headerBackVisible: false }} />
        <Display size={28} accessibilityRole="header">
          Votre compte est supprimé
        </Display>
        <Text className="text-[17px] text-muted-foreground" style={{ lineHeight: 24 }}>
          Votre compte Sayara, vos annonces, vos photos, vos favoris et vos messages ont été effacés. Vous pouvez continuer à consulter les
          annonces sans compte.
        </Text>
        <View style={{ paddingTop: space.stack }}>
          <Button onPress={() => router.replace("/")}>Retour à l’accueil</Button>
        </View>
      </ScrollView>
    );
  }

  const busy = step === "deleting";
  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={content}>
      <Stack.Screen options={{ title: "Supprimer mon compte" }} />
      <Display size={28} accessibilityRole="header">
        Supprimer mon compte
      </Display>
      <Text className="text-[17px] text-foreground" style={{ lineHeight: 24 }}>
        Cette action est définitive. Votre compte sera supprimé de l’application et de sayara.tn, avec vos annonces, vos photos, vos favoris
        et vos messages. Rien ne pourra être récupéré.
      </Text>
      {failed ? (
        <Text className="text-[15px] text-destructive" accessibilityLiveRegion="polite">
          {failed}
        </Text>
      ) : null}
      <View style={{ paddingTop: space.stack, gap: space.stack }}>
        <Button disabled={busy} onPress={remove}>
          {busy ? "Suppression…" : "Supprimer définitivement mon compte"}
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => router.back()}>
          Annuler
        </Button>
      </View>
    </ScrollView>
  );
}
