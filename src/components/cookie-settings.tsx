import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";

const OPEN_SETTINGS = "sayara-cookie-settings";
// One line per sentence: a single long paragraph would become the page's largest text block,
// and browsers would then time the page's main content from this late-arriving window.
const CONSENT_SENTENCES = [
  "Nous comptons les visites sans vous identifier.",
  "Avec votre accord, nous mesurons aussi les clics et utilisons des cookies de statistiques.",
  "Cela nous aide à améliorer le site.",
];
const consentDescription = CONSENT_SENTENCES.map((sentence) => <span key={sentence} className="block">{sentence}</span>);
export function CookieSettingsButton() {
  return <button type="button" className="text-left text-sm underline" onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS))}>Paramètres des cookies</button>;
}

export function CookieSettings() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [gpc, setGpc] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const policy = pathname === "/confidentialite";
  useEffect(() => {
    let disposed = false;
    const sync = () => {
      setGpc(Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl));
      setAnalytics(readChoice("analytics") === "granted");
      void needsAnswer(["analytics"]).then((answer) => { if (!disposed) setOpen(answer); });
    };
    const show = () => { setAnalytics(readChoice("analytics") === "granted"); setSettings(true); setOpen(true); };
    sync();
    window.addEventListener(OPEN_SETTINGS, show);
    const unsubscribe = onConsentChange(sync);
    return () => { disposed = true; unsubscribe(); window.removeEventListener(OPEN_SETTINGS, show); };
  }, []);
  useEffect(() => {
    const page = document.getElementById("sayara-page");
    if (!page || !open || policy) return;
    page.inert = true;
    return () => { page.inert = false; };
  }, [open, policy]);
  useEffect(() => {
    if (!open || !policy || !panel.current) return;
    const old = document.body.style.paddingBottom;
    const observer = new ResizeObserver(() => { document.body.style.paddingBottom = `${panel.current?.offsetHeight ?? 0}px`; });
    observer.observe(panel.current);
    return () => { observer.disconnect(); document.body.style.paddingBottom = old; };
  }, [open, policy]);
  const save = (granted: boolean) => { saveChoices({ analytics: granted ? "granted" : "denied" }); setOpen(false); setSettings(false); };
  const content = <>
    {policy ? <h2 className="font-bold">Vos choix de confidentialité</h2> : <DialogTitle>Vos choix de confidentialité</DialogTitle>}
    {policy ? <p className="text-sm text-muted-foreground">{consentDescription}</p> : <DialogDescription>{consentDescription}</DialogDescription>}
    <Link to="/confidentialite" className="text-sm underline">Politique de confidentialité</Link>
    {settings && <div className="space-y-4 rounded-lg border p-4 text-sm">
      <div><strong>Nécessaires</strong><p className="text-muted-foreground">Toujours actifs pour le fonctionnement du site.</p></div>
      <div className="flex items-center justify-between gap-4"><Label htmlFor="analytics-consent">Statistiques, fournies par Lovable et Google Analytics</Label><Switch id="analytics-consent" checked={analytics && !gpc} disabled={gpc} onCheckedChange={setAnalytics} /></div>
      {gpc && <p>Le signal de confidentialité de votre navigateur impose le refus du suivi.</p>}
      <Button onClick={() => save(analytics && !gpc)}>Enregistrer mes choix</Button>
    </div>}
    <div className="grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => save(false)}>Tout refuser</Button><Button variant="outline" onClick={() => save(true)}>Tout accepter</Button></div>
    <button type="button" className="text-sm underline" onClick={() => setSettings(true)}>Paramètres des cookies</button>
    <p className="text-xs text-muted-foreground">La confidentialité publicitaire reste gérée séparément par Google AdSense, lorsqu’il est activé.</p>
  </>;
  if (!open) return null;
  if (policy) return <div ref={panel} className="fixed inset-x-0 bottom-0 z-50 mx-auto grid max-h-[80vh] max-w-lg gap-4 overflow-auto rounded-t-xl border bg-background p-5 shadow-lg">{content}</div>;
  return <Dialog open modal><DialogPortal><DialogOverlay /><DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 grid max-h-[90vh] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-auto rounded-xl border bg-background p-6 shadow-lg" onEscapeKeyDown={(event) => event.preventDefault()} onPointerDownOutside={(event) => event.preventDefault()}>{content}</DialogPrimitive.Content></DialogPortal></Dialog>;
}