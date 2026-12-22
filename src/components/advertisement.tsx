import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { advertisementsQueryOptions, advertisingSettingsQueryOptions, safeAdvertisingUrl, type AdPlacementId } from "@/lib/advertising";
import { initializeGoogleAd, useGoogleAdsPermission } from "@/components/advertising-provider";

export function Advertisement({ placement, className = "" }: { placement: AdPlacementId; className?: string }) {
  const hydrated = useHydrated();
  const ads = useQuery({ ...advertisementsQueryOptions(), enabled: hydrated });
  const settings = useQuery({ ...advertisingSettingsQueryOptions, enabled: hydrated });
  const googleAllowed = useGoogleAdsPermission();
  const ad = ads.data?.find((item) => item.placement === placement);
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
