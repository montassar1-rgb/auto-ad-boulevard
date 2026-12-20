import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { ContactFields, VehicleFields } from "@/components/listing-fields";
import { ProfileForm } from "@/components/profile-form";
import { SellerBadge } from "@/components/seller-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  MAX_PHOTOS,
  MAX_PHOTO_BYTES,
  firstError,
  listingFormSchema,
  type Profile,
} from "@/lib/listings";
import { ACCEPTED_PHOTO_TYPES, uploadListingPhotos } from "@/lib/photos";

export const Route = createFileRoute("/_authenticated/deposer")({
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Déposer une annonce</h1>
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
      ) : profile.data ? (
        <ListingForm profile={profile.data} />
      ) : (
        <>
          <p className="mt-2 mb-6 text-muted-foreground">
            Avant votre première annonce, dites-nous qui vous êtes. Ces informations apparaîtront
            sur vos annonces.
          </p>
          <ProfileForm userId={user.id} />
        </>
      )}
    </div>
  );
}

function ListingForm({ profile }: { profile: Profile }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
        toast.error(`${file.name} : format non accepté (JPG, PNG ou WebP).`);
      } else if (file.size > MAX_PHOTO_BYTES) {
        toast.error(`${file.name} dépasse 5 Mo.`);
      } else if (next.length >= MAX_PHOTOS) {
        toast.error(`${MAX_PHOTOS} photos maximum.`);
        break;
      } else {
        next.push(file);
      }
    }
    setFiles(next);
  }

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
      if (error) throw new Error("L'annonce n'a pas pu être publiée. Réessayez.");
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

      <VehicleFields />

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <div>
          <h2 className="text-lg font-bold">Photos</h2>
          <p className="text-sm text-muted-foreground">
            Jusqu'à {MAX_PHOTOS} photos (JPG, PNG ou WebP, 5 Mo max chacune). La première sert de
            photo principale.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {previews.map((src, i) => (
            <div key={src} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
              <button
                type="button"
                aria-label={`Retirer la photo ${i + 1}`}
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                className="absolute top-1 right-1 cursor-pointer rounded-full bg-foreground/80 p-1 text-background"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {files.length < MAX_PHOTOS ? (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-sm text-muted-foreground hover:border-primary hover:text-primary">
              <ImagePlus className="size-6" aria-hidden="true" />
              Ajouter
              <input
                type="file"
                multiple
                accept={ACCEPTED_PHOTO_TYPES.join(",")}
                className="sr-only"
                onChange={(e) => {
                  addFiles(e.currentTarget.files);
                  e.currentTarget.value = "";
                }}
              />
            </label>
          ) : null}
        </div>
      </section>

      <ContactFields city={profile.city} phone={profile.phone} />

      <Button type="submit" size="lg" variant="highlight" disabled={publish.isPending}>
        {publish.isPending ? "Envoi…" : "Envoyer l'annonce pour validation"}
      </Button>
    </form>
  );
}
