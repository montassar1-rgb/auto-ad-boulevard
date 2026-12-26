import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CitySelect } from "@/components/city-select";
import { DelegationSelect } from "@/components/delegation-select";
import { ListingPhotoPicker } from "@/components/listing-photo-picker";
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
import { firstError } from "@/lib/listings";
import { removeStoredPhotos, uploadListingPhotos } from "@/lib/photos";
import {
  serviceCategoriesQueryOptions,
  serviceFormSchema,
  type ServiceListing,
} from "@/lib/services";

type Props = {
  /** The signed-in member: new photos are stored in this member's folder. */
  userId: string;
  /** Values proposed on a new ad, taken from the member's profile. */
  defaults?: { city: string; phone: string };
  /** The ad being edited; omitted when a new ad is written. */
  initial?: ServiceListing;
  onSaved: (status: string) => void;
};

/** The form of a service ad, shared by the deposit page and the edit page. */
export function ServiceListingForm({ userId, defaults, initial, onSaved }: Props) {
  const queryClient = useQueryClient();
  const categories = useQuery(serviceCategoriesQueryOptions);
  const initialCity = initial?.city ?? defaults?.city ?? "";
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(initial?.category ?? "");
  const [kept, setKept] = useState<string[]>(initial?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = serviceFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      if (!categories.data?.some((c) => c.value === parsed.data.category)) {
        throw new Error("Cette catégorie n'existe plus. Choisissez-en une autre.");
      }
      const uploaded = await uploadListingPhotos(userId, files);
      const values = { ...parsed.data, images: [...kept, ...uploaded] };
      const result = initial
        ? await supabase
            .from("service_listings")
            .update(values)
            .eq("id", initial.id)
            .select("status")
            .maybeSingle()
        : await supabase
            .from("service_listings")
            // The database replaces the author with the signed-in member.
            .insert({ ...values, user_id: userId })
            .select("status")
            .maybeSingle();
      if (result.error || !result.data) {
        // The new photos belong to no ad: they are withdrawn straight away.
        await removeStoredPhotos(uploaded).catch(() => undefined);
        throw new Error("L'annonce de service n'a pas pu être enregistrée. Réessayez.");
      }
      const dropped = (initial?.images ?? []).filter((url) => !kept.includes(url));
      // The ad is saved; a file that could not be withdrawn does not undo it.
      await removeStoredPhotos(dropped).catch(() => undefined);
      return result.data.status;
    },
    onSuccess: async (status) => {
      await queryClient.invalidateQueries({ queryKey: ["services"] });
      await queryClient.invalidateQueries({ queryKey: ["my-services"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
      onSaved(status);
    },
    onError: (e) => toast.error(e.message),
  });

  if (categories.isPending) {
    return <p className="mt-6 text-muted-foreground">Chargement des catégories…</p>;
  }
  if (categories.isError) {
    return (
      <p className="mt-6 text-muted-foreground">
        Les catégories n'ont pas pu être chargées. Rechargez la page pour réessayer.
      </p>
    );
  }
  if (categories.data.length === 0) {
    return (
      <p className="mt-6 rounded-xl border border-dashed border-border p-6 text-muted-foreground">
        Aucune catégorie de service n'est disponible pour le moment.
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
      className="mt-6 grid gap-6"
    >
      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Votre service</h2>
        <div className="grid gap-1.5">
          <Label htmlFor="service-category">Catégorie de service</Label>
          <input type="hidden" name="category" value={category} />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="service-category" className="w-full min-w-0">
              <SelectValue placeholder="Choisir une catégorie" />
            </SelectTrigger>
            <SelectContent>
              {categories.data.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-title">Titre de l'annonce</Label>
          <Input
            id="service-title"
            name="title"
            required
            maxLength={120}
            defaultValue={initial?.title ?? ""}
            placeholder="Ex. : Diagnostic électronique toutes marques"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-description">Description</Label>
          <Textarea
            id="service-description"
            name="description"
            required
            rows={6}
            maxLength={4000}
            defaultValue={initial?.description ?? ""}
            placeholder="Prestations proposées, horaires, tarifs indicatifs…"
          />
        </div>
      </section>

      <ListingPhotoPicker kept={kept} onKeptChange={setKept} files={files} onFilesChange={setFiles} />

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Lieu et contact</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="service-city">Ville</Label>
            <CitySelect
              id="service-city"
              name="city"
              defaultValue={initialCity}
              required
              onValueChange={setCity}
            />
          </div>
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="service-delegation">Délégation</Label>
            <DelegationSelect
              key={city}
              id="service-delegation"
              governorate={city}
              defaultValue={city === initial?.city ? (initial.delegation ?? "") : ""}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-address">Adresse (facultative)</Label>
          <Input
            id="service-address"
            name="address"
            maxLength={200}
            defaultValue={initial?.address ?? ""}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-phone">Téléphone</Label>
          <Input
            id="service-phone"
            name="phone"
            type="tel"
            required
            defaultValue={initial?.phone ?? defaults?.phone ?? ""}
          />
          <p className="text-sm text-muted-foreground">
            Ce numéro est affiché sur l'annonce pour que les clients vous contactent.
          </p>
        </div>
      </section>

      <Button type="submit" size="lg" variant="highlight" disabled={save.isPending}>
        {save.isPending
          ? "Envoi…"
          : initial
            ? "Enregistrer les modifications"
            : "Envoyer l'annonce pour validation"}
      </Button>
    </form>
  );
}
