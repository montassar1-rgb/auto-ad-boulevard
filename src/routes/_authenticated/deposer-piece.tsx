import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PartListingForm } from "@/components/part-listing-form";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { isAdminQueryOptions } from "@/lib/catalog";
import { sellerNeedsProfessionalApproval, type Profile } from "@/lib/listings";

const TITLE = "Vendre une pièce détachée — Sayara";
const DESCRIPTION =
  "Déposez gratuitement une annonce de pièce auto neuve ou d'occasion, en tant que particulier ou professionnel.";

export const Route = createFileRoute("/_authenticated/deposer-piece")({
  staticData: { sitemap: false },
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
  component: PostPartPage,
});

function PostPartPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const profile = useQuery({
    queryKey: ["profile", user.id],
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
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
  const admin = useQuery(isAdminQueryOptions(user.id));
  const needsApproval =
    profile.data?.account_type === "garage" || profile.data?.account_type === "export";
  const approved = useQuery({
    queryKey: ["profile", user.id, "approved"],
    enabled: needsApproval,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("approved_professionals")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Vendre une pièce détachée</h1>
      <p className="mt-2 text-muted-foreground">
        Pièce neuve ou d'occasion : votre annonce est gratuite et publiée après validation. Pour
        vendre une voiture, utilisez plutôt{" "}
        <Link to="/deposer" className="font-medium text-primary hover:underline">
          le dépôt d'annonce de voiture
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
      ) : profile.isPending || suspended.isPending || admin.isPending ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : profile.isError ? (
        <p className="mt-6 text-muted-foreground">
          Votre profil n'a pas pu être chargé. Rechargez la page pour réessayer.
        </p>
      ) : needsApproval && !admin.data && approved.isPending ? (
        <p className="mt-6 text-muted-foreground">Vérification de votre approbation…</p>
      ) : profile.data &&
        !admin.data &&
        sellerNeedsProfessionalApproval(profile.data.account_type, approved.data === true) ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Compte professionnel en attente de validation</h2>
          <p className="mt-2 text-muted-foreground">
            Votre demande a été enregistrée. L’administrateur doit l’approuver avant votre première
            annonce. Vous pouvez déjà compléter votre fiche.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/mon-compte">Compléter ma fiche</Link>
          </Button>
        </div>
      ) : profile.data ? (
        <PartListingForm
          userId={user.id}
          defaults={{ city: profile.data.city, phone: profile.data.phone }}
          onSaved={(status) => {
            toast.success(
              status === "active"
                ? "Annonce publiée."
                : "Annonce envoyée. Elle sera visible dès sa validation par l'administrateur.",
            );
            void navigate({ to: "/mes-pieces" });
          }}
        />
      ) : (
        <>
          <p className="mt-4 mb-6 text-muted-foreground">
            Avant votre première annonce, dites-nous qui vous êtes : « Particulier » ou
            « Professionnel ». Votre nom apparaîtra sur vos annonces.
          </p>
          <ProfileForm userId={user.id} kind="vehicules" />
        </>
      )}
    </div>
  );
}
