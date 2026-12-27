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
  { name: "(accueil)", title: "Accueil", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "(recherche)", title: "Recherche", sf: { default: "magnifyingglass", selected: "magnifyingglass" }, md: "search", web: "search" },
  { name: "(publier)", title: "Publier", sf: { default: "plus.circle.fill", selected: "plus.circle.fill" }, md: "add_circle", web: "add" },
  { name: "(messages)", title: "Messages", sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" }, md: "chat", web: "chat" },
  { name: "(compte)", title: "Compte", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

/** The tab drawn as the raised red circle in the bar. */
export const CREATE_TAB = "(publier)";

export const accent = "#e4161a";
export const accentTint = "#fde3e4";

/** The site, where an ad is written and sent for validation. */
export const SITE_URL = "https://sayara.tn";

export const GOVERNORATES = [
  "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa", "Jendouba", "Kairouan", "Kasserine", "Kébili", "Le Kef", "Mahdia",
  "La Manouba", "Médenine", "Monastir", "Nabeul", "Sfax", "Sidi Bouzid", "Siliana", "Sousse", "Tataouine", "Tozeur", "Tunis", "Zaghouan",
];
