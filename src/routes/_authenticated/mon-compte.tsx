import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ProfessionalProfileForm } from "@/components/professional-profile-form";
import { ProfileForm } from "@/components/profile-form";
import { ServiceProviderForm } from "@/components/service-provider-form";
import { SellerBadge } from "@/components/seller-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { accountDetailsSchema, emailChangeSchema, passwordChangeSchema } from "@/lib/account";
import { firstError, type Profile } from "@/lib/listings";

const TITLE = "Mon compte — Sayara";
const DESCRIPTION =
  "Modifiez votre nom, votre téléphone, votre adresse e-mail et votre mot de passe.";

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
      <h1 className="text-3xl font-extrabold sm:text-4xl">Mon compte</h1>
      <div className="mt-6 grid gap-6">
        {profile.isPending ? (
          <p className="text-muted-foreground">Chargement…</p>
        ) : profile.isError ? (
          <p className="text-muted-foreground">
            Votre profil n'a pas pu être chargé. Rechargez la page pour réessayer.
          </p>
        ) : profile.data ? (
          <>
            <DetailsForm profile={profile.data} />
            {profile.data.account_type === "garage" ? (
              <ProfessionalProfileForm key={profile.data.logo_path} profile={profile.data} />
            ) : null}
            {profile.data.account_type === "service_pro" ? (
              <ServiceProviderForm key={profile.data.logo_path} profile={profile.data} />
            ) : null}
          </>
        ) : (
          <div>
            <p className="mb-4 text-muted-foreground">
              Dites-nous qui vous êtes. Ces informations apparaîtront sur vos annonces.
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
            <h2 className="text-lg font-bold">Adresse e-mail et mot de passe</h2>
            <p className="text-sm text-muted-foreground">
              Vous vous connectez avec Google ({user.email}). Votre adresse e-mail et votre mot de
              passe se modifient depuis votre compte Google.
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
        throw new Error("Vos informations n'ont pas pu être enregistrées. Réessayez.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", profile.id] });
      // The seller name shown on the listings follows the profile.
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["professionals"] });
      toast.success("Informations enregistrées.");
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
        <h2 className="text-lg font-bold">Mes informations</h2>
        <SellerBadge type={profile.account_type} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="display_name">
          {profile.account_type === "particulier" || profile.account_type === "service_particulier"
            ? "Nom et prénom"
            : "Nom de l’entreprise"}
        </Label>
        <Input
          id="display_name"
          name="display_name"
          required
          maxLength={80}
          autoComplete="name"
          defaultValue={profile.display_name}
        />
        <p className="text-sm text-muted-foreground">Ce nom est affiché sur vos annonces.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="account-phone">Téléphone</Label>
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
          <Label htmlFor="account-city">Ville</Label>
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
          Pays d’expédition : <span className="font-semibold text-foreground">{profile.country}</span>
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Le téléphone et la ville sont proposés par défaut sur vos prochaines annonces ; ceux d'une
        annonce déjà déposée se modifient sur l'annonce.
      </p>
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Enregistrement…" : "Enregistrer mes informations"}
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
      if (next === email.toLowerCase()) throw new Error("C'est déjà votre adresse e-mail.");
      const { data, error } = await supabase.auth.updateUser(
        { email: next },
        { emailRedirectTo: window.location.origin },
      );
      if (error) {
        throw new Error(
          error.code === "email_exists"
            ? "Cette adresse e-mail est déjà utilisée par un autre compte."
            : error.code === "over_email_send_rate_limit"
              ? "Trop de demandes. Patientez quelques minutes avant de réessayer."
              : "L'adresse e-mail n'a pas pu être modifiée. Réessayez.",
        );
      }
      form.reset();
      return { next, done: data.user.email?.toLowerCase() === next };
    },
    onSuccess: ({ next, done }) => {
      setPending(done ? null : next);
      toast.success(done ? "Adresse e-mail modifiée." : "E-mail de confirmation envoyé.");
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
        <h2 className="text-lg font-bold">Adresse e-mail</h2>
        <p className="text-sm text-muted-foreground">
          Adresse actuelle : <span className="font-semibold text-foreground">{email}</span>
        </p>
      </div>
      {pending ? (
        <p role="status" className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">
          Un e-mail de confirmation a été envoyé à {pending}. Ouvrez le lien qu'il contient pour
          valider le changement ; d'ici là, votre adresse actuelle reste en place.
        </p>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="new-email">Nouvelle adresse e-mail</Label>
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
        {change.isPending ? "Envoi…" : "Modifier mon adresse e-mail"}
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
      if (check.error) throw new Error("Le mot de passe actuel est incorrect.");
      const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
      if (error) {
        throw new Error(
          error.code === "weak_password"
            ? "Ce mot de passe est trop facile à deviner. Choisissez-en un autre."
            : "Le mot de passe n'a pas pu être modifié. Réessayez.",
        );
      }
      form.reset();
    },
    onSuccess: () => toast.success("Mot de passe modifié."),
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
      <h2 className="text-lg font-bold">Mot de passe</h2>
      <div className="grid gap-1.5">
        <Label htmlFor="current-password">Mot de passe actuel</Label>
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
          <Label htmlFor="account-new-password">Nouveau mot de passe</Label>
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
          <Label htmlFor="confirm-password">Confirmer le nouveau mot de passe</Label>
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
      <p className="text-sm text-muted-foreground">8 caractères au minimum.</p>
      <Button type="submit" className="justify-self-start" disabled={change.isPending}>
        {change.isPending ? "Enregistrement…" : "Modifier mon mot de passe"}
      </Button>
    </form>
  );
}
