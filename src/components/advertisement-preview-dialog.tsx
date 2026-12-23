import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { hasMoreBlogPreviewPages, baseAdvertisementPlacement, advertisementPreviewPages, advertisementPreviewUrl, PREVIEW_PAGE_SIZE, type AdvertisementPreviewDraft } from "@/lib/advertising-preview";

export function AdvertisementPreviewDialog({ draft, label, setImage, setAlt }: {
  draft: AdvertisementPreviewDraft;
  label: string;
  setImage: (value: string) => void;
  setAlt: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState("");
  const [located, setLocated] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const current = useRef(draft);
  current.current = draft;
  const pages = useQuery({ queryKey: ["advertising-preview-pages", draft.placement, page], queryFn: async () => { const items = await advertisementPreviewPages(draft.placement, page); return { items, hasNext: draft.placement === "blog_middle" ? await hasMoreBlogPreviewPages(page) : items.length >= PREVIEW_PAGE_SIZE }; }, enabled: open, staleTime: 60_000 });
  const path = pages.data?.items.find((item) => item.path === selected)?.path ?? pages.data?.items[0]?.path;
  const locate = () => frame.current?.contentWindow?.postMessage({ kind: "sayara-ad-preview-locate", placement: draft.placement }, window.location.origin);
  useEffect(() => { setLocated(false); }, [path, open]);
  const send = () => frame.current?.contentWindow?.postMessage(current.current, window.location.origin);
  useEffect(() => {
    if (!open) return;
    const ready = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { kind?: string; placement?: string } | null;
      if (data?.placement !== current.current.placement) return;
      if (data.kind === "sayara-ad-preview-ready") send();
      if (data.kind === "sayara-ad-preview-located") setLocated(true);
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
        <div className="flex shrink-0 flex-wrap gap-2" role="group" aria-label="Format de l’aperçu">
          <Button type="button" size="sm" variant={device === "desktop" ? "default" : "outline"} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>Ordinateur</Button>
          <Button type="button" size="sm" variant={device === "mobile" ? "default" : "outline"} aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>Téléphone</Button>
        </div>
        {pages.data?.items.length ? <div className="grid shrink-0 gap-2">
          <Label htmlFor={`preview-page-${draft.placement}`}>Page réelle à vérifier</Label>
          <div className="flex min-w-0 flex-wrap gap-2">
            <select id={`preview-page-${draft.placement}`} value={path} onChange={(event) => setSelected(event.target.value)} className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm">
              {pages.data.items.map((item) => <option key={item.path} value={item.path}>{item.label}</option>)}
            </select>
            <Button type="button" variant="outline" disabled={!located} onClick={locate}>Retrouver l’emplacement</Button>
          </div>
          <p className="break-all text-xs text-muted-foreground">{path}</p>
        </div> : null}
        {["model", "version", "blog"].includes(baseAdvertisementPlacement(draft.placement)) ? <div className="flex shrink-0 items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={page === 0 || pages.isFetching} onClick={() => { setSelected(""); setPage((value) => value - 1); }}>Pages précédentes</Button>
          <span className="text-xs">Lot {page + 1}</span>
          <Button type="button" size="sm" variant="outline" disabled={pages.isFetching || !pages.data?.hasNext} onClick={() => { setSelected(""); setPage((value) => value + 1); }}>Pages suivantes</Button>
        </div> : null}
        {draft.provider === "partner" ? <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-1"><Label htmlFor={`preview-image-${draft.placement}`}>Image dans l’aperçu</Label><Input id={`preview-image-${draft.placement}`} value={draft.image_url} onChange={(event) => setImage(event.target.value)} maxLength={2000} placeholder="Lien HTTPS de votre bannière" /></div>
          <div className="grid gap-1"><Label htmlFor={`preview-alt-${draft.placement}`}>Texte dans l’aperçu</Label><Input id={`preview-alt-${draft.placement}`} value={draft.alt_text} onChange={(event) => setAlt(event.target.value)} maxLength={160} /></div>
        </div> : null}
        {pages.isPending ? <p role="status">Chargement de la page d’aperçu…</p> : pages.isError ? <div><p>{pages.error.message}</p><Button type="button" variant="outline" onClick={() => void pages.refetch()}>Réessayer</Button></div> : !path ? <p role="status">Aucune page admissible dans ce lot. Pour le milieu du blog, il faut au moins 600 mots et six paragraphes. Ajoutez du contenu ou consultez un autre lot.</p> :
          <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-border bg-muted p-1">
            <iframe ref={frame} data-testid={`advertisement-preview-frame-${draft.placement}`} title={`Page d’aperçu — ${label}`} src={advertisementPreviewUrl(path, draft.placement)} onLoad={() => { setLocated(false); send(); }} className={`mx-auto h-full min-h-[250px] border-0 bg-background ${device === "mobile" ? "w-full max-w-[390px]" : "w-full"}`} />
          </div>}
        {path ? <p role="status" className="text-xs text-muted-foreground">{located ? "Emplacement affiché sur la page réelle · brouillon non enregistré" : "Chargement de l’emplacement sur la page réelle…"}</p> : null}
        <p className="shrink-0 text-xs text-muted-foreground">Vous pouvez faire défiler la page. Fermez cet aperçu pour continuer la saisie puis enregistrer si le résultat vous convient.</p>
      </DialogContent>
    </Dialog>
  </>;
}
