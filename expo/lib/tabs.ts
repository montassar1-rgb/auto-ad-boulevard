import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

/** The app's places, in order of use. Both tab layouts map over this list. */
export const tabs: AppTab[] = [
  { name: "index", title: "Annonces", sf: { default: "car", selected: "car.fill" }, md: "directions_car", web: "directions_car" },
  { name: "neuf", title: "Neuf", sf: { default: "sparkles", selected: "sparkles" }, md: "auto_awesome", web: "auto_awesome" },
  { name: "services", title: "Services", sf: { default: "wrench.and.screwdriver", selected: "wrench.and.screwdriver.fill" }, md: "build", web: "build" },
  { name: "messages", title: "Messages", sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" }, md: "chat", web: "chat" },
  { name: "compte", title: "Compte", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const accent = "#e4161a";
export const accentTint = "#fde3e4";
