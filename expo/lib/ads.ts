import { TurboModuleRegistry } from "react-native";
import type * as AdsModule from "react-native-google-mobile-ads";

export const Ads: typeof AdsModule | null = TurboModuleRegistry?.get("RNGoogleMobileAdsModule") ? require("react-native-google-mobile-ads") : null;

/**
 * The AdMob banner unit of the Android and iOS apps. While null, Google's test banner is shown: replace it with
 * the owner's "ca-app-pub-…/…" unit once the AdMob account exists, together with the app IDs in app.json.
 */
export const BANNER_UNIT_ID: { android: string | null; ios: string | null } = { android: null, ios: null };

let started: Promise<unknown> | null = null;

/** Starts the ads SDK once; a failure leaves the ad slots empty. */
export function startAds(): Promise<unknown> | null {
  if (!Ads) return null;
  started ??= Ads.default().initialize().catch(() => undefined);
  return started;
}
