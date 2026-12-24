import { seoHead } from "@/lib/seo";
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

const TITLE = "Sign in or sign up — Sayara";
const DESCRIPTION =
  "Sign in or create a private or professional seller account to post and manage car listings.";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => seoHead({ title: TITLE, description: DESCRIPTION, path: "/auth", noindex: true }),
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
          ? "First confirm your email address using the link you received."
          : "Incorrect email or password.",
      );
    }
  }

  async function handleSignUp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (password.length < 8) {
      toast.error("Your password must contain at least 8 characters.");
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
          ? "This password is too weak or has been compromised. Choose another one."
          : "Sign-up failed. Check your email and try again.",
      );
      return;
    }
    if (!data.session) setConfirmEmail(email);
  }

  async function handleForgot(email: string) {
    if (!email) {
      toast.error("Enter your email first.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error("Sending failed. Please try again shortly.");
    else toast.success("If an account exists, a password reset email has been sent.");
  }

  if (confirmEmail) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <MailCheck className="mx-auto size-12 text-primary" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold">Check your inbox</h1>
        <p className="mt-2 text-muted-foreground">
          A confirmation link has been sent to <strong>{confirmEmail}</strong>. Click it to activate your account, then post your first listing.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-extrabold">Your seller account</h1>
      <p className="mt-2 text-muted-foreground">
        Private or professional seller: sign in to post and manage your listings.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-card">
        <GoogleButton />
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or with email{" "}
          <span className="h-px flex-1 bg-border" />
        </div>

        <Tabs defaultValue="connexion">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connexion">Sign in</TabsTrigger>
            <TabsTrigger value="inscription">Sign up</TabsTrigger>
          </TabsList>
          <TabsContent value="connexion">
            <form onSubmit={(e) => void handleSignIn(e)} className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input id="login-email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </div>
              <Button type="submit" disabled={busy}>
                Sign in
              </Button>
              <button
                type="button"
                className="cursor-pointer text-sm text-primary hover:underline"
                onClick={(e) => {
                  const email = new FormData(e.currentTarget.form ?? undefined).get("email");
                  void handleForgot(String(email ?? "").trim());
                }}
              >
                Forgot password?
              </button>
            </form>
          </TabsContent>
          <TabsContent value="inscription">
            <form onSubmit={(e) => void handleSignUp(e)} className="mt-4 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <Input id="signup-email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <p className="text-xs text-muted-foreground">At least 8 characters.</p>
              </div>
              <Button type="submit" disabled={busy}>
                Create my account
              </Button>
              <p className="text-xs text-muted-foreground">
                You can choose “Professional” after signing up. Your account will remain pending administrator approval.
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
