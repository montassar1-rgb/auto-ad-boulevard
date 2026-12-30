import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CitySelect } from "@/components/city-select";
import { DelegationSelect } from "@/components/delegation-select";
import { ListingPhotoPicker } from "@/components/listing-photo-picker";
import { PartCategoryFields } from "@/components/part-category-fields";
import { PartVehicleFields } from "@/components/part-vehicle-fields";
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
import {
  PART_CONDITIONS,
  partCategoriesQueryOptions,
  partFamilies,
  partFormSchema,
  type PartListing,
} from "@/lib/parts";
import { removeStoredPhotos, uploadListingPhotos } from "@/lib/photos";

type Props = {
  /** The signed-in member: new photos are stored in this member's folder. */
  userId: string;
  /** Values proposed on a new ad, taken from the member's profile. */
  defaults?: { city: string; phone: string };
  /** The ad being edited; omitted when a new ad is written. */
  initial?: PartListing;
  onSaved: (status: string) => void;
};

/** The form of a spare-part ad, shared by the deposit page and the edit page. */
export function PartListingForm({ userId, defaults, initial, onSaved }: Props) {
  const queryClient = useQueryClient();
  const categories = useQuery(partCategoriesQueryOptions);
  const initialCity = initial?.city ?? defaults?.city ?? "";
  const [city, setCity] = useState(initialCity);
  const [condition, setCondition] = useState(initial?.condition ?? "");
  const [kept, setKept] = useState<string[]>(initial?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = partFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const sub = categories.data?.find((c) => c.value === parsed.data.subcategory);
      if (sub?.parent !== parsed.data.category) {
        throw new Error("Choisissez une sous-catégorie de la catégorie sélectionnée.");
      }
      const uploaded = await uploadListingPhotos(userId, files);
      const values = { ...parsed.data, images: [...kept, ...uploaded] };
      const result = initial
        ? await supabase.from("part_listings").update(values).eq("id", initial.id).select("status").maybeSingle()
        : await supabase
            .from("part_listings")
            // The database replaces the author with the signed-in member.
            .insert({ ...values, user_id: userId })
            .select("status")
            .maybeSingle();
      if (result.error || !result.data) {
        // The new photos belong to no ad: they are withdrawn straight away.
        await removeStoredPhotos(uploaded).catch(() => undefined);
        throw new Error("L'annonce n'a pas pu être enregistrée. Réessayez.");
      }
      const dropped = (initial?.images ?? []).filter((url) => !kept.includes(url));
      // The ad is saved; a file that could not be withdrawn does not undo it.
      await removeStoredPhotos(dropped).catch(() => undefined);
      return result.data.status;
    },
    onSuccess: async (status) => {
      await queryClient.invalidateQueries({ queryKey: ["parts"] });
      await queryClient.invalidateQueries({ queryKey: ["my-parts"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "parts"] });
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

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
      className="mt-6 grid gap-6"
    >
      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">La pièce</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <PartCategoryFields
            idPrefix="part-"
            families={partFamilies(categories.data)}
            categoryName="category"
            subcategoryName="subcategory"
            defaultCategory={initial?.category ?? ""}
            defaultSubcategory={initial?.subcategory ?? ""}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="part-title">Titre de l'annonce</Label>
          <Input
            id="part-title"
            name="title"
            required
            maxLength={120}
            defaultValue={initial?.title ?? ""}
            placeholder="Ex. : Disques de frein avant Peugeot 208"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="part-condition">État</Label>
            <input type="hidden" name="condition" value={condition} />
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger id="part-condition" className="w-full min-w-0">
                <SelectValue placeholder="Neuf ou occasion" />
              </SelectTrigger>
              <SelectContent>
                {PART_CONDITIONS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="part-reference">Référence (facultative)</Label>
            <Input
              id="part-reference"
              name="reference"
              maxLength={60}
              defaultValue={initial?.reference ?? ""}
              placeholder="Ex. : DF4183"
            />
          </div>
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="part-price">Prix en DT (facultatif)</Label>
            <Input
              id="part-price"
              name="price"
              inputMode="numeric"
              defaultValue={initial?.price ?? ""}
              placeholder="Prix sur demande"
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="part-description">Description</Label>
          <Textarea
            id="part-description"
            name="description"
            required
            rows={5}
            maxLength={4000}
            defaultValue={initial?.description ?? ""}
            placeholder="État, marque de la pièce, véhicules compatibles, garantie…"
          />
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <div>
          <h2 className="text-lg font-bold">Véhicule compatible</h2>
          <p className="text-sm text-muted-foreground">
            Ces informations sont facultatives : elles aident les acheteurs à trouver votre pièce.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <PartVehicleFields
            idPrefix="part-"
            brandName="brand"
            modelName="model"
            engineName="engine"
            defaultEngine={initial?.engine ?? ""}
            defaultBrand={initial?.brand ?? ""}
            defaultModel={initial?.model ?? ""}
          />
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="part-year">Année</Label>
            <Input id="part-year" name="year" inputMode="numeric" maxLength={4} defaultValue={initial?.year ?? ""} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="part-vin">Numéro de châssis (VIN) du véhicule</Label>
          <Input
            id="part-vin"
            name="vin"
            maxLength={20}
            autoCapitalize="characters"
            spellCheck={false}
            defaultValue={initial?.vin ?? ""}
            placeholder="17 caractères, sur la carte grise"
            className="uppercase placeholder:normal-case"
          />
          <p className="text-sm text-muted-foreground">
            Votre annonce apparaîtra dans les recherches par VIN des véhicules du même type. Le numéro
            est visible sur l'annonce.
          </p>
        </div>
      </section>

      <ListingPhotoPicker kept={kept} onKeptChange={setKept} files={files} onFilesChange={setFiles} />

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold">Lieu et contact</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="part-city">Ville</Label>
            <CitySelect id="part-city" name="city" defaultValue={initialCity} required onValueChange={setCity} />
          </div>
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="part-delegation">Délégation</Label>
            <DelegationSelect
              key={city}
              id="part-delegation"
              governorate={city}
              defaultValue={city === initial?.city ? (initial.delegation ?? "") : ""}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="part-phone">Téléphone</Label>
          <Input
            id="part-phone"
            name="phone"
            type="tel"
            required
            defaultValue={initial?.phone ?? defaults?.phone ?? ""}
          />
          <p className="text-sm text-muted-foreground">
            Ce numéro est affiché sur l'annonce pour que les acheteurs vous contactent.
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
