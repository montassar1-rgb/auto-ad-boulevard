import { countryLabel } from "@/lib/export-countries";
import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ProfessionalProfileForm } from "@/components/professional-profile-form";
import { ProfileForm } from "@/components/profile-form";
import { SellerBadge } from "@/components/seller-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { accountDetailsSchema, emailChangeSchema, passwordChangeSchema } from "@/lib/account";
import { firstError, type Profile } from "@/lib/listings";

const TITLE = "My account — Sayara";
const DESCRIPTION =
  "Update your name, phone, email address and password.";

export const Route = createFileRoute("/_authenticated/mon-compte")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

const card = "grid gap-4 rounded-2xl border border-border bg-card p-6";

function AccountPage() {
  const { user } = Route.useRouteContext();
  const profile = useQuery({
    queryKey: ["profile", user.id],
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });
  // Accounts opened with Google have no password here: their e-mail and password belong to Google.
  const hasPassword = useQuery({
    queryKey: ["account-has-password", user.id],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw new Error(error.message);
      return (data.user.identities ?? []).some((i) => i.provider === "email");
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">My account</h1>
      <div className="mt-6 grid gap-6">
        {profile.isPending ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : profile.isError ? (
          <p className="text-muted-foreground">
            Your profile could not be loaded. Reload the page to try again.
          </p>
        ) : profile.data ? (
          <>
            <DetailsForm profile={profile.data} />
            {profile.data.account_type === "garage" ? (
              <ProfessionalProfileForm key={profile.data.logo_path} profile={profile.data} />
            ) : null}
          </>
        ) : (
          <div>
            <p className="mb-4 text-muted-foreground">
              Tell us about yourself. This information will appear on your listings.
            </p>
            <ProfileForm userId={user.id} />
          </div>
        )}

        {hasPassword.isPending ? null : hasPassword.data ? (
          <>
            <EmailForm email={user.email} />
            <PasswordForm email={user.email} />
          </>
        ) : (
          <section className={card}>
            <h2 className="text-lg font-bold">Email address and password</h2>
            <p className="text-sm text-muted-foreground">
              You sign in with Google ({user.email}). Change your email and password in your Google account.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

function DetailsForm({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = accountDetailsSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { data, error } = await supabase
        .from("profiles")
        .update(parsed.data)
        .eq("id", profile.id)
        .select("id");
      if (error || data.length === 0)
        throw new Error("Your details could not be saved. Try again.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", profile.id] });
      // The seller name shown on the listings follows the profile.
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["professionals"] });
      toast.success("Details saved.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
      className={card}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">My details</h2>
        <SellerBadge type={profile.account_type} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="display_name">
          {profile.account_type === "particulier" ? "Full name" : "Business name"}
        </Label>
        <Input
          id="display_name"
          name="display_name"
          required
          maxLength={80}
          autoComplete="name"
          defaultValue={profile.display_name}
        />
        <p className="text-sm text-muted-foreground">This name appears on your listings.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="account-phone">Phone</Label>
          <Input
            id="account-phone"
            name="phone"
            type="tel"
            required
            maxLength={20}
            autoComplete="tel"
            defaultValue={profile.phone}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="account-city">City</Label>
          {profile.account_type === "export" ? (
            <Input
              id="account-city"
              name="city"
              required
              minLength={2}
              maxLength={60}
              defaultValue={profile.city}
            />
          ) : (
            <CitySelect id="account-city" required defaultValue={profile.city} />
          )}
        </div>
      </div>
      {profile.country ? (
        <p className="text-sm text-muted-foreground">
          Shipping country: <span className="font-semibold text-foreground">{countryLabel(profile.country ?? "")}</span>
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Your phone and city are suggested for future listings; change an existing listing’s details on that listing.
      </p>
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save my details"}
      </Button>
    </form>
  );
}

function EmailForm({ email }: { email: string }) {
  const [pending, setPending] = useState<string | null>(null);
  const change = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const parsed = emailChangeSchema.safeParse(Object.fromEntries(new FormData(form)));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const next = parsed.data.email;
      if (next === email.toLowerCase()) throw new Error("This is already your email address.");
      const { data, error } = await supabase.auth.updateUser(
        { email: next },
        { emailRedirectTo: window.location.origin },
      );
      if (error) {
        throw new Error(
          error.code === "email_exists"
            ? "This email address is already used by another account."
            : error.code === "over_email_send_rate_limit"
              ? "Too many requests. Wait a few minutes before trying again."
              : "Your email address could not be updated. Try again.",
        );
      }
      form.reset();
      return { next, done: data.user.email?.toLowerCase() === next };
    },
    onSuccess: ({ next, done }) => {
      setPending(done ? null : next);
      toast.success(done ? "Email address updated." : "Confirmation email sent.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        change.mutate(e.currentTarget);
      }}
      className={card}
    >
      <div>
        <h2 className="text-lg font-bold">Email address</h2>
        <p className="text-sm text-muted-foreground">
          Current address: <span className="font-semibold text-foreground">{email}</span>
        </p>
      </div>
      {pending ? (
        <p role="status" className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">
          A confirmation email has been sent to {pending}. Open the link to confirm the change; until then, your current address remains unchanged.
        </p>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="new-email">New email address</Label>
        <Input
          id="new-email"
          name="email"
          type="email"
          required
          maxLength={255}
          autoComplete="email"
        />
      </div>
      <Button type="submit" className="justify-self-start" disabled={change.isPending}>
        {change.isPending ? "Sending…" : "Change my email address"}
      </Button>
    </form>
  );
}

function PasswordForm({ email }: { email: string }) {
  const change = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const parsed = passwordChangeSchema.safeParse(Object.fromEntries(new FormData(form)));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      // The current password is checked first, so an unattended session cannot change it.
      const check = await supabase.auth.signInWithPassword({
        email,
        password: parsed.data.current,
      });
      if (check.error) throw new Error("The current password is incorrect.");
      const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
      if (error) {
        throw new Error(
          error.code === "weak_password"
            ? "This password is too easy to guess. Choose another one."
            : "Your password could not be changed. Try again.",
        );
      }
      form.reset();
    },
    onSuccess: () => toast.success("Password changed."),
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        change.mutate(e.currentTarget);
      }}
      className={card}
    >
      <h2 className="text-lg font-bold">Password</h2>
      <div className="grid gap-1.5">
        <Label htmlFor="current-password">Current password</Label>
        <Input
          id="current-password"
          name="current"
          type="password"
          required
          autoComplete="current-password"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="account-new-password">New password</Label>
          <Input
            id="account-new-password"
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            name="confirm"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">At least 8 characters.</p>
      <Button type="submit" className="justify-self-start" disabled={change.isPending}>
        {change.isPending ? "Saving…" : "Change my password"}
      </Button>
    </form>
  );
}
