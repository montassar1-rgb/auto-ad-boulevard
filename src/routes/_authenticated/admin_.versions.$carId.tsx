import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
import { CarGalleryEditor } from "@/components/car-gallery-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  EQUIPMENT_GROUPS,
  specSectionsForEnergy,
  type CarVersionRow,
  carVersionsQueryOptions,
  isAdminQueryOptions,
  parseVersionForm,
  readEquipment,
  readSpecs,
} from "@/lib/catalog";
import { formatPrice } from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";

const TITLE = "New car trims — Sayara";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/admin_/versions/$carId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: "Complete the specifications for each trim." },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: "Complete the specifications for each trim." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VersionsAdminPage,
});

function VersionsAdminPage() {
  const { user } = Route.useRouteContext();
  const { carId } = Route.useParams();
  const admin = useQuery(isAdminQueryOptions(user.id));
  const car = useQuery({
    queryKey: ["admin", "new-car", carId],
    enabled: UUID.test(carId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("new_cars")
        .select("id,slug,brand,model,fuel,image_url,gallery_images")
        .eq("id", carId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Site management
      </Link>
      {admin.isPending || (car.isPending && UUID.test(carId)) ? (
        <p className="mt-6 text-muted-foreground">Loading…</p>
      ) : admin.isError || car.isError ? (
        <p className="mt-6 text-muted-foreground">
          This page could not be loaded. Reload to try again.
        </p>
      ) : !admin.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h1 className="text-lg font-bold">Restricted access</h1>
          <p className="mt-2 text-muted-foreground">
            This page is reserved for the site administrator.
          </p>
        </div>
      ) : !car.data ? (
        <p className="mt-6 text-muted-foreground">This car is no longer in the catalog.</p>
      ) : (
        <VersionsEditor car={car.data} />
      )}
    </div>
  );
}

type Draft = {
  key: number;
  source: CarVersionRow | null;
  editId: string | null;
};

function VersionsEditor({
  car,
}: {
  car: {
    id: string;
    slug: string;
    brand: string;
    model: string;
    fuel: string | null;
    image_url: string;
    gallery_images: string[];
  };
}) {
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<Draft>({ key: 0, source: null, editId: null });
  const [energy, setEnergy] = useState("");
  const [albumId, setAlbumId] = useState<string | null>(null);
  const versions = useQuery(carVersionsQueryOptions(car.id));
  const albumVersion = versions.data?.find((v) => v.id === albumId);
  const carName = `${car.brand} ${car.model}`;

  function open(source: CarVersionRow | null, editId: string | null) {
    setEnergy(readSpecs(source?.specs)["energie"] ?? "");
    setDraft((d) => ({ key: d.key + 1, source, editId }));
    if (source) formRef.current?.scrollIntoView({ block: "start" });
  }

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const version = parseVersionForm(Object.fromEntries(form), car.fuel);
      const duplicate = "A trim with this name already exists for this model.";
      const failed = "Saving failed. Try again.";
      if (draft.editId) {
        const { data, error } = await supabase
          .from("new_car_versions")
          .update({ ...version, source_url: null, source_checked_at: null })
          .eq("id", draft.editId)
          .select("id");
        if (error) throw new Error(error.code === "23505" ? duplicate : failed);
        if (data.length === 0) throw new Error(failed);
      } else {
        const { error } = await supabase
          .from("new_car_versions")
          .insert({ ...version, car_id: car.id });
        if (error) throw new Error(error.code === "23505" ? duplicate : failed);
      }
    },
    onSuccess: async () => {
      toast.success(draft.editId ? "Trim updated." : "Trim added.");
      open(null, null);
      await queryClient.invalidateQueries({ queryKey: ["new-cars"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data: version, error: readError } = await supabase
        .from("new_car_versions")
        .select("image_url,gallery_images")
        .eq("id", id)
        .maybeSingle();
      if (readError) throw new Error("Deletion failed. Try again.");
      if (version) await removeStoredPhotos([version.image_url, ...version.gallery_images]);
      const { error } = await supabase.from("new_car_versions").delete().eq("id", id);
      if (error) throw new Error("Deletion failed. Try again.");
      return id;
    },
    onSuccess: async (id) => {
      toast.success("Trim deleted.");
      if (draft.editId === id) open(null, null);
      if (albumId === id) setAlbumId(null);
      await queryClient.invalidateQueries({ queryKey: ["new-cars"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const specs = readSpecs(draft.source?.specs);
  const equipment = readEquipment(draft.source?.equipment);
  const editing = draft.editId !== null;

  return (
    <div className="mt-4 grid gap-8">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Specifications and photos — {carName}</h1>
        <p className="mt-2 text-muted-foreground">
          Add your photos, then click “Edit” to complete a trim’s specifications.
        </p>
        <Link
          to="/neuf/$slug"
          params={{ slug: car.slug }}
          className="mt-2 inline-block text-sm font-semibold text-primary hover:underline"
        >
          View model page
        </Link>
      </div>

      <CarGalleryEditor car={car} />

      <section>
        <h2 className="text-xl font-bold">Published trims</h2>
        {versions.isPending ? (
          <p className="mt-3 text-muted-foreground">Loading…</p>
        ) : versions.isError ? (
          <p className="mt-3 text-muted-foreground">Trims could not be loaded.</p>
        ) : versions.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">No trims yet.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {versions.data.map((v) => (
              <li key={v.id} className="rounded-xl border border-border bg-card px-4 py-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                  <p className="min-w-0 [overflow-wrap:anywhere] font-semibold">{v.name}</p>
                  <p className="text-sm text-muted-foreground">{formatPrice(v.price)}</p>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Edit ${v.name}`}
                    onClick={() => open(v, v.id)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Photo album for ${v.name}`}
                    onClick={() => setAlbumId(v.id)}
                  >
                    Photo album
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Duplicate ${v.name}`}
                    onClick={() => open(v, null)}
                  >
                    Duplicate
                  </Button>
                  <DeleteButton label={v.name} onConfirm={() => remove.mutate(v.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {albumVersion ? (
        <div className="grid gap-3">
          <CarGalleryEditor
            key={albumVersion.id}
            car={albumVersion}
            versionName={albumVersion.name}
          />
          <Button
            type="button"
            variant="outline"
            className="justify-self-start"
            onClick={() => setAlbumId(null)}
          >
            Close trim photo album
          </Button>
        </div>
      ) : null}

      <form
        ref={formRef}
        key={draft.key}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(new FormData(e.currentTarget));
        }}
        className="grid scroll-mt-24 gap-6 rounded-2xl border border-border bg-card p-5"
      >
        <div>
          <h2 className="text-xl font-bold">
            {editing ? `Edit “ ${draft.source?.name ?? ""} »` : "New trim"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only the name and price are required. Empty fields do not appear on the specification page.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="version-name">Trim name</Label>
            <Input
              id="version-name"
              name="name"
              required
              placeholder="1.6 T-GDI GT Line"
              defaultValue={editing ? (draft.source?.name ?? "") : ""}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="version-price">Price (TND)</Label>
            <Input
              id="version-price"
              name="price"
              type="number"
              required
              min={1}
              step={1}
              inputMode="numeric"
              defaultValue={draft.source?.price ?? ""}
            />
          </div>
        </div>

        {specSectionsForEnergy(energy, car.fuel).map((section) => (
          <fieldset key={section.title} className="grid min-w-0 gap-3">
            <legend className="mb-3 font-bold">{section.title}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {section.fields.map((f) => (
                <div key={f.key} className="grid gap-1.5">
                  <Label htmlFor={`spec-${f.key}`}>
                    {f.label}
                    {f.unit ? ` (${f.unit})` : ""}
                  </Label>
                  <Textarea
                    id={`spec-${f.key}`}
                    name={`spec_${f.key}`}
                    rows={2}
                    {...(f.key === "energie"
                      ? {
                          value: energy,
                          onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) =>
                            setEnergy(e.target.value),
                        }
                      : { defaultValue: specs[f.key] ?? "" })}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        ))}

        {EQUIPMENT_GROUPS.map((g) => (
          <fieldset key={g.value} className="grid min-w-0 gap-3">
            <legend className="mb-1 font-bold">{g.label}</legend>
            <Label htmlFor={`equip-${g.value}`} className="text-sm text-muted-foreground">
              One equipment item per line; you can add details after its name.
            </Label>
            <Textarea
              id={`equip-${g.value}`}
              name={`equip_${g.value}`}
              aria-label={g.label}
              rows={5}
              defaultValue={(equipment[g.value] ?? []).join("\n")}
            />
          </fieldset>
        ))}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : editing ? "Save" : "Add trim"}
          </Button>
          {draft.source ? (
            <Button type="button" variant="outline" onClick={() => open(null, null)}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
