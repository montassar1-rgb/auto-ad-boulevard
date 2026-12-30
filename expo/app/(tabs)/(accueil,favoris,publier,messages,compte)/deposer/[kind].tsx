import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

import { AdForm } from "@/components/ad-form";
import { Display } from "@/components/display";
import { SignInPrompt } from "@/components/sign-in-prompt";
import { Button } from "@/components/ui/Button";
import { ApiError, createSellerProfile, getPublishForm, publishAd, uploadListingPhoto, type GetPublishFormOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { isBackendAvailable } from "@/lib/lovable-api";
import type { PickedPhoto } from "@/lib/photos";
import { useSession } from "@/lib/supabase-auth";
import { useTabSpace } from "@/lib/tab-space";
import { space } from "@/lib/theme";

const KINDS = ["voiture", "service", "piece"] as const;
type Kind = (typeof KINDS)[number];

/** What the site answered a refusal with, when it names something the member can correct. */
function said(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.status === 413) return "Une photo est trop lourde pour être envoyée. Retirez-la et réessayez.";
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    const text = (error.body as { error?: unknown } | null)?.error;
    if (typeof text === "string" && text) return text;
  }
  return fallback;
}

export default function PostAdScreen() {
  const params = useLocalSearchParams<{ kind: string }>();
  const kind = KINDS.find((item) => item === params.kind);
  const { session, loading } = useSession();

  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) return <SignInPrompt title="Publier une annonce" reason="Connectez-vous à votre compte Sayara pour publier une annonce." />;
  if (!kind) return <Page title="Publier une annonce" text="Ce type d’annonce n’existe pas." />;
  return <PostAd kind={kind} />;
}

function Page({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  const tabSpace = useTabSpace();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.inset, paddingBottom: tabSpace + space.group, gap: space.group }}
      >
        <View style={{ gap: space.stack }}>
          <Display size={28} accessibilityRole="header">
            {title}
          </Display>
          {text ? <Text className="text-[17px] text-muted-foreground">{text}</Text> : null}
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PostAd({ kind }: { kind: Kind }) {
  const [form, setForm] = useState<GetPublishFormOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [done, setDone] = useState<string | null>(null);
  // Photos already sent keep their link, so a second try after a correction does not send them again.
  const sent = useRef(new Map<string, string>());

  useEffect(() => {
    let live = true;
    setFailed(false);
    getPublishForm({ kind })
      .then((answer) => {
        if (live) setForm(answer);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [kind, round]);

  const reload = useCallback(() => {
    setForm(null);
    setNote("");
    setRound((n) => n + 1);
  }, []);

  async function saveProfile(values: Record<string, string>) {
    setBusy(true);
    setNote("");
    try {
      await createSellerProfile({ kind, values });
      reload();
    } catch (error) {
      // A profile saved a moment ago on another device: the form of the ad is the next step all the same.
      if (error instanceof ApiError && error.status === 409) reload();
      else setNote(said(error, "Votre profil n’a pas pu être enregistré. Réessayez."));
    } finally {
      setBusy(false);
    }
  }

  async function publish(values: Record<string, string>, photos: PickedPhoto[]) {
    setBusy(true);
    setNote("");
    try {
      const images: string[] = [];
      for (const [index, photo] of photos.entries()) {
        let url = sent.current.get(photo.uri);
        if (!url) {
          setNote(`Envoi de la photo ${index + 1} sur ${photos.length}…`);
          url = (await uploadListingPhoto({ data: photo.data })).url;
          sent.current.set(photo.uri, url);
        }
        images.push(url);
      }
      setNote("Envoi de l’annonce…");
      const answer = await publishAd({ kind, values, images });
      setDone(answer.status);
    } catch (error) {
      // Only a refusal that names a field to correct (422) or a photo too heavy (413) keeps the photos on the site.
      if (error instanceof ApiError && error.status !== 422 && error.status !== 413 && error.status < 500) sent.current.clear();
      setNote(said(error, "L’annonce n’a pas pu être envoyée. Vérifiez votre connexion et réessayez."));
    } finally {
      setBusy(false);
    }
  }

  if (done !== null) {
    return (
      <Page
        title={done === "active" ? "Annonce publiée" : "Annonce envoyée"}
        text={done === "active" ? "Votre annonce est en ligne." : "Elle sera visible dès sa validation par l’administrateur."}
      >
        <View style={{ gap: space.item }}>
          <Button
            onPress={() => {
              sent.current.clear();
              setDone(null);
              reload();
            }}
          >
            Publier une autre annonce
          </Button>
          <Button variant="tinted" onPress={() => router.back()}>
            Retour
          </Button>
        </View>
      </Page>
    );
  }
  if (failed) {
    return (
      <Page
        title="Publier une annonce"
        text={isBackendAvailable() ? "Le formulaire n’a pas pu être chargé. Vérifiez votre connexion." : "Le dépôt d’annonce n’est pas disponible dans cet aperçu."}
      >
        <Button onPress={reload}>Réessayer</Button>
      </Page>
    );
  }
  if (!form) {
    return (
      <Page title="Publier une annonce" text="">
        <View style={{ gap: space.item }} accessibilityLabel="Chargement du formulaire">
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} className="rounded-control bg-muted" style={{ height: 52 }} />
          ))}
        </View>
      </Page>
    );
  }
  if (form.step !== "annonce" && form.step !== "profil") {
    return (
      <Page title={form.title} text={form.intro}>
        <Button variant="tinted" onPress={() => router.back()}>
          Retour
        </Button>
      </Page>
    );
  }
  return (
    <Page title={form.title} text={form.intro}>
      <AdForm key={`${form.step}-${round}`} form={form} busy={busy} note={note} onSubmit={form.step === "profil" ? saveProfile : publish} />
    </Page>
  );
}
