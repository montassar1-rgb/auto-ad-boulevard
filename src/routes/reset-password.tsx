import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  // The recovery link carries its token in the address fragment, which only the browser can read.
  ssr: false,
  head: () => ({
    meta: [
      { title: "Nouveau mot de passe — Sayara" },
      {
        name: "description",
        content: "Choisissez un nouveau mot de passe pour votre compte Sayara.",
      },
      { property: "og:title", content: "Nouveau mot de passe — Sayara" },
      {
        property: "og:description",
        content: "Choisissez un nouveau mot de passe pour votre compte Sayara.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [isRecovery] = useState(() => window.location.hash.includes("type=recovery"));
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    if (password.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("Le mot de passe n'a pas pu être modifié. Redemandez un lien et réessayez.");
      return;
    }
    toast.success("Mot de passe modifié.");
    void navigate({ to: "/mes-annonces", replace: true });
  }

  if (!isRecovery) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Lien invalide ou expiré</h1>
        <p className="mt-2 text-muted-foreground">
          Redemandez un lien depuis la page de connexion avec « Mot de passe oublié ? ».
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth">Aller à la connexion</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-extrabold">Nouveau mot de passe</h1>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mt-6 grid gap-4 rounded-2xl border border-border bg-card p-6 shadow-card"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="new-password">Mot de passe</Label>
          <Input
            id="new-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <Button type="submit" disabled={busy}>
          Enregistrer
        </Button>
      </form>
    </div>
  );
}
