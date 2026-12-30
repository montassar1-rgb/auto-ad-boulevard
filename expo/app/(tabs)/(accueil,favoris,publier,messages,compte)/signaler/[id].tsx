import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { Display } from "@/components/display";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, reportListing } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { REPORT_REASONS } from "@/lib/reports";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useTabSpace } from "@/lib/tab-space";
import { hairline, space, useThemeColors } from "@/lib/theme";

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, loading } = useSession();
  const colors = useThemeColors();
  const tabSpace = useTabSpace();
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");

  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) {
    return <SignInPrompt title="Signaler cette annonce" reason="Connectez-vous pour signaler une annonce à l’administrateur de Sayara." />;
  }

  function send() {
    if (sending) return;
    setSending(true);
    setNote("");
    reportListing({ listingId: id, reason, details: details.trim() })
      .then(() => setDone(true))
      .catch((error: unknown) => {
        const status = error instanceof ApiError ? error.status : 0;
        setNote(
          status === 409
            ? "Vous avez déjà signalé cette annonce."
            : status === 403
              ? "Cette annonce ne peut pas être signalée : elle est à vous ou n’est plus en ligne."
              : "Le signalement n’a pas pu être envoyé. Réessayez plus tard.",
        );
      })
      .finally(() => setSending(false));
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.inset, paddingBottom: tabSpace + space.group, gap: space.inset }}
      >
        <View style={{ gap: space.stack }}>
          <Display size={28} accessibilityRole="header">
            Signaler cette annonce
          </Display>
          <Text className="text-[17px] text-muted-foreground">
            {done
              ? "Merci, votre signalement a été transmis à l’administrateur."
              : "Votre signalement est transmis à l’administrateur du site. Le vendeur n’en est pas informé."}
          </Text>
        </View>
        {done ? (
          <Button onPress={() => router.back()}>Retour à l’annonce</Button>
        ) : (
          <>
            <View className="rounded-card bg-card" style={{ paddingHorizontal: space.inset }} accessibilityRole="radiogroup" accessibilityLabel="Motif du signalement">
              {REPORT_REASONS.map((item, i) => {
                const on = item.value === reason;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={item.label}
                    onPress={() => setReason(item.value)}
                    className="active:opacity-60"
                    style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: space.item, borderTopWidth: i === 0 ? 0 : hairline, borderTopColor: colors.border }}
                  >
                    <Text className="flex-1 text-[17px] text-foreground">{item.label}</Text>
                    {on ? <SymbolView {...symbolProps("checkmark")} size={22} tintColor={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ gap: space.stack }}>
              <Text className="text-[15px] text-muted-foreground">Précisions (facultatif)</Text>
              <Input
                accessibilityLabel="Précisions"
                value={details}
                onChangeText={setDetails}
                maxLength={1000}
                multiline
                textAlignVertical="top"
                style={{ minHeight: 110 }}
              />
            </View>
            {note ? (
              <Text className="text-[15px] text-foreground" accessibilityLiveRegion="polite">
                {note}
              </Text>
            ) : null}
            <Button disabled={sending} onPress={send}>
              {sending ? "Envoi…" : "Envoyer le signalement"}
            </Button>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
