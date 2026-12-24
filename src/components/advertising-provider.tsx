import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useHydrated, useRouterState } from "@tanstack/react-router";
import { advertisementsQueryOptions, advertisingSettingsQueryOptions, isLiveAdvertisingHost, isAdvertisingPage, permitsGoogleAds, type TcfConsent } from "@/lib/advertising";
import { useAdvertisementPreview } from "@/components/advertisement-preview-context";
import { AD_PREVIEW_PARAMETER } from "@/lib/advertising-preview";

type GoogleWindow = Window & {
  __tcfapi?: (command: string, version: number, callback: (data: TcfConsent, success: boolean) => void, parameter?: number) => void;
  googlefc?: { callbackQueue: Record<string, () => void>[]; showRevocationMessage?: () => void };
  adsbygoogle?: Record<string, never>[];
};
const GoogleAdsContext = createContext(false);
export function useGoogleAdsPermission() { return useContext(GoogleAdsContext); }

export function AdvertisingProvider({ children }: { children: ReactNode }) {
  const preview = useAdvertisementPreview();
  const hydrated = useHydrated();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const settings = useQuery({ ...advertisingSettingsQueryOptions, enabled: hydrated });
  const placements = useQuery({ ...advertisementsQueryOptions(), enabled: hydrated });
  const [permission, setPermission] = useState(false);
  const publisher = settings.data?.publisher_id ?? "";
  const hasGoogle = placements.data?.some((ad) => ad.provider === "adsense") ?? false;
  const configured = Boolean(!preview.requested && settings.data?.consent_published && publisher && hasGoogle && isAdvertisingPage(pathname));
  useEffect(() => {
    setPermission(false);
    if (!configured || new URL(window.location.href).searchParams.has(AD_PREVIEW_PARAMETER) || !isLiveAdvertisingHost(window.location.hostname)) return;
    const google = window as GoogleWindow;
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    let disposed = false;
    let listener: number | undefined;
    google.googlefc ??= { callbackQueue: [] };
    google.googlefc.callbackQueue ??= [];
    google.googlefc.callbackQueue.push({ CONSENT_API_READY: () => {
      if (disposed) return;
      google.__tcfapi?.("addEventListener", 2, (data, success) => {
        listener = data.listenerId;
        if (!disposed) setPermission(permitsGoogleAds(data, success, Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl)));
      });
    }});
    // Google's published consent message bootstraps its certified CMP; no arbitrary script URL is accepted.
    const id = `sayara-google-consent-${publisher}`;
    let script = document.getElementById(id);
    if (!script) {
      const tag = document.createElement("script");
      tag.id = id;
      tag.src = `https://fundingchoicesmessages.google.com/i/${publisher.replace("ca-pub-", "pub-")}?ers=1`;
      tag.defer = true;
      tag.onerror = () => { if (!disposed) setPermission(false); };
      document.head.appendChild(tag);
      script = tag;
    }
    return () => {
      disposed = true;
      if (listener !== undefined) google.__tcfapi?.("removeEventListener", 2, () => {}, listener);
    };
  }, [configured, publisher]);
  return <GoogleAdsContext.Provider value={configured && permission}>{children}</GoogleAdsContext.Provider>;
}

export function GooglePrivacySettings() {
  const hydrated = useHydrated();
  const settings = useQuery(advertisingSettingsQueryOptions);
  if (!hydrated || !settings.data?.consent_published) return null;
  return <button type="button" className="text-left underline" onClick={() => {
    const google = window as GoogleWindow;
    google.googlefc ??= { callbackQueue: [] };
    google.googlefc.callbackQueue.push({ CONSENT_API_READY: () => google.googlefc?.showRevocationMessage?.() });
  }}>Paramètres de confidentialité publicitaire</button>;
}

export function initializeGoogleAd(element: HTMLElement, publisher: string) {
  if (element.dataset["adsbygoogleStatus"]) return;
  const id = "sayara-adsense-loader";
  if (!document.getElementById(id)) {
    const script = document.createElement("script");
    script.id = id;
    script.defer = true;
    script.crossOrigin = "anonymous";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}`;
    document.head.appendChild(script);
  }
  const google = window as GoogleWindow;
  (google.adsbygoogle ??= []).push({});
}
