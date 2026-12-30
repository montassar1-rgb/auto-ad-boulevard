import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, getConversation, sendMessage, type GetConversationOutput } from "@/lib/api.gen";
import { formatDay, formatTime } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { useTabSpace } from "@/lib/tab-space";
import { space, useThemeColors } from "@/lib/theme";

type Message = GetConversationOutput["messages"][number] & { pending?: boolean };
type State = { status: "loading" | "error" | "missing" } | { status: "ready"; data: GetConversationOutput };

const MAX_LENGTH = 3000;
const REFRESH_MS = 15000;

function Bubble({ item }: { item: Message }) {
  return (
    <View style={{ alignItems: item.mine ? "flex-end" : "flex-start", paddingVertical: space.inline }}>
      <View
        className={item.mine ? "rounded-card bg-primary" : "rounded-card bg-card"}
        style={{ maxWidth: "82%", paddingHorizontal: space.item, paddingVertical: space.stack, opacity: item.pending ? 0.6 : 1 }}
      >
        <Text className={item.mine ? "text-[17px] text-primary-foreground" : "text-[17px] text-foreground"}>{item.body}</Text>
      </View>
      <Text className="text-[13px] text-muted-foreground" style={{ paddingTop: 2 }}>
        {item.pending ? "Envoi…" : `${formatDay(item.createdAt)} · ${formatTime(item.createdAt)}`}
      </Text>
    </View>
  );
}

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabSpace();
  const colors = useThemeColors();
  // The keyboard covers the bottom menu, so the message field then rests directly on the keyboard.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setTyping(true));
    const hidden = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setTyping(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  const [state, setState] = useState<State>({ status: "loading" });
  const [pending, setPending] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState("");
  const live = useRef(true);

  const load = useCallback(
    (quiet: boolean) => {
      if (!id) {
        setState({ status: "missing" });
        return;
      }
      if (!quiet) setState({ status: "loading" });
      getConversation({ id })
        .then((data) => {
          if (live.current) setState({ status: "ready", data });
        })
        .catch((error: unknown) => {
          // A background refresh that fails keeps the messages already on screen.
          if (!live.current || quiet) return;
          const gone = error instanceof ApiError && (error.status === 404 || error.status === 400 || error.status === 403);
          setState({ status: gone ? "missing" : "error" });
        });
    },
    [id],
  );

  useEffect(() => {
    live.current = true;
    load(false);
    return () => {
      live.current = false;
    };
  }, [load]);

  // While the conversation is open, the other person's replies are read every few seconds.
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => load(true), REFRESH_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  function send() {
    const body = draft.trim();
    if (!id || !body || state.status !== "ready") return;
    const temp: Message = { id: `pending-${Date.now()}`, body, mine: true, createdAt: new Date().toISOString(), pending: true };
    setPending((list) => [...list, temp]);
    setDraft("");
    setFailed("");
    sendMessage({ id, body })
      .then((message) => {
        if (!live.current) return;
        setState((now) =>
          now.status === "ready" && !now.data.messages.some((m) => m.id === message.id)
            ? { status: "ready", data: { ...now.data, messages: [...now.data.messages, message] } }
            : now,
        );
      })
      .catch(() => {
        if (!live.current) return;
        // Nothing typed is lost: the text goes back into the field.
        setDraft((now) => now || body);
        setFailed("Le message n’a pas été envoyé. Réessayez.");
      })
      .finally(() => {
        if (live.current) setPending((list) => list.filter((m) => m.id !== temp.id));
      });
  }

  const data = state.status === "ready" ? state.data : null;
  // The list is inverted, so the newest message comes first and sits just above the field.
  const messages: Message[] = data ? [...data.messages, ...pending].reverse() : [];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 44 : 0}
    >
      <Stack.Screen options={{ title: data?.conversation.otherName ?? "" }} />
      <View className="flex-1 bg-background">
        {data ? (
          <FlatList
            inverted
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <Bubble item={item} />}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", padding: space.inset }}
            ListFooterComponent={
              <View style={{ paddingBottom: space.item, gap: space.inline }}>
                <Text className="text-[15px] font-semibold text-foreground">{data.conversation.listingTitle}</Text>
                {data.hasOlder ? (
                  <Text className="text-[13px] text-muted-foreground">Les messages plus anciens sont visibles sur sayara.tn.</Text>
                ) : undefined}
              </View>
            }
            ListEmptyComponent={
              <Text className="text-[17px] text-muted-foreground" style={{ transform: [{ scaleY: -1 }] }}>
                Écrivez le premier message à {data.conversation.otherName}.
              </Text>
            }
          />
        ) : (
          <View style={{ flex: 1, width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", padding: space.inset, gap: space.item }}>
            {state.status === "loading" ? (
              <View style={{ gap: space.item }} accessibilityLabel="Chargement">
                <View className="rounded-card bg-muted" style={{ height: 44, width: "60%" }} />
                <View className="rounded-card bg-muted" style={{ height: 44, width: "70%", alignSelf: "flex-end" }} />
                <View className="rounded-card bg-muted" style={{ height: 44, width: "50%" }} />
              </View>
            ) : (
              <View className="items-start gap-item">
                <Text className="text-[17px] text-foreground">
                  {state.status === "missing" ? "Cette conversation est inaccessible." : "Les messages n’ont pas pu être chargés."}
                </Text>
                {state.status === "error" ? (
                  <Button variant="tinted" onPress={() => load(false)}>
                    Réessayer
                  </Button>
                ) : null}
              </View>
            )}
          </View>
        )}
        {data ? (
          <View style={{ paddingHorizontal: space.inset, paddingTop: space.stack, paddingBottom: (typing ? 0 : tabSpace) + space.stack, backgroundColor: colors.background }}>
            <View style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", gap: space.stack }}>
              {failed ? (
                <Text className="text-[15px] text-destructive" accessibilityLiveRegion="polite">
                  {failed}
                </Text>
              ) : null}
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: space.stack }}>
                <Input
                  className="flex-1"
                  style={{ maxHeight: 132 }}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Votre message"
                  accessibilityLabel="Votre message"
                  multiline
                  rows={1}
                  maxLength={MAX_LENGTH}
                />
                <Button disabled={!draft.trim()} className={draft.trim() ? undefined : "opacity-50"} onPress={send}>
                  Envoyer
                </Button>
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}
