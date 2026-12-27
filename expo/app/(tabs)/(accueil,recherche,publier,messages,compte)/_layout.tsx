import { Stack } from "expo-router";

import { platformStackOptions } from "@/components/native/stackOptions";

// Every tab is a stack of its own, so a page opened from a tab keeps the bottom menu.
export const unstable_settings = {
  initialRouteName: "index",
  recherche: { initialRouteName: "recherche" },
  publier: { initialRouteName: "publier" },
  messages: { initialRouteName: "messages" },
  compte: { initialRouteName: "compte" },
};

const TAB_HOMES = new Set(["index", "recherche", "publier", "messages", "compte"]);

// Opened pages keep the system bar for its back button; the title is the item's own, in the content.
const pageOptions = { headerShown: true, title: "", headerShadowVisible: false, headerBackTitle: "Retour" } as const;

export default function TabStackLayout() {
  return (
    <Stack
      screenOptions={({ route }) => ({
        ...platformStackOptions,
        ...(TAB_HOMES.has(route.name) ? { headerShown: false } : pageOptions),
        ...(route.name === "connexion" ? { title: "Connexion" } : {}),
      })}
    />
  );
}
