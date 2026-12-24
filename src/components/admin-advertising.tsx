import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { AD_PLACEMENTS, advertisementSchema, advertisingSettingsSchema, advertisementsQueryOptions, advertisingSettingsQueryOptions, extractAdSenseCode, safeAdvertisingUrl, type Advertisement, type AdvertisingSettings } from "@/lib/advertising";
import { firstError } from "@/lib/listings";
import { AdvertisementPreviewDialog } from "@/components/advertisement-preview-dialog";

export function AdvertisingAdmin() {
  const settings = useQuery(advertisingSettingsQueryOptions);
  const ads = useQuery(advertisementsQueryOptions(true));
  if (settings.isPending || ads.isPending) return <p>Loading ads…</p>;
  if (settings.isError || ads.isError) return <div><p>Ads could not be loaded.</p><Button variant="outline" onClick={() => { void settings.refetch(); void ads.refetch(); }}>Try again</Button></div>;
  return <div className="grid gap-6">
    <div><h2 className="text-2xl font-bold">Advertisements</h2><p className="mt-2 text-muted-foreground">Fourteen unobtrusive placements, each enabled separately. New placements are disabled by default. Choose AdSense or a partner banner for each. Empty placements are never shown on the site.</p></div>
    <GoogleConfiguration key={`${settings.data.publisher_id}-${settings.data.consent_published}`} settings={settings.data} />
    {AD_PLACEMENTS.map((placement) => {
      const ad = ads.data.find((item) => item.placement === placement.id);
      return ad ? <PlacementEditor key={JSON.stringify(ad)} ad={ad} settings={settings.data} label={placement.label} description={placement.description} /> : null;
    })}
  </div>;
}
function GoogleConfiguration({ settings }: { settings: AdvertisingSettings }) {
  const [publisher, setPublisher] = useState(settings.publisher_id);
  const [confirmed, setConfirmed] = useState(settings.consent_published);
  const [code, setCode] = useState("");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const parsed = advertisingSettingsSchema.safeParse({ publisher_id: publisher, consent_published: confirmed });
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { error } = await supabase.from("advertising_settings").update(parsed.data).eq("id", true).select("id").single();
      if (error) throw new Error("Google settings could not be saved.");
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["advertising"] }); toast.success("Google settings saved."); },
    onError: (error) => toast.error(error.message),
  });
  return <form className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
    <h3 className="text-xl font-bold">Google AdSense settings</h3>
    <p className="text-sm text-muted-foreground">Add Sayara to your AdSense account and get the site approved. In Google AdSense → Privacy &amp; messaging, publish your consent message with a link to your privacy policy. Ads remain blocked if Google consent is unavailable or refused. Google ads never appear in the Lovable preview.</p>
    <Label htmlFor="google-code">Google code to extract the publisher ID</Label>
    <Textarea id="google-code" value={code} onChange={(event) => setCode(event.target.value)} maxLength={20000} rows={3} placeholder="Paste the code from your Google AdSense account here." />
    <Button type="button" variant="outline" className="justify-self-start" disabled={!code.trim()} onClick={() => { try { setPublisher(extractAdSenseCode(code).publisher_id); setConfirmed(false); setCode(""); toast.success("Publisher ID extracted. Save the settings."); } catch (error) { toast.error(error instanceof Error ? error.message : "Code not recognized."); } }}>Extract Google ID</Button>
    <div className="grid gap-1.5"><Label htmlFor="google-publisher">AdSense publisher ID</Label><Input id="google-publisher" value={publisher} onChange={(event) => { setPublisher(event.target.value); setConfirmed(false); }} placeholder="Your ca-pub-… ID" /></div>
    <div className="flex items-start gap-3"><Checkbox id="google-consent" checked={confirmed} onCheckedChange={(value) => setConfirmed(value === true)} /><Label htmlFor="google-consent" className="leading-relaxed">I have published this site’s consent messages in Google AdSense.</Label></div>
    <p className="text-xs text-muted-foreground">Only IDs are stored. Pasted code is never executed. You remain responsible for your Google account and consent messages.</p>
    <Button type="submit" disabled={save.isPending} className="justify-self-start">{save.isPending ? "Saving…" : "Save Google settings"}</Button>
  </form>;
}
function PlacementEditor({ ad, settings, label, description }: { ad: Advertisement; settings: AdvertisingSettings; label: string; description: string }) {
  const [enabled, setEnabled] = useState(ad.enabled);
  const [provider, setProvider] = useState(ad.provider);
  const [slot, setSlot] = useState(ad.ad_slot);
  const [image, setImage] = useState(ad.image_url);
  const [target, setTarget] = useState(ad.target_url);
  const [alt, setAlt] = useState(ad.alt_text);
  const [code, setCode] = useState("");
  const prefix = `ad-${ad.placement}`;
  const placementId = AD_PLACEMENTS.find((item) => item.id === ad.placement)?.id;
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const parsed = advertisementSchema.safeParse({ enabled, provider, ad_slot: slot, image_url: image, target_url: target, alt_text: alt });
      if (!parsed.success) throw new Error(firstError(parsed.error));
      if (enabled && provider === "adsense" && (!settings.publisher_id || !settings.consent_published)) throw new Error("Save Google settings and publish your consent messages first.");
      const { error } = await supabase.from("advertising_placements").update(parsed.data).eq("placement", ad.placement).select("placement").single();
      if (error) throw new Error("The ad could not be saved. Check your permissions and try again.");
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["advertising"] }); toast.success(`Advertisement “ ${label} ” saved.`); },
    onError: (error) => toast.error(error.message),
  });
  return <form aria-label={`Advertisement — ${label}`} className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold">{label}</h3><p className="mt-1 text-sm text-muted-foreground">{description}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{ad.enabled ? "Enabled" : "Disabled"}</span></div>
    <div className="grid gap-1.5"><Label htmlFor={`${prefix}-provider`}>Ad type</Label><select id={`${prefix}-provider`} value={provider} onChange={(event) => setProvider(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="partner">Partner banner</option><option value="adsense">Google AdSense</option></select></div>
    {provider === "adsense" ? <>
      <Label htmlFor={`${prefix}-code`}>Google AdSense ad unit code</Label><Textarea id={`${prefix}-code`} value={code} onChange={(event) => setCode(event.target.value)} maxLength={20000} rows={3} />
      <Button type="button" variant="outline" className="justify-self-start" disabled={!code.trim()} onClick={() => {
        try {
          const extracted = extractAdSenseCode(code);
          if (extracted.publisher_id !== settings.publisher_id) throw new Error("The ad unit’s publisher ID differs from Google settings. Save the correct publisher ID first.");
          if (!extracted.ad_slot) throw new Error("Paste an ad unit’s code, not just the general site code.");
          setSlot(extracted.ad_slot); setCode(""); toast.success("Ad unit ID extracted. Save this placement.");
        } catch (error) { toast.error(error instanceof Error ? error.message : "Code not recognized."); }
      }}>Extract ad unit ID</Button>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-slot`}>AdSense ad unit ID</Label><Input id={`${prefix}-slot`} value={slot} onChange={(event) => setSlot(event.target.value)} inputMode="numeric" maxLength={20} /></div>
      <p className="text-xs text-muted-foreground">Use a responsive Display ad unit. Google is not loaded in the preview; actual ad serving depends on your account, consent messages and Google.</p>
    </> : <>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-image`}>Image HTTPS URL</Label><Input id={`${prefix}-image`} type="url" value={image} onChange={(event) => setImage(event.target.value)} maxLength={2000} /></div>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-target`}>Partner URL</Label><Input id={`${prefix}-target`} type="url" value={target} onChange={(event) => setTarget(event.target.value)} maxLength={2000} /></div>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-alt`}>Banner alternative text</Label><Input id={`${prefix}-alt`} value={alt} onChange={(event) => setAlt(event.target.value)} maxLength={160} /></div>
      <p className="text-xs text-muted-foreground">Recommended size: 970 × 250 px, with text readable on phones. Use an image you have permission to publish.</p>
      {safeAdvertisingUrl(image) ? <div><p className="mb-2 text-xs text-muted-foreground">Banner preview</p><img src={image} alt={alt || "Banner preview"} width={970} height={250} referrerPolicy="no-referrer" loading="lazy" className="aspect-[970/250] w-full rounded-lg border border-border object-contain" /></div> : null}
    </>}
    <div className="flex items-center gap-3"><Checkbox id={`${prefix}-enabled`} checked={enabled} onCheckedChange={(value) => setEnabled(value === true)} /><Label htmlFor={`${prefix}-enabled`}>Enable this placement</Label></div>
    <div className="flex flex-wrap gap-3">
      {placementId ? <AdvertisementPreviewDialog label={label} draft={{ kind: "sayara-ad-preview", placement: placementId, provider: provider === "adsense" ? "adsense" : "partner", image_url: image, alt_text: alt }} setImage={setImage} setAlt={setAlt} /> : null}
      <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save placement"}</Button>
    </div>
  </form>;
}
