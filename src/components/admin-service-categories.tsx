import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "@/lib/catalog";
import { firstError } from "@/lib/listings";
import { serviceCategoriesQueryOptions, serviceCategoryFormSchema } from "@/lib/services";

const row =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3";

/** The administrator manages the categories offered by every service form and filter. */
export function ServiceCategoriesAdmin() {
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);
  const categories = useQuery(serviceCategoriesQueryOptions);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["service-categories"] });
    await queryClient.invalidateQueries({ queryKey: ["services"] });
    await queryClient.invalidateQueries({ queryKey: ["my-services"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
  }

  const add = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = serviceCategoryFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const value = slugify(parsed.data.label).slice(0, 60).replace(/-+$/, "");
      if (!value) throw new Error("Le nom doit contenir des lettres ou des chiffres.");
      const { data, error } = await supabase
        .from("service_categories")
        .insert({ ...parsed.data, value })
        .select("value")
        .maybeSingle();
      if (error || !data) {
        throw new Error(
          error?.code === "23505"
            ? "Une catégorie porte déjà ce nom ou cet identifiant."
            : "L'ajout de la catégorie a échoué. Réessayez.",
        );
      }
    },
    onSuccess: async () => {
      toast.success("Catégorie ajoutée.");
      setFormKey((key) => key + 1);
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: async (value: string) => {
      const usage = await supabase
        .from("service_listings")
        .select("id", { count: "exact", head: true })
        .eq("category", value);
      if (usage.error) throw new Error("La suppression a échoué. Réessayez.");
      const count = usage.count ?? 0;
      if (count > 0) {
        throw new Error(
          `Cette catégorie est utilisée par ${count} annonce${count > 1 ? "s" : ""}. Modifiez ou supprimez ces annonces avant de la supprimer.`,
        );
      }
      const { data, error } = await supabase
        .from("service_categories")
        .delete()
        .eq("value", value)
        .select("value");
      if (error) {
        throw new Error(
          error.code === "23503"
            ? "Cette catégorie est encore utilisée par une annonce de service."
            : "La suppression a échoué. Réessayez.",
        );
      }
      if (data.length === 0) throw new Error("Cette catégorie n'existe plus.");
    },
    onSuccess: async () => {
      toast.success("Catégorie supprimée.");
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="grid gap-8">
      <form
        key={formKey}
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate(new FormData(event.currentTarget));
        }}
        className="grid gap-4 rounded-2xl border border-border bg-card p-5"
      >
        <div>
          <h2 className="text-xl font-bold">Nouvelle catégorie</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Elle sera proposée dans les filtres et dans le formulaire de dépôt d'un service.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <div className="grid gap-1.5">
            <Label htmlFor="service-category-label">Nom</Label>
            <Input
              id="service-category-label"
              name="label"
              required
              minLength={2}
              maxLength={60}
              placeholder="Ex. : Dépannage"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="service-category-position">Ordre</Label>
            <Input
              id="service-category-position"
              name="position"
              type="number"
              min={0}
              max={999}
              defaultValue={(categories.data?.length ?? 0) + 1}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="service-category-description">Description (facultative)</Label>
          <Textarea
            id="service-category-description"
            name="description"
            rows={3}
            maxLength={300}
            placeholder="Décrivez brièvement les services de cette catégorie."
          />
        </div>
        <Button type="submit" disabled={add.isPending} className="justify-self-start">
          {add.isPending ? "Ajout…" : "Ajouter la catégorie"}
        </Button>
      </form>

      <section>
        <h2 className="text-xl font-bold">Catégories de services</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Une catégorie utilisée par une annonce ne peut pas être supprimée.
        </p>
        {categories.isPending ? (
          <p className="mt-3 text-muted-foreground">Chargement…</p>
        ) : categories.isError ? (
          <p className="mt-3 text-muted-foreground">
            Les catégories n'ont pas pu être chargées. Rechargez la page pour réessayer.
          </p>
        ) : categories.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">Aucune catégorie pour le moment.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {categories.data.map((category) => (
              <li key={category.value} className={row}>
                <div className="min-w-0">
                  <p className="font-semibold break-words">{category.label}</p>
                  <p className="text-sm break-words text-muted-foreground">
                    {category.description || "Sans description"}
                  </p>
                  <p className="mt-1 text-xs break-all text-muted-foreground">
                    Identifiant : {category.value}
                  </p>
                </div>
                <DeleteButton
                  label={category.label}
                  onConfirm={() => remove.mutate(category.value)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
