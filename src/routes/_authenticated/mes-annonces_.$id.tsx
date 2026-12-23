import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ContactFields, VehicleFields } from "@/components/listing-fields";
import { ListingPhotoPicker } from "@/components/listing-photo-picker";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  firstError,
  listingFormSchema,
  listingQueryOptions,
  sellerPhoneQueryOptions,
  type Listing,
} from "@/lib/listings";
import { removeStoredPhotos, uploadListingPhotos } from "@/lib/photos";

const TITLE = "Modifier mon annonce — Sayara";
const DESCRIPTION = "Modifiez le contenu, le prix et les photos de votre annonce.";

export const Route = createFileRoute("/_authenticated/mes-annonces_/$id")({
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
  component: EditMyListingPage,
});

function EditMyListingPage() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const listing = useQuery({ ...listingQueryOptions(id), retry: false });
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        to="/mes-annonces"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Retour à mes annonces
      </Link>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Modifier mon annonce</h1>
      {listing.isPending || suspended.isPending ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : listing.isError || listing.data.user_id !== user.id ? (
        <p className="mt-6 text-muted-foreground">Cette annonce est introuvable.</p>
      ) : suspended.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Compte suspendu</h2>
          <p className="mt-2 text-muted-foreground">
            Votre compte a été suspendu par l'administrateur du site. Vous ne pouvez plus modifier
            vos annonces.
          </p>
        </div>
      ) : (
        <EditForm key={listing.data.id} listing={listing.data} />
      )}
    </div>
  );
}

function EditForm({ listing }: { listing: Listing }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // A hidden number is not kept on the listing: the seller's account number is proposed instead.
  const sellerPhone = useQuery({
    ...sellerPhoneQueryOptions(listing.user_id),
    enabled: listing.phone === "",
  });
  const [kept, setKept] = useState(listing.images);
  const [files, setFiles] = useState<File[]>([]);

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = listingFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const uploaded = await uploadListingPhotos(listing.user_id, files);
      const { data, error } = await supabase
        .from("listings")
        .update({ ...parsed.data, images: [...kept, ...uploaded] })
        .eq("id", listing.id)
        .select("status");
      const saved = data?.[0];
      if (error || !saved) {
        // The new files belong to no listing: they are withdrawn straight away.
        await removeStoredPhotos(uploaded).catch(() => undefined);
        throw new Error("L'enregistrement a échoué. Réessayez.");
      }
      // Removed photos are deleted once the listing no longer shows them.
      // The listing is saved by now, so a failed clean-up must not report the save as failed.
      await removeStoredPhotos(listing.images.filter((url) => !kept.includes(url))).catch(
        () => undefined,
      );
      return saved.status;
    },
    onSuccess: async (status) => {
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      toast.success(
        status === "pending"
          ? "Modifications enregistrées. L'annonce sera visible dès sa validation par l'administrateur."
          : "Modifications enregistrées.",
      );
      void navigate({ to: "/mes-annonces" });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
      className="mt-6 grid gap-6"
    >
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <ListingStatusBadge status={listing.status} />
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          Toute modification est vérifiée par l'administrateur : après l'enregistrement, l'annonce
          repasse en attente et n'est plus visible sur le site jusqu'à sa validation.
        </p>
      </div>

      <VehicleFields defaults={listing} />
      <ListingPhotoPicker
        kept={kept}
        onKeptChange={setKept}
        files={files}
        onFilesChange={setFiles}
      />
      <ContactFields
        key={sellerPhone.data ?? ""}
        city={listing.city}
        delegation={listing.delegation}
        phone={listing.phone || sellerPhone.data || ""}
        phoneVisible={listing.phone_visible}
        freeCity={listing.seller_type === "export"}
      />

      <Button type="submit" size="lg" variant="highlight" disabled={save.isPending}>
        {save.isPending ? "Enregistrement…" : "Enregistrer les modifications"}
      </Button>
    </form>
  );
}
