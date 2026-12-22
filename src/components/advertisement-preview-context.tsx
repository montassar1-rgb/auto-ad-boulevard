import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { isAdminQueryOptions } from "@/lib/catalog";
import { AD_PREVIEW_PARAMETER, previewMessageMatches, type AdvertisementPreviewDraft } from "@/lib/advertising-preview";

const AdPreviewContext = createContext<{ requested: boolean; draft: AdvertisementPreviewDraft | null }>({ requested: false, draft: null });
export function useAdvertisementPreview() { return useContext(AdPreviewContext); }
export function AdvertisementPreviewProvider({ children }: { children: ReactNode }) {
  const [placement, setPlacement] = useState<string | null>(null);
  const [draft, setDraft] = useState<AdvertisementPreviewDraft | null>(null);
  const { user } = useAuth();
  const admin = useQuery({ ...isAdminQueryOptions(user?.id ?? ""), enabled: Boolean(placement && user) });
  useEffect(() => {
    if (window.parent === window) return;
    setPlacement(new URL(window.location.href).searchParams.get(AD_PREVIEW_PARAMETER));
  }, []);
  useEffect(() => {
    setDraft(null);
    if (!placement || !admin.data) return;
    const receive = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const next = previewMessageMatches(event.data, placement);
      if (next) setDraft(next);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ kind: "sayara-ad-preview-ready", placement }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, [placement, admin.data]);
  return <AdPreviewContext.Provider value={{ requested: Boolean(placement), draft: admin.data ? draft : null }}>{children}</AdPreviewContext.Provider>;
}
