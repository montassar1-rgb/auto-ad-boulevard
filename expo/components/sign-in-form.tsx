import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { GoogleButton } from "@/components/google-button";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createAccount, signInWithGoogle } from "@/lib/account-access";
import { readable } from "@/lib/layout";
import { signUpProblem } from "@/lib/sign-up-rules";
import { signIn } from "@/lib/supabase-auth";
import { useTabSpace } from "@/lib/tab-space";
import { space } from "@/lib/theme";

type Mode = "connexion" | "inscription";

// App Store guideline 4.8: no third-party sign-in on iPhone without Sign in with Apple, which needs the owner's
// Apple credentials. Until they exist the iPhone app offers e-mail and password only, never Google.
const GOOGLE_AVAILABLE = Platform.OS !== "ios";

function codeOf(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
}

function signInReason(error: unknown): string {
  const code = codeOf(error);
  if (code === "email_not_confirmed") return "Confirmez d’abord votre adresse e-mail grâce au lien reçu.";
  if (code === "invalid_credentials") return "E-mail ou mot de passe incorrect.";
  return "La connexion a échoué. Vérifiez votre connexion internet et réessayez.";
}

function signUpReason(error: unknown): string {
  const code = codeOf(error);
  if (code === "weak_password") return "Ce mot de passe est trop simple ou déjà compromis. Choisissez-en un autre.";
  if (code === "over_email_send_rate_limit") return "Trop de demandes pour le moment. Réessayez dans quelques minutes.";
  return "L’inscription a échoué. Vérifiez votre e-mail et réessayez.";
}

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/compte");
}

/**
 * Sign-in and account creation. As a pushed page it has its own header and steps back once signed in;
 * embedded in a tab it is that tab's first page, which swaps itself out when the session appears.
 */
export function SignInForm({ embedded = false }: { embedded?: boolean }) {
  const tabSpace = useTabSpace();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const done = embedded ? () => undefined : leave;
  const [mode, setMode] = useState<Mode>("connexion");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const signingUp = mode === "inscription";

  function switchMode(next: Mode) {
    setMode(next);
    setFailed("");
    setPassword("");
    setConfirmation("");
  }

  function submit() {
    if (busy) return;
    if (signingUp) {
      const problem = signUpProblem(email, password, confirmation);
      if (problem) {
        setFailed(problem);
        return;
      }
      setBusy(true);
      setFailed("");
      createAccount(email, password)
        .then(({ signedIn }) => (signedIn ? done() : setConfirmEmail(email.trim())))
        .catch((error: unknown) => setFailed(signUpReason(error)))
        .finally(() => setBusy(false));
      return;
    }
    if (!email.trim() || !password) {
      setFailed("Saisissez votre e-mail et votre mot de passe.");
      return;
    }
    setBusy(true);
    setFailed("");
    signIn(email.trim(), password)
      .then(done)
      .catch((error: unknown) => setFailed(signInReason(error)))
      .finally(() => setBusy(false));
  }

  function google() {
    if (busy) return;
    setBusy(true);
    setFailed("");
    signInWithGoogle()
      .then((outcome) => {
        if (outcome === "signed-in") done();
      })
      .catch(() => setFailed("La connexion avec Google a échoué. Réessayez."))
      .finally(() => setBusy(false));
  }

  const content = {
    ...readable,
    padding: space.inset,
    paddingBottom: (embedded ? clearance : tabSpace) + space.group,
    gap: space.item,
    ...(embedded ? { paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset } : {}),
  };

  if (confirmEmail) {
    return (
      <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={content}>
        {embedded ? null : <Stack.Screen options={{ title: "Inscription" }} />}
        <Display size={28} accessibilityRole="header">
          Vérifiez votre boîte mail
        </Display>
        <Text className="text-[17px] text-muted-foreground">
          Un lien de confirmation a été envoyé à {confirmEmail}. Ouvrez-le pour activer votre compte, puis revenez vous connecter ici.
        </Text>
        <View style={{ paddingTop: space.stack }}>
          <Button
            onPress={() => {
              setConfirmEmail("");
              switchMode("connexion");
            }}
          >
            Se connecter
          </Button>
        </View>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {embedded ? null : <Stack.Screen options={{ title: signingUp ? "Inscription" : "Connexion" }} />}
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={content}
      >
        <Display size={28} accessibilityRole="header">
          {signingUp ? "Créer un compte Sayara" : "Votre compte Sayara"}
        </Display>
        <Text className="text-[17px] text-muted-foreground">
          {signingUp
            ? "Le même compte sert dans l’application et sur sayara.tn. Vous choisirez ensuite votre type de compte sur le site."
            : "Utilisez l’e-mail et le mot de passe de votre compte sayara.tn."}
        </Text>
        {GOOGLE_AVAILABLE ? (
          <View style={{ gap: space.stack, paddingTop: space.stack }}>
            <GoogleButton label="Continuer avec Google" disabled={busy} onPress={google} />
            <Text className="text-center text-[13px] text-muted-foreground">ou par e-mail</Text>
          </View>
        ) : null}
        <View style={{ gap: space.stack, paddingTop: GOOGLE_AVAILABLE ? 0 : space.stack }}>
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
            placeholder={signingUp ? "Mot de passe (8 caractères minimum)" : "Mot de passe"}
            accessibilityLabel="Mot de passe"
            secureTextEntry
            textContentType={signingUp ? "newPassword" : "password"}
            autoComplete={signingUp ? "new-password" : "current-password"}
            returnKeyType={signingUp ? "next" : "go"}
            onSubmitEditing={signingUp ? undefined : submit}
          />
          {signingUp ? (
            <Input
              value={confirmation}
              onChangeText={setConfirmation}
              placeholder="Confirmer le mot de passe"
              accessibilityLabel="Confirmer le mot de passe"
              secureTextEntry
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          ) : null}
        </View>
        {failed ? (
          <Text className="text-[15px] text-destructive" accessibilityLiveRegion="polite">
            {failed}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={submit}>
          {signingUp ? (busy ? "Création…" : "Créer mon compte") : busy ? "Connexion…" : "Se connecter"}
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => switchMode(signingUp ? "connexion" : "inscription")}>
          {signingUp ? "J’ai déjà un compte" : "Créer un compte"}
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => router.push("/confidentialite")}>
          Politique de confidentialité
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
