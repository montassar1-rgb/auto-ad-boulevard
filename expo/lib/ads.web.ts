import type * as AdsModule from "react-native-google-mobile-ads";

// Ads run only in the installed app: the web preview cannot load the ads module, so its slots stay empty.
export const Ads: typeof AdsModule | null = null;

export const BANNER_UNIT_ID: { android: string | null; ios: string | null } = { android: null, ios: null };

export function startAds(): Promise<unknown> | null {
  return null;
}
