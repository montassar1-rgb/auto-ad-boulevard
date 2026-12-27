import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Display } from "@/components/display";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { readable } from "@/lib/layout";
import { signIn } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

function reason(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (code === "email_not_confirmed") return "Confirmez d’abord votre adresse e-mail grâce au lien reçu.";
  if (code === "invalid_credentials") return "E-mail ou mot de passe incorrect.";
  return "La connexion a échoué. Vérifiez votre connexion internet et réessayez.";
}

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  function submit() {
    if (busy) return;
    if (!email.trim() || !password) {
      setFailed("Saisissez votre e-mail et votre mot de passe.");
      return;
    }
    setBusy(true);
    setFailed("");
    signIn(email.trim(), password)
      .then(() => (router.canGoBack() ? router.back() : router.replace("/compte")))
      .catch((error: unknown) => setFailed(reason(error)))
      .finally(() => setBusy(false));
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.inset, paddingBottom: insets.bottom + space.group, gap: space.item }}
      >
        <Display size={28} accessibilityRole="header">
          Votre compte Sayara
        </Display>
        <Text className="text-[17px] text-muted-foreground">
          Utilisez l’e-mail et le mot de passe de votre compte sayara.tn.
        </Text>
        <View style={{ gap: space.stack, paddingTop: space.stack }}>
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="E-mail"
            accessibilityLabel="E-mail"
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />
          <Input
            value={password}
            onChangeText={setPassword}
            placeholder="Mot de passe"
            accessibilityLabel="Mot de passe"
            secureTextEntry
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </View>
        {failed ? (
          <Text className="text-[15px] text-destructive" accessibilityLiveRegion="polite">
            {failed}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={submit}>
          {busy ? "Connexion…" : "Se connecter"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
