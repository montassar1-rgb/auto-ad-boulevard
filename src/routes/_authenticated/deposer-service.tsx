import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { isAdminQueryOptions } from "@/lib/catalog";
import { ProfileForm } from "@/components/profile-form";
import { ServiceListingForm } from "@/components/service-listing-form";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { isServiceAccount, type Profile } from "@/lib/listings";

const TITLE = "Déposer une annonce de service auto — Sayara";
const DESCRIPTION =
  "Publiez gratuitement votre service automobile : garage, lavage, pneus, carrosserie, pièces, import, assurance ou location.";

export const Route = createFileRoute("/_authenticated/deposer-service")({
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
  component: PostServicePage,
});

function PostServicePage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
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

  const admin = useQuery(isAdminQueryOptions(user.id));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Déposer une annonce de service</h1>
      <p className="mt-2 text-muted-foreground">
        Pour vendre une voiture, utilisez plutôt{" "}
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
      ) : profile.data && !isServiceAccount(profile.data.account_type) && !admin.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Compte Services auto requis</h2>
          <p className="mt-2 text-muted-foreground">
            Votre compte est un compte vendeur de voitures. Les annonces de services sont réservées
            aux comptes Services auto, indépendants : créez-en un avec une autre adresse e-mail, en
            choisissant « Particulier » ou « Professionnel ».
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/services" search={{}}>Voir les services auto</Link>
          </Button>
        </div>
      ) : profile.data ? (
        <ServiceListingForm
          userId={user.id}
          defaults={{ city: profile.data.city, phone: profile.data.phone }}
          onSaved={() => {
            toast.success(
              "Annonce de service envoyée. Elle sera visible dès sa validation par l'administrateur.",
            );
            void navigate({ to: "/mes-services" });
          }}
        />
      ) : (
        <>
          <p className="mt-4 mb-6 text-muted-foreground">
            Créez votre compte Services auto : choisissez « Particulier » ou « Professionnel ». Votre
            nom apparaîtra sur vos annonces.
          </p>
          <ProfileForm userId={user.id} kind="services" />
        </>
      )}
    </div>
  );
}
