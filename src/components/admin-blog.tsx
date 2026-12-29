import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  blogCategoriesQueryOptions,
  blogCategoryFormSchema,
  blogFormSchema,
  categoryName,
  slugify,
  type BlogCategory,
} from "@/lib/catalog";
import { MAX_PHOTO_BYTES, firstError, formatDate } from "@/lib/listings";
import { ACCEPTED_PHOTO_TYPES, removeStoredPhotos, uploadListingPhotos } from "@/lib/photos";
import { SITE_URL } from "@/lib/seo";

const EDIT_COLUMNS =
  "id,slug,title,excerpt,content,category,cover_url,meta_title,meta_description,cover_alt";
type EditablePost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  cover_url: string;
  meta_title: string;
  meta_description: string;
  cover_alt: string;
};

const row =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3";
const SITE_HOST = SITE_URL.replace("https://", "");

export function BlogAdmin({ userId }: { userId: string }) {
  return (
    <Tabs defaultValue="articles">
      <TabsList>
        <TabsTrigger value="articles">Articles</TabsTrigger>
        <TabsTrigger value="rubriques">Rubriques</TabsTrigger>
      </TabsList>
      <TabsContent value="articles" className="mt-6">
        <PostsAdmin userId={userId} />
      </TabsContent>
      <TabsContent value="rubriques" className="mt-6">
        <CategoriesAdmin />
      </TabsContent>
    </Tabs>
  );
}

// Returns the uploaded photo's link, or "" when no photo was chosen.
async function uploadCover(userId: string, value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return "";
  if (!ACCEPTED_PHOTO_TYPES.includes(value.type))
    throw new Error("Format de photo non accepté (JPG, PNG ou WebP).");
  if (value.size > MAX_PHOTO_BYTES) throw new Error("La photo dépasse 5 Mo.");
  const [url] = await uploadListingPhotos(userId, [value]);
  return url ?? "";
}

// A field whose length matters to search engines: shows how many characters are used.
function CountedField(props: {
  id: string;
  name: string;
  label: string;
  max: number;
  hint: string;
  defaultValue: string;
  multiline?: boolean;
}) {
  const [length, setLength] = useState(props.defaultValue.length);
  const shared = {
    id: props.id,
    name: props.name,
    defaultValue: props.defaultValue,
    maxLength: props.max,
    "aria-describedby": `${props.id}-hint`,
  };
  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
        <Label htmlFor={props.id}>{props.label}</Label>
        <span className="text-xs text-muted-foreground">
          {length} / {props.max}
        </span>
      </div>
      {props.multiline ? (
        <Textarea {...shared} rows={2} onChange={(e) => setLength(e.target.value.length)} />
      ) : (
        <Input {...shared} onChange={(e) => setLength(e.target.value.length)} />
      )}
      <p id={`${props.id}-hint`} className="text-sm text-muted-foreground">
        {props.hint}
      </p>
    </div>
  );
}

