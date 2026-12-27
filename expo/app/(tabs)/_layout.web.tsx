import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { SayaraTabBar } from "@/components/sayara-tab-bar";
import { accent, tabs } from "@/lib/tabs";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: accent }}
      tabBar={(props) => <SayaraTabBar {...props} />}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.web }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
