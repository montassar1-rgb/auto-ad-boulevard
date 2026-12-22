import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AD_PREVIEW_PARAMETER, advertisementPreviewPath, type AdvertisementPreviewDraft } from "@/lib/advertising-preview";

export function AdvertisementPreviewDialog({ draft, label, setImage, setAlt }: {
  draft: AdvertisementPreviewDraft;
  label: string;
  setImage: (value: string) => void;
  setAlt: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const frame = useRef<HTMLIFrameElement>(null);
  const current = useRef(draft);
  current.current = draft;
  const path = useQuery({ queryKey: ["advertising-preview-page", draft.placement], queryFn: () => advertisementPreviewPath(draft.placement), enabled: open, staleTime: 60_000 });
  const send = () => frame.current?.contentWindow?.postMessage(current.current, window.location.origin);
  useEffect(() => {
    if (!open) return;
    const ready = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { kind?: string; placement?: string } | null;
      if (data?.kind === "sayara-ad-preview-ready" && data.placement === current.current.placement) send();
    };
    window.addEventListener("message", ready);
    return () => window.removeEventListener("message", ready);
  }, [open]);
  useEffect(() => { if (open) send(); }, [draft, open]);
  return <>
    <Button type="button" variant="outline" onClick={() => setOpen(true)}>Voir l’emplacement avant d’enregistrer</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex h-[94dvh] w-[calc(100%_-_1rem)] max-w-6xl flex-col gap-3 p-4">
        <DialogHeader className="pr-8">
          <DialogTitle>Aperçu de l’emplacement — {label}</DialogTitle>
          <DialogDescription>La vraie page avec votre brouillon, sans enregistrement ni diffusion AdSense. La zone est encadrée en rouge.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Format de l’aperçu">
          <Button type="button" size="sm" variant={device === "desktop" ? "default" : "outline"} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>Ordinateur</Button>
          <Button type="button" size="sm" variant={device === "mobile" ? "default" : "outline"} aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>Téléphone</Button>
        </div>
        {draft.provider === "partner" ? <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-1"><Label htmlFor={`preview-image-${draft.placement}`}>Image dans l’aperçu</Label><Input id={`preview-image-${draft.placement}`} value={draft.image_url} onChange={(event) => setImage(event.target.value)} maxLength={2000} placeholder="Lien HTTPS de votre bannière" /></div>
          <div className="grid gap-1"><Label htmlFor={`preview-alt-${draft.placement}`}>Texte dans l’aperçu</Label><Input id={`preview-alt-${draft.placement}`} value={draft.alt_text} onChange={(event) => setAlt(event.target.value)} maxLength={160} /></div>
        </div> : null}
        {path.isPending ? <p role="status">Chargement de la page d’aperçu…</p> : path.isError ? <div><p>{path.error.message}</p><Button type="button" variant="outline" onClick={() => void path.refetch()}>Réessayer</Button></div> :
          <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-border bg-muted p-1">
            <iframe ref={frame} data-testid={`advertisement-preview-frame-${draft.placement}`} title={`Page d’aperçu — ${label}`} src={`${path.data}?${AD_PREVIEW_PARAMETER}=${draft.placement}`} onLoad={send} className={`mx-auto h-full min-h-[250px] border-0 bg-background ${device === "mobile" ? "w-full max-w-[390px]" : "w-full"}`} />
          </div>}
        <p className="text-xs text-muted-foreground">Vous pouvez faire défiler la page. Fermez cet aperçu pour continuer la saisie puis enregistrer si le résultat vous convient.</p>
      </DialogContent>
    </Dialog>
  </>;
}
