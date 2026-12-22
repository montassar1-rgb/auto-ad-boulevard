import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { AD_PLACEMENTS, advertisementsQueryOptions, advertisingSettingsQueryOptions, safeAdvertisingUrl, type AdPlacementId } from "@/lib/advertising";
import { initializeGoogleAd, useGoogleAdsPermission } from "@/components/advertising-provider";
import { useAdvertisementPreview } from "@/components/advertisement-preview-context";
import type { AdvertisementPreviewDraft } from "@/lib/advertising-preview";

export function Advertisement({ placement, className = "", previewOnly = false }: { placement: AdPlacementId; className?: string; previewOnly?: boolean }) {
  const hydrated = useHydrated();
  const ads = useQuery({ ...advertisementsQueryOptions(), enabled: hydrated });
  const settings = useQuery({ ...advertisingSettingsQueryOptions, enabled: hydrated });
  const googleAllowed = useGoogleAdsPermission();
  const preview = useAdvertisementPreview();
  const ad = ads.data?.find((item) => item.placement === placement);
  if (!hydrated) return null;
  if (preview.requested) return preview.draft?.placement === placement ? <PreviewBanner draft={preview.draft} className={className} /> : null;
  if (previewOnly) return null;
  if (!hydrated || !ad?.enabled) return null;
  if (ad.provider === "adsense" && (!googleAllowed || !settings.data?.publisher_id)) return null;
  if (ad.provider === "partner" && (!safeAdvertisingUrl(ad.image_url) || !safeAdvertisingUrl(ad.target_url))) return null;
  return <aside aria-label="Publicité" className={`my-10 min-w-0 ${className}`}>
    <p className="mb-2 text-center text-xs font-medium tracking-widest text-muted-foreground uppercase">Publicité</p>
    <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-border bg-muted/30">
      {ad.provider === "partner" ? <a href={ad.target_url} target="_blank" rel="sponsored noopener noreferrer">
        <img src={ad.image_url} alt={ad.alt_text} width={970} height={250} loading="lazy" referrerPolicy="no-referrer" className="aspect-[970/250] w-full object-contain" />
      </a> : <GoogleAd key={`${placement}-${settings.data?.publisher_id}-${ad.ad_slot}`} publisher={settings.data?.publisher_id ?? ""} slot={ad.ad_slot} />}
    </div>
  </aside>;
}
function PreviewBanner({ draft, className }: { draft: AdvertisementPreviewDraft; className: string }) {
  const element = useRef<HTMLElement>(null);
  const label = AD_PLACEMENTS.find((item) => item.id === draft.placement)?.label ?? "Publicité";
  useEffect(() => {
    const locate = () => {
      element.current?.scrollIntoView({ behavior: "instant", block: "center" });
      window.parent.postMessage({ kind: "sayara-ad-preview-located", placement: draft.placement }, window.location.origin);
    };
    const receive = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { kind?: string; placement?: string } | null;
      if (data?.kind === "sayara-ad-preview-locate" && data.placement === draft.placement) locate();
    };
    locate();
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [draft.placement]);
  return <aside ref={element} aria-label={`Aperçu publicitaire — ${label}`} className={`my-10 min-w-0 scroll-mt-8 rounded-xl border-2 border-dashed border-primary bg-accent p-3 ${className}`}>
    <p className="mb-3 text-center text-sm font-bold text-primary">Aperçu non enregistré · {label}</p>
    {draft.provider === "partner" && draft.image_url ? <img src={draft.image_url} alt={draft.alt_text || "Aperçu de votre bannière"} width={970} height={250} referrerPolicy="no-referrer" className="aspect-[970/250] w-full rounded-lg object-contain" /> :
      <div className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-lg bg-card p-5 text-center sm:min-h-[250px]">
        <p className="font-bold">{draft.provider === "adsense" ? "Emplacement Google AdSense" : "Votre bannière à cet emplacement"}</p>
        <p className="text-sm text-muted-foreground">{draft.provider === "adsense" ? "Simulation de la zone uniquement : aucune annonce Google n’est chargée." : "Ajoutez le lien de votre image pour voir la bannière ici."}</p>
        <p className="text-xs text-muted-foreground">Format conseillé : 970 × 250 px · adaptable au téléphone</p>
      </div>}
  </aside>;
}
function GoogleAd({ publisher, slot }: { publisher: string; slot: string }) {
  const element = useRef<HTMLModElement>(null);
  const initialized = useRef(false);
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    // Wait for the reserved space to be visible and measurable; do not refresh ads on a timer.
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || initialized.current || node.clientWidth === 0) return;
      initialized.current = true;
      try { initializeGoogleAd(node, publisher); } catch { node.hidden = true; }
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [publisher]);
  return <ins ref={element} className="adsbygoogle block min-h-[100px] sm:min-h-[250px]" data-ad-client={publisher} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />;
}
