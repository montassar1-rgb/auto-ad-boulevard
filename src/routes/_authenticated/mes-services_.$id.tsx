import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { ServiceListingForm } from "@/components/service-listing-form";
import { isAdminQueryOptions } from "@/lib/catalog";
import { serviceQueryOptions } from "@/lib/services";

const TITLE = "Modifier mon service — Sayara";
const DESCRIPTION = "Modifiez le contenu, le lieu et les photos de votre annonce de service.";

export const Route = createFileRoute("/_authenticated/mes-services_/$id")({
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
  component: EditMyServicePage,
});

function EditMyServicePage() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const service = useQuery({ ...serviceQueryOptions(id), retry: false });
  const admin = useQuery(isAdminQueryOptions(user.id));
  const own = service.data?.user_id === user.id;
  const mayEdit = own || admin.data === true;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        to={own || !admin.data ? "/mes-services" : "/admin"}
        {...(own || !admin.data ? {} : { search: { onglet: "services" } })}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Retour
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Modifier le service</h1>
      {service.isPending || admin.isPending ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : service.isError || !service.data || !mayEdit ? (
        <p className="mt-6 text-muted-foreground">
          Cette annonce de service est introuvable ou ne vous appartient pas.
        </p>
      ) : (
        <>
          <p className="mt-3">
            <ListingStatusBadge status={service.data.status} />
          </p>
          {own ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Toute modification du contenu renvoie l'annonce en validation auprès de l'administrateur.
            </p>
          ) : null}
          <ServiceListingForm
            key={service.data.id}
            userId={user.id}
            initial={service.data}
            onSaved={(status) => {
              toast.success(
                status === "pending"
                  ? "Modifications enregistrées. L'annonce attend la validation de l'administrateur."
                  : "Modifications enregistrées.",
              );
              void navigate(own ? { to: "/mes-services" } : { to: "/admin", search: { onglet: "services" } });
            }}
          />
        </>
      )}
    </div>
  );
}
