import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ContactFields, VehicleFields } from "@/components/listing-fields";
import { ListingPhotoPicker } from "@/components/listing-photo-picker";
import { ProfileForm } from "@/components/profile-form";
import { SellerBadge } from "@/components/seller-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { firstError, listingFormSchema, sellerNeedsProfessionalApproval, type Profile, isServiceAccount } from "@/lib/listings";
import { removeStoredPhotos, uploadListingPhotos } from "@/lib/photos";

export const Route = createFileRoute("/_authenticated/deposer")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Déposer une annonce — Sayara" },
      {
        name: "description",
        content:
          "Publiez gratuitement votre annonce de voiture, en tant que particulier ou professionnel.",
      },
      { property: "og:title", content: "Déposer une annonce — Sayara" },
      {
        property: "og:description",
        content:
          "Publiez gratuitement votre annonce de voiture, en tant que particulier ou professionnel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PostListingPage,
});

function PostListingPage() {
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

  const suspended = useQuery({
    queryKey: ["suspended", user.id],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase
        .from("suspended_accounts")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
    },
  });

  const needsApproval =
    profile.data?.account_type === "garage" || profile.data?.account_type === "export";
  const approved = useQuery({
    queryKey: ["profile", user.id, "approved"],
    enabled: needsApproval,
    queryFn: async () => {
      const { data, error } = await supabase.from("approved_professionals")
        .select("user_id").eq("user_id", user.id).maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Déposer une annonce</h1>
      <p className="mt-2 text-muted-foreground">
        Vous proposez un service automobile (garage, lavage, pneus, location…) ?{" "}
        <Link to="/deposer-service" className="font-medium text-primary hover:underline">
          Déposez une annonce de service
        </Link>
        . Vous vendez une pièce ?{" "}
        <Link to="/deposer-piece" className="font-medium text-primary hover:underline">
          Déposez une annonce de pièce détachée
        </Link>
        .
      </p>
      {suspended.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Compte suspendu</h2>
          <p className="mt-2 text-muted-foreground">
            Votre compte a été suspendu par l'administrateur du site. Vous ne pouvez plus publier
            d'annonce et vos annonces en ligne sont masquées.
          </p>
        </div>
      ) : profile.isPending ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : profile.isError ? (
        <p className="mt-6 text-muted-foreground">
          Votre profil n'a pas pu être chargé. Rechargez la page pour réessayer.
        </p>
      ) : isServiceAccount(profile.data?.account_type) ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Compte Services auto</h2>
          <p className="mt-2 text-muted-foreground">
            Votre compte sert à proposer des services automobiles. Pour vendre une voiture, créez
            un compte vendeur avec une autre adresse e-mail.
          </p>
          <Button asChild className="mt-4">
            <Link to="/deposer-service">Déposer une annonce de service</Link>
          </Button>
        </div>
      ) : needsApproval && approved.isPending ? (
        <p className="mt-6 text-muted-foreground">Vérification de votre approbation…</p>
      ) : needsApproval && approved.isError ? (
        <p className="mt-6 text-muted-foreground">Votre approbation n’a pas pu être vérifiée. Rechargez la page pour réessayer.</p>
      ) : profile.data && sellerNeedsProfessionalApproval(profile.data.account_type, approved.data === true) ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Compte professionnel en attente de validation</h2>
          <p className="mt-2 text-muted-foreground">
            Votre demande a été enregistrée. L’administrateur doit l’approuver avant votre première
            annonce
            {profile.data.account_type === "garage" ? " et votre apparition dans Showrooms" : ""}. Vous
            pouvez déjà compléter votre fiche.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/mon-compte">Compléter ma fiche</Link>
          </Button>
        </div>
      ) : profile.data ? (
        <ListingForm profile={profile.data} />
      ) : (
        <>
          <p className="mt-2 mb-6 text-muted-foreground">
            Avant votre première annonce, dites-nous qui vous êtes. Ces informations apparaîtront
            sur vos annonces.
          </p>
          <ProfileForm userId={user.id} kind="vehicules" />
        </>
      )}
    </div>
  );
}

function ListingForm({ profile }: { profile: Profile }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const publish = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = listingFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const images = await uploadListingPhotos(profile.id, files);
      const { error } = await supabase.from("listings").insert({
        ...parsed.data,
        images,
        user_id: profile.id,
        // The database replaces these two with the values of the seller's profile.
        seller_type: profile.account_type,
        seller_name: profile.display_name,
      });
      if (error) {
        // The photos belong to no listing: they are withdrawn straight away.
        await removeStoredPhotos(images).catch(() => undefined);
        throw new Error("L'annonce n'a pas pu être publiée. Réessayez.");
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      toast.success("Annonce envoyée. Elle sera visible dès sa validation par l'administrateur.");
      void navigate({ to: "/mes-annonces" });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        publish.mutate(new FormData(e.currentTarget));
      }}
      className="mt-6 grid gap-6"
    >
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        Publiée en tant que <SellerBadge type={profile.account_type} />
        <span className="font-semibold text-foreground">{profile.display_name}</span>
      </p>

      <VehicleFields exportSeller={profile.account_type === "export"} />

      <ListingPhotoPicker files={files} onFilesChange={setFiles} />

      <ContactFields
        city={profile.city}
        phone={profile.phone}
        freeCity={profile.account_type === "export"}
      />

      <Button type="submit" size="lg" variant="highlight" disabled={publish.isPending}>
        {publish.isPending ? "Envoi…" : "Envoyer l'annonce pour validation"}
      </Button>
    </form>
  );
}
