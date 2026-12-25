import { useEffect } from "react";
import { useHydrated, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { installGoogleAnalytics, resolveGoogleAnalyticsId } from "@/lib/google-analytics";
import { advertisingSettingsQueryOptions } from "@/lib/advertising";

export function GoogleAnalytics() {
  const router = useRouter();
  const hydrated = useHydrated();
  const settings = useQuery({ ...advertisingSettingsQueryOptions, enabled: hydrated });
  const measurementId = settings.data && !settings.isError
    ? resolveGoogleAnalyticsId(settings.data.google_analytics_id, import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY"] ?? "")
    : "";
  useEffect(() => {
    const tracking = installGoogleAnalytics(measurementId, window.location.hostname);
    const unsubscribe = router.subscribe("onBeforeNavigate", ({ toLocation }) => tracking.update(toLocation.pathname));
    return () => { unsubscribe(); tracking.dispose(); };
  }, [router, measurementId]);
  return null;
}