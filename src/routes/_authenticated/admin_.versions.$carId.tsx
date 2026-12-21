import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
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
import { importAutomobileVersion } from "@/lib/version-import.functions";
import type { ImportedVersion } from "@/lib/version-import";

const TITLE = "Versions d'une voiture neuve — Sayara";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/admin_/versions/$carId")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: "Complétez la fiche technique de chaque version." },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: "Complétez la fiche technique de chaque version." },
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
        <ArrowLeft className="size-4" aria-hidden="true" /> Gestion du site
      </Link>
      {admin.isPending || (car.isPending && UUID.test(carId)) ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : admin.isError || car.isError ? (
        <p className="mt-6 text-muted-foreground">
          Cette page n'a pas pu être chargée. Rechargez-la pour réessayer.
        </p>
      ) : !admin.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h1 className="text-lg font-bold">Accès réservé</h1>
          <p className="mt-2 text-muted-foreground">
            Cette page est réservée à l'administrateur du site.
          </p>
        </div>
      ) : !car.data ? (
        <p className="mt-6 text-muted-foreground">Cette voiture n'est plus au catalogue.</p>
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
  imported?: ImportedVersion;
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
  const [importUrl, setImportUrl] = useState("");
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const runImport = useServerFn(importAutomobileVersion);
  const versions = useQuery(carVersionsQueryOptions(car.id));
  const albumVersion = versions.data?.find((v) => v.id === albumId);
  const carName = `${car.brand} ${car.model}`;

  function open(source: CarVersionRow | null, editId: string | null) {
    setEnergy(readSpecs(source?.specs)["energie"] ?? "");
    setDraft((d) => ({ key: d.key + 1, source, editId }));
    if (source) formRef.current?.scrollIntoView({ block: "start" });
  }

  const importer = useMutation({
    mutationFn: () =>
      runImport({ data: { url: importUrl, text: importText, brand: car.brand, model: car.model } }),
    onSuccess: (result) => {
      if (!result.version) {
        setImportError(result.error ?? "L’import a échoué.");
        return;
      }
      const imported = result.version;
      setImportError("");
      setEnergy(imported.specs["energie"] ?? "");
      setDraft((d) => ({ key: d.key + 1, source: null, editId: null, imported }));
      toast.success("Fiche préremplie : vérifiez-la avant d’ajouter la version.");
    },
    onError: () =>
      setImportError(
        "L’import n’a pas abouti. Vérifiez le lien et utilisez le texte collé en secours.",
      ),
  });

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const version = parseVersionForm(Object.fromEntries(form), car.fuel);
      const duplicate = "Une version porte déjà ce nom pour ce modèle.";
      const failed = "L'enregistrement a échoué. Réessayez.";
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
          .insert({
            ...version,
            car_id: car.id,
            ...(draft.imported
              ? {
                  source_url: draft.imported.sourceUrl,
                  source_checked_at: draft.imported.checkedAt,
                }
              : {}),
          });
        if (error) throw new Error(error.code === "23505" ? duplicate : failed);
      }
    },
    onSuccess: async () => {
      toast.success(draft.editId ? "Version mise à jour." : "Version ajoutée.");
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
      if (readError) throw new Error("La suppression a échoué. Réessayez.");
      if (version) await removeStoredPhotos([version.image_url, ...version.gallery_images]);
      const { error } = await supabase.from("new_car_versions").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
      return id;
    },
    onSuccess: async (id) => {
      toast.success("Version supprimée.");
      if (draft.editId === id) open(null, null);
      if (albumId === id) setAlbumId(null);
      await queryClient.invalidateQueries({ queryKey: ["new-cars"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const specs = draft.imported?.specs ?? readSpecs(draft.source?.specs);
  const equipment = draft.imported?.equipment ?? readEquipment(draft.source?.equipment);
  const editing = draft.editId !== null;

  return (
    <div className="mt-4 grid gap-8">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Fiches et photos — {carName}</h1>
        <p className="mt-2 text-muted-foreground">
          Ajoutez vos photos, puis cliquez sur « Modifier » pour remplir la fiche technique d’une
          version.
        </p>
        <Link
          to="/neuf/$slug"
          params={{ slug: car.slug }}
          className="mt-2 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Voir la page du modèle
        </Link>
      </div>

      <CarGalleryEditor car={car} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setImportError("");
          importer.mutate();
        }}
        className="grid min-w-0 gap-4 rounded-2xl border border-border bg-card p-5"
        aria-label="Importer depuis automobile.tn"
      >
        <div>
          <h2 className="text-xl font-bold">Importer depuis automobile.tn</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Collez le lien d’une version de {carName}. L’import préremplit une nouvelle version sans
            publier ni modifier vos fiches existantes. Les albums photo restent indépendants.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="import-version-url">Lien de la version automobile.tn</Label>
          <Input
            id="import-version-url"
            type="url"
            required
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="https://www.automobile.tn/fr/neuf/.../.../..."
            disabled={importer.isPending || save.isPending}
          />
        </div>
        <details>
          <summary className="cursor-pointer text-sm font-semibold">
            Secours : coller le texte de la fiche
          </summary>
          <div className="mt-3 grid gap-1.5">
            <Label htmlFor="import-version-text">Texte copié depuis automobile.tn</Label>
            <Textarea
              id="import-version-text"
              rows={8}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              disabled={importer.isPending || save.isPending}
            />
            <p className="text-xs text-muted-foreground">
              Copiez le nom, le prix et les tableaux de la fiche. Si du texte est fourni, le lien
              n’est pas consulté.
            </p>
          </div>
        </details>
        {importError ? (
          <p role="alert" className="text-sm text-destructive">
            {importError}
          </p>
        ) : null}
        <Button
          type="submit"
          className="justify-self-start"
          disabled={importer.isPending || save.isPending}
        >
          {importer.isPending ? "Lecture de la fiche…" : "Préremplir la nouvelle version"}
        </Button>
      </form>

      <section>
        <h2 className="text-xl font-bold">Versions en ligne</h2>
        {versions.isPending ? (
          <p className="mt-3 text-muted-foreground">Chargement…</p>
        ) : versions.isError ? (
          <p className="mt-3 text-muted-foreground">Les versions n'ont pas pu être chargées.</p>
        ) : versions.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">Aucune version pour le moment.</p>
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
                    aria-label={`Modifier ${v.name}`}
                    onClick={() => open(v, v.id)}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Album photo de ${v.name}`}
                    onClick={() => setAlbumId(v.id)}
                  >
                    Album photo
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Dupliquer ${v.name}`}
                    onClick={() => open(v, null)}
                  >
                    Dupliquer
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
            Fermer l’album de la version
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
            {editing ? `Modifier « ${draft.source?.name ?? ""} »` : "Nouvelle version"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Seuls le nom et le prix sont obligatoires. Les lignes laissées vides n'apparaissent pas
            sur la fiche.
          </p>
          {draft.imported ? (
            <div role="status" className="mt-3 grid gap-1 rounded-lg bg-muted p-3 text-sm">
              <p className="font-semibold">Import automobile.tn — à vérifier</p>
              {draft.imported.warnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
              <a
                href={draft.imported.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all font-medium text-primary underline"
              >
                Consulter la fiche source
              </a>
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="version-name">Nom de la version</Label>
            <Input
              id="version-name"
              name="name"
              required
              placeholder="1.6 T-GDI GT Line"
              defaultValue={draft.imported?.name ?? (editing ? (draft.source?.name ?? "") : "")}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="version-price">Prix (DT)</Label>
            <Input
              id="version-price"
              name="price"
              type="number"
              required
              min={1}
              step={1}
              inputMode="numeric"
              defaultValue={draft.imported?.price ?? draft.source?.price ?? ""}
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
              Un équipement par ligne ; vous pouvez préciser ses caractéristiques après son nom.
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
          <Button type="submit" disabled={save.isPending || importer.isPending}>
            {save.isPending ? "Enregistrement…" : editing ? "Enregistrer" : "Ajouter la version"}
          </Button>
          {draft.source || draft.imported ? (
            <Button type="button" variant="outline" onClick={() => open(null, null)}>
              Annuler
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
