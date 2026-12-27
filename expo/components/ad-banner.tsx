import { useEffect, useState } from "react";
import { Platform, View } from "react-native";

import { Ads, BANNER_UNIT_ID, startAds } from "@/lib/ads";

const SLOT_HEIGHT = 60;

/** One AdMob banner. Where ads cannot run (Quick view, a build without the ads module) the slot stays empty. */
export function AdBanner() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    void startAds()?.then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const own = Platform.OS === "ios" ? BANNER_UNIT_ID.ios : BANNER_UNIT_ID.android;
  return (
    <View style={{ minHeight: SLOT_HEIGHT, alignItems: "center", justifyContent: "center" }}>
      {Ads && ready ? (
        <Ads.BannerAd
          unitId={own ?? Ads.TestIds.ADAPTIVE_BANNER}
          size={Ads.BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        />
      ) : null}
    </View>
  );
}