function PostsAdmin({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<EditablePost | null>(null);
  const formTop = useRef<HTMLDivElement>(null);
  const key = ["admin", "posts"];

  const categories = useQuery(blogCategoriesQueryOptions);
  const posts = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("id,slug,title,category,published_at")
        .order("published_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: key });
    await queryClient.invalidateQueries({ queryKey: ["blog"] });
  }

  const startEdit = useMutation({
    mutationFn: async (id: string): Promise<EditablePost> => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select(EDIT_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error || !data) throw new Error("L'article n'a pas pu être ouvert. Réessayez.");
      return data;
    },
    onSuccess: (post) => {
      setEditing(post);
      formTop.current?.scrollIntoView({ block: "start" });
    },
    onError: (e) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = blogFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { slug: typedSlug, ...fields } = parsed.data;
      const uploaded = await uploadCover(userId, form.get("photo"));
      const discard = async () => {
        if (uploaded) await removeStoredPhotos([uploaded]).catch(() => undefined);
      };
      const failure = (code: string | undefined) =>
        new Error(
          code === "23505"
            ? "Un autre article utilise déjà cette adresse. Choisissez-en une autre."
            : code === "23503"
              ? "Cette rubrique n'existe plus. Choisissez-en une autre."
              : "L'enregistrement a échoué. Réessayez.",
        );
      if (editing) {
        const cover_url =
          uploaded || (form.get("remove_cover") === "on" ? "" : editing.cover_url);
        const { data, error } = await supabase
          .from("blog_posts")
          .update({ ...fields, cover_url })
          .eq("id", editing.id)
          .select("id");
        if (error || !data?.length) {
          await discard();
          throw failure(error?.code);
        }
        // The replaced image is withdrawn; a failed cleanup must not undo a saved article.
        if (editing.cover_url && editing.cover_url !== cover_url)
          await removeStoredPhotos([editing.cover_url]).catch(() => undefined);
        return "Article modifié.";
      }
      const slug = typedSlug || slugify(fields.title);
      if (!slug) {
        await discard();
        throw new Error("Le titre doit contenir des lettres ou des chiffres.");
      }
      const { error } = await supabase
        .from("blog_posts")
        .insert({ ...fields, slug, cover_url: uploaded, author_id: userId });
      if (error) {
        await discard();
        throw failure(error.code);
      }
      return "Article publié.";
    },
    onSuccess: async (message) => {
      toast.success(message);
      setEditing(null);
      setFormKey((k) => k + 1);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const post = await supabase.from("blog_posts").select("cover_url").eq("id", id).maybeSingle();
      const { error } = await supabase.from("blog_posts").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
      if (post.data?.cover_url)
        await removeStoredPhotos([post.data.cover_url]).catch(() => undefined);
      return id;
    },
    onSuccess: async (id) => {
      toast.success("Article supprimé.");
      if (editing?.id === id) setEditing(null);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const firstCategory = categories.data?.[0]?.slug;

  return (
    <div className="grid gap-8">
      <div ref={formTop} className="scroll-mt-32">
        {categories.isPending ? (
          <p className="text-muted-foreground">Chargement…</p>
        ) : categories.isError ? (
          <p className="text-muted-foreground">Les rubriques n'ont pas pu être chargées.</p>
        ) : !firstCategory ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-muted-foreground">
            Créez d'abord une rubrique dans l'onglet « Rubriques » pour publier un article.
          </p>
        ) : (
          <form
            key={editing?.id ?? `nouveau-${formKey}`}
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(new FormData(e.currentTarget));
            }}
            className="grid gap-4 rounded-2xl border border-border bg-card p-5"
          >
            <h2 className="text-xl font-bold">
              {editing ? "Modifier l'article" : "Nouvel article"}
            </h2>
            <div className="grid gap-1.5">
              <Label htmlFor="post-title">Titre</Label>
              <Input
                id="post-title"
                name="title"
                required
                maxLength={140}
                defaultValue={editing?.title ?? ""}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="post-category">Rubrique</Label>
                <Select name="category" defaultValue={editing?.category ?? firstCategory}>
                  <SelectTrigger id="post-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.data.map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="post-photo">
                  {editing?.cover_url ? "Remplacer l'image" : "Image (facultative)"}
                </Label>
                <Input
                  id="post-photo"
                  name="photo"
                  type="file"
                  accept={ACCEPTED_PHOTO_TYPES.join(",")}
                />
              </div>
            </div>
            {editing?.cover_url ? (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="remove_cover" className="size-4 accent-primary" />
                Retirer l'image actuelle
              </label>
            ) : null}
            <div className="grid gap-1.5">
              <Label htmlFor="post-cover-alt">Description de l'image</Label>
              <Input
                id="post-cover-alt"
                name="cover_alt"
                maxLength={160}
                defaultValue={editing?.cover_alt ?? ""}
                aria-describedby="post-cover-alt-hint"
              />
              <p id="post-cover-alt-hint" className="text-sm text-muted-foreground">
                Décrivez ce que montre l'image, par exemple « Peugeot 208 blanche vue de face ».
                Google et les lecteurs malvoyants lisent ce texte.
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="post-excerpt">Résumé</Label>
              <Textarea
                id="post-excerpt"
                name="excerpt"
                required
                maxLength={300}
                rows={2}
                defaultValue={editing?.excerpt ?? ""}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="post-content">Texte de l'article</Label>
              <Textarea
                id="post-content"
                name="content"
                required
                maxLength={20000}
                rows={12}
                defaultValue={editing?.content ?? ""}
              />
              <p className="text-sm text-muted-foreground">
                Laissez une ligne vide entre deux paragraphes. Pour un intertitre, commencez le
                paragraphe par « ## ». Pour un lien vers une page du site, écrivez
                [texte du lien](/adresse), par exemple [voitures neuves](/neuf).
              </p>
            </div>

            <fieldset className="grid gap-4 rounded-xl border border-border p-4">
              <legend className="px-1 text-sm font-bold">Référencement sur Google</legend>
              {editing ? (
                <p className="text-sm text-muted-foreground">
                  Adresse de l'article :{" "}
                  <span className="font-medium break-all text-foreground">
                    {SITE_HOST}/blog/{editing.slug}
                  </span>
                  . Elle ne change pas après la publication, pour ne pas perdre les visiteurs
                  venus de Google.
                </p>
              ) : (
                <div className="grid gap-1.5">
                  <Label htmlFor="post-slug">Adresse de l'article (facultative)</Label>
                  <Input
                    id="post-slug"
                    name="slug"
                    maxLength={120}
                    placeholder="prix-voitures-neuves-tunisie"
                    aria-describedby="post-slug-hint"
                  />
                  <p id="post-slug-hint" className="text-sm text-muted-foreground">
                    Minuscules, chiffres et tirets uniquement. Laissez vide pour la créer à partir
                    du titre. Elle ne pourra plus être modifiée ensuite.
                  </p>
                </div>
              )}
              <CountedField
                id="post-meta-title"
                name="meta_title"
                label="Titre pour Google"
                max={70}
                defaultValue={editing?.meta_title ?? ""}
                hint="50 à 60 caractères conseillés. Laissez vide pour utiliser le titre de l'article."
              />
              <CountedField
                id="post-meta-description"
                name="meta_description"
                label="Description pour Google"
                max={160}
                multiline
                defaultValue={editing?.meta_description ?? ""}
                hint="120 à 160 caractères conseillés. Laissez vide pour utiliser le résumé."
              />
            </fieldset>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending
                  ? "Enregistrement…"
                  : editing
                    ? "Enregistrer les modifications"
                    : "Publier l'article"}
              </Button>
              {editing ? (
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Annuler
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </div>

      <section>
        <h2 className="text-xl font-bold">Articles en ligne</h2>
        {posts.isPending ? (
          <p className="mt-3 text-muted-foreground">Chargement…</p>
        ) : posts.isError ? (
          <p className="mt-3 text-muted-foreground">Les articles n'ont pas pu être chargés.</p>
        ) : posts.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">Aucun article pour le moment.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {posts.data.map((p) => (
              <li key={p.id} className={row}>
                <div className="min-w-0">
                  <Link
                    to="/blog/$slug"
                    params={{ slug: p.slug }}
                    className="block truncate font-semibold hover:underline"
                  >
                    {p.title}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">
                    {categoryName(categories.data ?? [], p.category)} ·{" "}
                    {formatDate(p.published_at)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Modifier ${p.title}`}
                    disabled={startEdit.isPending}
                    onClick={() => startEdit.mutate(p.id)}
                  >
                    Modifier
                  </Button>
                  <DeleteButton label={p.title} onConfirm={() => remove.mutate(p.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CategoriesAdmin() {
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<BlogCategory | null>(null);
  const formTop = useRef<HTMLDivElement>(null);
  const categories = useQuery(blogCategoriesQueryOptions);

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = blogCategoryFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { slug: typedSlug, ...fields } = parsed.data;
      const failure = (code: string | undefined) =>
        new Error(
          code === "23505"
            ? "Une rubrique porte déjà ce nom ou cette adresse."
            : "L'enregistrement a échoué. Réessayez.",
        );
      if (editing) {
        const { data, error } = await supabase
          .from("blog_categories")
          .update(fields)
          .eq("slug", editing.slug)
          .select("slug");
        if (error || !data?.length) throw failure(error?.code);
        return "Rubrique modifiée.";
      }
      const slug = typedSlug || slugify(fields.name).slice(0, 60).replace(/-+$/, "");
      if (!slug) throw new Error("Le nom doit contenir des lettres ou des chiffres.");
      const { error } = await supabase.from("blog_categories").insert({ ...fields, slug });
      if (error) throw failure(error.code);
      return "Rubrique ajoutée.";
    },
    onSuccess: async (message) => {
      toast.success(message);
      setEditing(null);
      setFormKey((k) => k + 1);
      await queryClient.invalidateQueries({ queryKey: ["blog"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (slug: string) => {
      const { error } = await supabase.from("blog_categories").delete().eq("slug", slug);
      if (error)
        throw new Error(
          error.code === "23503"
            ? "Cette rubrique contient encore des articles. Déplacez-les dans une autre rubrique ou supprimez-les d'abord."
            : "La suppression a échoué. Réessayez.",
        );
      return slug;
    },
    onSuccess: async (slug) => {
      toast.success("Rubrique supprimée.");
      if (editing?.slug === slug) setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ["blog"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="grid gap-8">
      <div ref={formTop} className="scroll-mt-32">
        <form
          key={editing?.slug ?? `nouvelle-${formKey}`}
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(new FormData(e.currentTarget));
          }}
          className="grid gap-4 rounded-2xl border border-border bg-card p-5"
        >
          <h2 className="text-xl font-bold">
            {editing ? "Modifier la rubrique" : "Nouvelle rubrique"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <div className="grid gap-1.5">
              <Label htmlFor="category-name">Nom</Label>
              <Input
                id="category-name"
                name="name"
                required
                minLength={2}
                maxLength={60}
                defaultValue={editing?.name ?? ""}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="category-position">Ordre</Label>
              <Input
                id="category-position"
                name="position"
                type="number"
                min={0}
                max={999}
                defaultValue={editing?.position ?? (categories.data?.length ?? 0) + 1}
              />
            </div>
          </div>
          {editing ? (
            <p className="text-sm text-muted-foreground">
              Adresse de la rubrique :{" "}
              <span className="font-medium break-all text-foreground">
                {SITE_HOST}/blog?rubrique={editing.slug}
              </span>
              . Elle ne change pas après la création.
            </p>
          ) : (
            <div className="grid gap-1.5">
              <Label htmlFor="category-slug">Adresse de la rubrique (facultative)</Label>
              <Input
                id="category-slug"
                name="slug"
                maxLength={60}
                placeholder="voitures-electriques"
                aria-describedby="category-slug-hint"
              />
              <p id="category-slug-hint" className="text-sm text-muted-foreground">
                Minuscules, chiffres et tirets uniquement. Laissez vide pour la créer à partir du
                nom. Elle ne pourra plus être modifiée ensuite.
              </p>
            </div>
          )}
          <CountedField
            id="category-description"
            name="description"
            label="Description"
            max={300}
            multiline
            defaultValue={editing?.description ?? ""}
            hint="Affichée en haut de la rubrique et proposée à Google. 120 à 160 caractères conseillés."
          />
          <CountedField
            id="category-meta-title"
            name="meta_title"
            label="Titre pour Google"
            max={70}
            defaultValue={editing?.meta_title ?? ""}
            hint="50 à 60 caractères conseillés. Laissez vide pour utiliser le nom de la rubrique."
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={save.isPending}>
              {save.isPending
                ? "Enregistrement…"
                : editing
                  ? "Enregistrer les modifications"
                  : "Ajouter la rubrique"}
            </Button>
            {editing ? (
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Annuler
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      <section>
        <h2 className="text-xl font-bold">Rubriques du blog</h2>
        {categories.isPending ? (
          <p className="mt-3 text-muted-foreground">Chargement…</p>
        ) : categories.isError ? (
          <p className="mt-3 text-muted-foreground">Les rubriques n'ont pas pu être chargées.</p>
        ) : categories.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">Aucune rubrique pour le moment.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {categories.data.map((c) => (
              <li key={c.slug} className={row}>
                <div className="min-w-0">
                  <Link
                    to="/blog"
                    search={{ rubrique: c.slug }}
                    className="block truncate font-semibold hover:underline"
                  >
                    {c.name}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">
                    {c.description || "Sans description"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Modifier ${c.name}`}
                    onClick={() => {
                      setEditing(c);
                      formTop.current?.scrollIntoView({ block: "start" });
                    }}
                  >
                    Modifier
                  </Button>
                  <DeleteButton label={c.name} onConfirm={() => remove.mutate(c.slug)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
