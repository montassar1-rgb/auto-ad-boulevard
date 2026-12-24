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
      { title: "New password — Sayara" },
      {
        name: "description",
        content: "Choose a new password for your Sayara account.",
      },
      { property: "og:title", content: "New password — Sayara" },
      {
        property: "og:description",
        content: "Choose a new password for your Sayara account.",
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
      toast.error("Your password must contain at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("Your password could not be changed. Request a new link and try again.");
      return;
    }
    toast.success("Password changed.");
    void navigate({ to: "/mes-annonces", replace: true });
  }

  if (!isRecovery) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Invalid or expired link</h1>
        <p className="mt-2 text-muted-foreground">
          Request a new link from the sign-in page using “Forgot password?”.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth">Go to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-extrabold">New password</h1>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mt-6 grid gap-4 rounded-2xl border border-border bg-card p-6 shadow-card"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="new-password">Password</Label>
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
          Save
        </Button>
      </form>
    </div>
  );
}
