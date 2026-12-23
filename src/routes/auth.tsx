import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/google-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

const TITLE = "Connexion ou inscription — Sayara";
const DESCRIPTION =
  "Connectez-vous ou créez votre compte particulier ou professionnel pour déposer et gérer vos annonces auto.";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  useEffect(() => {
    if (user) void navigate({ to: "/mes-annonces", replace: true });
  }, [user, navigate]);

  async function handleSignIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.code === "email_not_confirmed"
          ? "Confirmez d'abord votre adresse e-mail grâce au lien reçu."
          : "E-mail ou mot de passe incorrect.",
      );
    }
  }

  async function handleSignUp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (password.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.code === "weak_password"
          ? "Ce mot de passe est trop simple ou déjà compromis. Choisissez-en un autre."
          : "L'inscription a échoué. Vérifiez votre e-mail et réessayez.",
      );
      return;
    }
    if (!data.session) setConfirmEmail(email);
  }

  async function handleForgot(email: string) {
    if (!email) {
      toast.error("Saisissez d'abord votre e-mail.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error("L'envoi a échoué. Réessayez dans un instant.");
    else toast.success("Si un compte existe, un e-mail de réinitialisation vient d'être envoyé.");
  }

  if (confirmEmail) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <MailCheck className="mx-auto size-12 text-primary" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold">Vérifiez votre boîte mail</h1>
        <p className="mt-2 text-muted-foreground">
          Un lien de confirmation a été envoyé à <strong>{confirmEmail}</strong>. Cliquez dessus
          pour activer votre compte, puis déposez votre première annonce.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/">Retour à l'accueil</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-extrabold">Votre compte vendeur</h1>
      <p className="mt-2 text-muted-foreground">
        Particulier ou professionnel : connectez-vous pour déposer et gérer vos annonces.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-card">
        <GoogleButton />
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> ou par e-mail{" "}
          <span className="h-px flex-1 bg-border" />
        </div>

        <Tabs defaultValue="connexion">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connexion">Connexion</TabsTrigger>
            <TabsTrigger value="inscription">Inscription</TabsTrigger>
          </TabsList>
          <TabsContent value="connexion">
            <form onSubmit={(e) => void handleSignIn(e)} className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="login-email">E-mail</Label>
                <Input id="login-email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="login-password">Mot de passe</Label>
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </div>
              <Button type="submit" disabled={busy}>
                Se connecter
              </Button>
              <button
                type="button"
                className="cursor-pointer text-sm text-primary hover:underline"
                onClick={(e) => {
                  const email = new FormData(e.currentTarget.form ?? undefined).get("email");
                  void handleForgot(String(email ?? "").trim());
                }}
              >
                Mot de passe oublié ?
              </button>
            </form>
          </TabsContent>
          <TabsContent value="inscription">
            <form onSubmit={(e) => void handleSignUp(e)} className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="signup-email">E-mail</Label>
                <Input id="signup-email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="signup-password">Mot de passe</Label>
                <Input
                  id="signup-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <p className="text-xs text-muted-foreground">8 caractères minimum.</p>
              </div>
              <Button type="submit" disabled={busy}>
                Créer mon compte
              </Button>
              <p className="text-xs text-muted-foreground">
                Vous pourrez choisir « Professionnel » juste après l’inscription. Votre compte
                restera en attente de validation par l’administrateur.
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
