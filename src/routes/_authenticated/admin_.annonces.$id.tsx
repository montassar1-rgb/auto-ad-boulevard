import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, X } from "lucide-react";
import { toast } from "sonner";
import { ContactFields, VehicleFields } from "@/components/listing-fields";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { isAdminQueryOptions } from "@/lib/catalog";
import {
  ACCOUNT_TYPES,
  LISTING_STATUSES,
  firstError,
  listingFormSchema,
  listingQueryOptions,
  adminSellerPhoneQueryOptions,
  optionLabel,
  type Listing,
} from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";

const TITLE = "Modifier une annonce — Sayara";
const DESCRIPTION = "Modifiez ou validez une annonce de voiture d'occasion.";

export const Route = createFileRoute("/_authenticated/admin_/annonces/$id")({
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
  component: EditListingPage,
});

function EditListingPage() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const admin = useQuery(isAdminQueryOptions(user.id));
  const listing = useQuery({ ...listingQueryOptions(id), retry: false });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        to="/admin"
        search={{ onglet: "annonces" }}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Retour à la gestion
      </Link>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Modifier l'annonce</h1>
      {admin.isPending || listing.isPending ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : !admin.data ? (
        <p className="mt-6 text-muted-foreground">
          Cette page est réservée à l'administrateur du site.
        </p>
      ) : listing.isError ? (
        <p className="mt-6 text-muted-foreground">Cette annonce est introuvable.</p>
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
    ...adminSellerPhoneQueryOptions(listing.user_id),
    enabled: listing.phone === "",
  });
  const [images, setImages] = useState(listing.images);

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = listingFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const status = String(form.get("status") ?? "");
      if (!LISTING_STATUSES.some((o) => o.value === status))
        throw new Error("Choisissez l'état de l'annonce.");
      const { data, error } = await supabase
        .from("listings")
        .update({ ...parsed.data, images, status })
        .eq("id", listing.id)
        .select("id");
      if (error || data.length === 0) throw new Error("L'enregistrement a échoué. Réessayez.");
      // Removed photos are deleted once the listing no longer shows them.
      await removeStoredPhotos(listing.images.filter((url) => !images.includes(url)));
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      toast.success("Annonce enregistrée.");
      void navigate({ to: "/admin", search: { onglet: "annonces" } });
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
      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Validation</h2>
        <p className="text-sm text-muted-foreground">
          Vendeur : <span className="font-semibold text-foreground">{listing.seller_name}</span> (
          {optionLabel(ACCOUNT_TYPES, listing.seller_type).toLowerCase()})
        </p>
        <div className="grid gap-1.5">
          <Label htmlFor="status">État de l'annonce</Label>
          <Select name="status" defaultValue={listing.status}>
            <SelectTrigger id="status" className="w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LISTING_STATUSES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <VehicleFields defaults={listing} />

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Photos</h2>
        {images.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cette annonce n'a pas de photo.</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((src, i) => (
              <div key={src} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  aria-label={`Retirer la photo ${i + 1}`}
                  onClick={() => setImages(images.filter((url) => url !== src))}
                  className="absolute top-1 right-1 cursor-pointer rounded-full bg-foreground/80 p-1 text-background"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <ContactFields
        key={sellerPhone.data ?? ""}
        city={listing.city}
        delegation={listing.delegation}
        phone={listing.phone || sellerPhone.data || ""}
        phoneVisible={listing.phone_visible}
        freeCity={listing.seller_type === "export"}
      />

      <Button type="submit" size="lg" disabled={save.isPending}>
        {save.isPending ? "Enregistrement…" : "Enregistrer l'annonce"}
      </Button>
    </form>
  );
}
