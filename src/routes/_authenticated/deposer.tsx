import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { ProfileForm } from "@/components/profile-form";
import { SellerBadge } from "@/components/seller-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  BRANDS,
  FUELS,
  GEARBOXES,
  VEHICLE_COLORS,
  USED_BODY_TYPES,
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Déposer une annonce</h1>
      {profile.isPending ? (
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
      const { data, error } = await supabase
        .from("listings")
        .insert({
          ...parsed.data,
          images,
          user_id: profile.id,
          // The database replaces these two with the values of the seller's profile.
          seller_type: profile.account_type,
          seller_name: profile.display_name,
        })
        .select("id")
        .single();
      if (error) throw new Error("L'annonce n'a pas pu être publiée. Réessayez.");
      return data.id;
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
      toast.success("Votre annonce est en ligne.");
      void navigate({ to: "/annonces/$id", params: { id } });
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

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Le véhicule</h2>
        <div className="grid gap-1.5">
          <Label htmlFor="title">Titre de l'annonce</Label>
          <Input
            id="title"
            name="title"
            required
            minLength={5}
            maxLength={100}
            placeholder="Peugeot 208 Active, première main"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="brand">Marque</Label>
            <Select name="brand" required>
              <SelectTrigger id="brand" className="w-full">
                <SelectValue placeholder="Choisir" />
              </SelectTrigger>
              <SelectContent>
                {BRANDS.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="model">Modèle</Label>
            <Input id="model" name="model" required maxLength={60} placeholder="208" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="year">Année</Label>
            <Input
              id="year"
              name="year"
              type="number"
              required
              min={1950}
              max={2100}
              inputMode="numeric"
              placeholder="2019"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="mileage">Kilométrage (km)</Label>
            <Input
              id="mileage"
              name="mileage"
              type="number"
              required
              min={0}
              inputMode="numeric"
              placeholder="68000"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="fuel">Carburant</Label>
            <Select name="fuel" defaultValue="essence">
              <SelectTrigger id="fuel" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FUELS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gearbox">Boîte de vitesses</Label>
            <Select name="gearbox" defaultValue="manuelle">
              <SelectTrigger id="gearbox" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GEARBOXES.map((g) => (
                  <SelectItem key={g.value} value={g.value}>
                    {g.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {[
            { name: "color", label: "Couleur du véhicule", options: VEHICLE_COLORS },
            { name: "body_type", label: "Type de carrosserie", options: USED_BODY_TYPES },
          ].map(({ name, label, options }) => (
            <div key={name} className="grid gap-1.5">
              <Label htmlFor={name}>{label}</Label>
              <Select name={name}>
                <SelectTrigger id={name} className="w-full">
                  <SelectValue placeholder="Non renseigné" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          {[
            { name: "engine_cc", label: "Cylindrée (cm³)", max: 20000 },
            { name: "fiscal_hp", label: "Puissance fiscale (CV)", max: 200 },
          ].map(({ name, label, max }) => (
            <div key={name} className="grid gap-1.5">
              <Label htmlFor={name}>{label}</Label>
              <Input
                id={name}
                name={name}
                type="number"
                min={1}
                max={max}
                step={1}
                placeholder="Non renseigné"
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          La couleur, la carrosserie, la cylindrée et la puissance fiscale sont facultatives.
          Renseignez-les pour faciliter la recherche.
        </p>
        <div className="grid gap-1.5">
          <Label htmlFor="price">Prix (DT)</Label>
          <Input
            id="price"
            name="price"
            type="number"
            required
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="42500"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            rows={6}
            maxLength={3000}
            placeholder="État général, entretien, options, raison de la vente…"
          />
        </div>
      </section>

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

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Contact</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="city">Ville</Label>
            <Input id="city" name="city" required maxLength={60} defaultValue={profile.city} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="phone">Téléphone (visible sur l'annonce)</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              required
              maxLength={20}
              defaultValue={profile.phone}
            />
          </div>
        </div>
      </section>

      <Button type="submit" size="lg" variant="highlight" disabled={publish.isPending}>
        {publish.isPending ? "Publication…" : "Publier l'annonce"}
      </Button>
    </form>
  );
}
