import { canTrack, onConsentChange } from "@/lib/consent";

type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; sayaraAnalyticsConfigured?: Set<string> };

export function resolveGoogleAnalyticsId(saved: string | null, connected: string) {
  return saved ?? connected;
}

export function isAnalyticsHost(host: string) {
  return ["sayara.tn", "www.sayara.tn", "auto-ad-boulevard.lovable.app"].includes(host.toLowerCase());
}

export function isAnalyticsPage(path: string) {
  return path === "/" || /^\/(annonces|neuf|export|blog|professionnels|bornes-de-recharge|estimation|comparateur-occasion|guide-import|a-propos|contact|faq|mentions-legales|conditions-utilisation|confidentialite)(?:\/|$)/.test(path);
}

/** Only called after hydration. History-based page views are handled by GA4, not by us. */
export function installGoogleAnalytics(measurementId: string, host: string) {
  if (!/^G-[A-Z0-9]+$/.test(measurementId) || !isAnalyticsHost(host)) return { update: () => {}, dispose: () => {} };
  const google = window as AnalyticsWindow;
  let disposed = false;
  let revision = 0;
  let currentPath = window.location.pathname;
  const disableKey = `ga-disable-${measurementId}`;
  const setDisabled = (disabled: boolean) => { (window as unknown as Record<string, unknown>)[disableKey] = disabled; };
  setDisabled(true);

  const update = (path = currentPath) => {
    currentPath = path;
    const turn = ++revision;
    setDisabled(true);
    void canTrack("analytics").then((allowed) => {
      if (disposed || turn !== revision) return;
      const enabled = allowed && isAnalyticsPage(currentPath) && !new URL(window.location.href).searchParams.has("apercu-publicite");
      setDisabled(!enabled);
      if (!enabled) return;
      google.dataLayer ??= [];
      google.gtag ??= function (..._args: unknown[]) { google.dataLayer!.push(arguments); };
      google.sayaraAnalyticsConfigured ??= new Set<string>();
      if (!google.sayaraAnalyticsConfigured.has(measurementId)) {
        google.gtag("set", "developer_id.dZjgwMW", true);
        if (!document.getElementById("sayara-google-analytics")) google.gtag("js", new Date());
        google.gtag("config", measurementId, {
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });
        google.sayaraAnalyticsConfigured.add(measurementId);
      }
      if (document.getElementById("sayara-google-analytics")) return;
      const script = document.createElement("script");
      script.id = "sayara-google-analytics";
      script.defer = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
    });
  };
  const unsubscribe = onConsentChange(() => update());
  update();
  return { update, dispose: () => { disposed = true; revision++; unsubscribe(); setDisabled(true); } };
}