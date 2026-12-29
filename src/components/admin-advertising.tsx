import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { AD_PLACEMENTS, advertisementSchema, advertisingSettingsSchema, analyticsSettingsSchema, advertisementsQueryOptions, advertisingSettingsQueryOptions, extractAdSenseCode, safeAdvertisingUrl, type Advertisement, type AdvertisingSettings } from "@/lib/advertising";
import { resolveGoogleAnalyticsId } from "@/lib/google-analytics";
import { firstError } from "@/lib/listings";
import { AdvertisementPreviewDialog } from "@/components/advertisement-preview-dialog";

export function AdvertisingAdmin() {
  const settings = useQuery(advertisingSettingsQueryOptions);
  const ads = useQuery(advertisementsQueryOptions(true));
  if (settings.isPending || ads.isPending) return <p>Chargement des publicités…</p>;
  if (settings.isError || ads.isError) return <div><p>Les publicités n’ont pas pu être chargées.</p><Button variant="outline" onClick={() => { void settings.refetch(); void ads.refetch(); }}>Réessayer</Button></div>;
  return <div className="grid gap-6">
    <div><h2 className="text-2xl font-bold">Publicités</h2><p className="mt-2 text-muted-foreground">Douze emplacements discrets, avec activation indépendante. Les nouveaux emplacements sont désactivés au départ. Choisissez AdSense ou une bannière de partenaire pour chacun. Aucun emplacement vide n’apparaît sur le site.</p></div>
    <GoogleConfiguration key={`${settings.data.publisher_id}-${settings.data.consent_published}`} settings={settings.data} />
    <AnalyticsConfiguration key={settings.data.google_analytics_id ?? "connected"} settings={settings.data} />
    {AD_PLACEMENTS.filter((placement) => !placement.id.startsWith("export_")).map((placement) => {
      const ad = ads.data.find((item) => item.placement === placement.id);
      return ad ? <PlacementEditor key={JSON.stringify(ad)} ad={ad} settings={settings.data} label={placement.label} description={placement.description} /> : null;
    })}
  </div>;
}
function AnalyticsConfiguration({ settings }: { settings: AdvertisingSettings }) {
  const [measurementId, setMeasurementId] = useState(() => resolveGoogleAnalyticsId(settings.google_analytics_id, import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY"] ?? ""));
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const parsed = analyticsSettingsSchema.safeParse({ google_analytics_id: measurementId });
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { error } = await supabase.from("advertising_settings").update(parsed.data).eq("id", true).select("id").single();
      if (error) throw new Error("L’identifiant Google Analytics n’a pas pu être enregistré. Vérifiez vos droits et réessayez.");
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["advertising", "settings"] }); toast.success("Réglages Google Analytics enregistrés."); },
    onError: (error) => toast.error(error.message),
  });
  return <form aria-label="Configuration Google Analytics" className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
    <h3 className="text-xl font-bold">Configuration Google Analytics</h3>
    <p className="text-sm text-muted-foreground">Modifiez l’identifiant de mesure du site, distinct de l’identifiant AdSense. Il est disponible dans Google Analytics → Administration → Flux de données → votre flux Web.</p>
    <div className="grid gap-1.5"><Label htmlFor="google-analytics-id">Identifiant de mesure Google Analytics</Label><Input id="google-analytics-id" value={measurementId} onChange={(event) => setMeasurementId(event.target.value)} placeholder="G-…" autoComplete="off" spellCheck={false} /></div>
    <p className="text-xs text-muted-foreground">Laissez le champ vide et enregistrez pour désactiver Google Analytics. Après mise en ligne de cette version, les changements d’identifiant ne nécessitent plus de redéploiement. Le consentement des visiteurs reste nécessaire et l’aperçu reste exclu du suivi.</p>
    <Button type="submit" disabled={save.isPending} className="justify-self-start">{save.isPending ? "Enregistrement…" : "Enregistrer Google Analytics"}</Button>
  </form>;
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
      if (error) throw new Error("Les réglages Google n’ont pas pu être enregistrés.");
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["advertising"] }); toast.success("Réglages Google enregistrés."); },
    onError: (error) => toast.error(error.message),
  });
  return <form className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
    <h3 className="text-xl font-bold">Configuration Google AdSense</h3>
    <p className="text-sm text-muted-foreground">Ajoutez Sayara à votre compte AdSense et faites approuver le site. Dans Google AdSense → Confidentialité et messages, publiez votre message de consentement avec son lien vers votre politique de confidentialité. La diffusion reste bloquée si le consentement Google n’est pas disponible ou est refusé. Les publicités Google ne s’affichent jamais dans l’aperçu Lovable.</p>
    <Label htmlFor="google-code">Code Google pour récupérer l’identifiant éditeur</Label>
    <Textarea id="google-code" value={code} onChange={(event) => setCode(event.target.value)} maxLength={20000} rows={3} placeholder="Collez ici le code fourni dans votre compte Google AdSense." />
    <Button type="button" variant="outline" className="justify-self-start" disabled={!code.trim()} onClick={() => { try { setPublisher(extractAdSenseCode(code).publisher_id); setConfirmed(false); setCode(""); toast.success("Identifiant éditeur récupéré. Enregistrez les réglages."); } catch (error) { toast.error(error instanceof Error ? error.message : "Code non reconnu."); } }}>Récupérer l’identifiant Google</Button>
    <div className="grid gap-1.5"><Label htmlFor="google-publisher">Identifiant éditeur AdSense</Label><Input id="google-publisher" value={publisher} onChange={(event) => { setPublisher(event.target.value); setConfirmed(false); }} placeholder="Votre identifiant ca-pub-…" /></div>
    <div className="flex items-start gap-3"><Checkbox id="google-consent" checked={confirmed} onCheckedChange={(value) => setConfirmed(value === true)} /><Label htmlFor="google-consent" className="leading-relaxed">J’ai publié dans Google AdSense les messages de consentement pour ce site.</Label></div>
    <p className="text-xs text-muted-foreground">Seuls les identifiants sont conservés. Le code collé n’est jamais exécuté. Le compte et les messages Google restent sous votre responsabilité.</p>
    <Button type="submit" disabled={save.isPending} className="justify-self-start">{save.isPending ? "Enregistrement…" : "Enregistrer les réglages Google"}</Button>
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
      if (enabled && provider === "adsense" && (!settings.publisher_id || !settings.consent_published)) throw new Error("Enregistrez d’abord les réglages Google et publiez les messages de consentement.");
      const { error } = await supabase.from("advertising_placements").update(parsed.data).eq("placement", ad.placement).select("placement").single();
      if (error) throw new Error("La publicité n’a pas pu être enregistrée. Vérifiez vos droits et réessayez.");
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["advertising"] }); toast.success(`Publicité « ${label} » enregistrée.`); },
    onError: (error) => toast.error(error.message),
  });
  return <form aria-label={`Publicité — ${label}`} className="grid gap-4 rounded-2xl border border-border bg-card p-5" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold">{label}</h3><p className="mt-1 text-sm text-muted-foreground">{description}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{ad.enabled ? "Activée" : "Désactivée"}</span></div>
    <div className="grid gap-1.5"><Label htmlFor={`${prefix}-provider`}>Type de publicité</Label><select id={`${prefix}-provider`} value={provider} onChange={(event) => setProvider(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="partner">Bannière partenaire</option><option value="adsense">Google AdSense</option></select></div>
    {provider === "adsense" ? <>
      <Label htmlFor={`${prefix}-code`}>Code du bloc Google AdSense</Label><Textarea id={`${prefix}-code`} value={code} onChange={(event) => setCode(event.target.value)} maxLength={20000} rows={3} />
      <Button type="button" variant="outline" className="justify-self-start" disabled={!code.trim()} onClick={() => {
        try {
          const extracted = extractAdSenseCode(code);
          if (extracted.publisher_id !== settings.publisher_id) throw new Error("L’identifiant du bloc diffère des réglages Google. Enregistrez d’abord le bon identifiant éditeur.");
          if (!extracted.ad_slot) throw new Error("Collez le code d’un bloc publicitaire, pas uniquement le code général du site.");
          setSlot(extracted.ad_slot); setCode(""); toast.success("Numéro du bloc récupéré. Enregistrez cet emplacement.");
        } catch (error) { toast.error(error instanceof Error ? error.message : "Code non reconnu."); }
      }}>Récupérer le numéro du bloc</Button>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-slot`}>Numéro du bloc AdSense</Label><Input id={`${prefix}-slot`} value={slot} onChange={(event) => setSlot(event.target.value)} inputMode="numeric" maxLength={20} /></div>
      <p className="text-xs text-muted-foreground">Utilisez un bloc Display adaptable. Google n’est pas chargé dans l’aperçu ; la diffusion réelle dépend de votre compte, des messages de consentement et de Google.</p>
    </> : <>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-image`}>Lien HTTPS de l’image</Label><Input id={`${prefix}-image`} type="url" value={image} onChange={(event) => setImage(event.target.value)} maxLength={2000} /></div>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-target`}>Lien du partenaire</Label><Input id={`${prefix}-target`} type="url" value={target} onChange={(event) => setTarget(event.target.value)} maxLength={2000} /></div>
      <div className="grid gap-1.5"><Label htmlFor={`${prefix}-alt`}>Texte alternatif de la bannière</Label><Input id={`${prefix}-alt`} value={alt} onChange={(event) => setAlt(event.target.value)} maxLength={160} /></div>
      <p className="text-xs text-muted-foreground">Format conseillé : 970 × 250 px, texte lisible sur téléphone. Utilisez une image que vous avez le droit de diffuser.</p>
      {safeAdvertisingUrl(image) ? <div><p className="mb-2 text-xs text-muted-foreground">Aperçu de la bannière</p><img src={image} alt={alt || "Aperçu de la bannière"} width={970} height={250} referrerPolicy="no-referrer" loading="lazy" className="aspect-[970/250] w-full rounded-lg border border-border object-contain" /></div> : null}
    </>}
    <div className="flex items-center gap-3"><Checkbox id={`${prefix}-enabled`} checked={enabled} onCheckedChange={(value) => setEnabled(value === true)} /><Label htmlFor={`${prefix}-enabled`}>Activer cet emplacement</Label></div>
    <div className="flex flex-wrap gap-3">
      {placementId ? <AdvertisementPreviewDialog label={label} draft={{ kind: "sayara-ad-preview", placement: placementId, provider: provider === "adsense" ? "adsense" : "partner", image_url: image, alt_text: alt }} setImage={setImage} setAlt={setAlt} /> : null}
      <Button type="submit" disabled={save.isPending}>{save.isPending ? "Enregistrement…" : "Enregistrer cet emplacement"}</Button>
    </div>
  </form>;
}
