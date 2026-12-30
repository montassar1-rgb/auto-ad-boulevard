import { requireOptionalNativeModule } from "expo";
import type * as TrackingModule from "expo-tracking-transparency";
import { Platform, TurboModuleRegistry } from "react-native";
import type * as AdsModule from "react-native-google-mobile-ads";

export const Ads: typeof AdsModule | null = TurboModuleRegistry?.get("RNGoogleMobileAdsModule") ? require("react-native-google-mobile-ads") : null;

/**
 * The AdMob banner unit of the Android and iOS apps. While null, Google's test banner is shown: replace it with
 * the owner's "ca-app-pub-…/…" unit once the AdMob account exists, together with the app IDs in app.json.
 */
export const BANNER_UNIT_ID: { android: string | null; ios: string | null } = { android: null, ios: null };

// Apple's tracking question exists on iPhone only, and only in a build that carries its module.
const Tracking: typeof TrackingModule | null =
  Platform.OS === "ios" && requireOptionalNativeModule("ExpoTrackingTransparency") ? require("expo-tracking-transparency") : null;

/** Asks Apple's tracking question once, before the ads SDK starts; iOS remembers the answer and never asks twice. */
async function askTracking(): Promise<void> {
  if (!Tracking) return;
  try {
    await Tracking.requestTrackingPermissionsAsync();
  } catch {
    // Without an answer the SDK gets no advertising identifier, which is the refusal case.
  }
}

let started: Promise<unknown> | null = null;

/** Starts the ads SDK once, after the iPhone's tracking question; a failure leaves the ad slots empty. */
export function startAds(): Promise<unknown> | null {
  if (!Ads) return null;
  const ads = Ads;
  started ??= askTracking()
    .then(() => ads.default().initialize())
    .catch(() => undefined);
  return started;
}
