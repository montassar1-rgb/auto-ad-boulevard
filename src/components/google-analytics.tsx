import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { installGoogleAnalytics } from "@/lib/google-analytics";

export function GoogleAnalytics() {
  const router = useRouter();
  useEffect(() => {
    const tracking = installGoogleAnalytics(import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY"] ?? "", window.location.hostname);
    const unsubscribe = router.subscribe("onBeforeNavigate", ({ toLocation }) => tracking.update(toLocation.pathname));
    return () => { unsubscribe(); tracking.dispose(); };
  }, [router]);
  return null;
}