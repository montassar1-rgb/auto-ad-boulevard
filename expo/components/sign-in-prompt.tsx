import { router } from "expo-router";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Display } from "@/components/display";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

/** What a tab shows to a visitor who has not signed in yet: what waits behind the account, and the way in. */
export function SignInPrompt({ title, reason }: { title: string; reason: string }) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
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
        {title}
      </Display>
      <Text className="text-[17px] text-muted-foreground">{reason}</Text>
      <View style={{ paddingTop: space.stack }}>
        <Button onPress={() => router.push("/connexion")}>Se connecter</Button>
      </View>
    </ScrollView>
  );
}
