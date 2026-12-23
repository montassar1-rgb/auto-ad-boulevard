import { AdvertisingAdmin } from "@/components/admin-advertising";
import { ReviewsAdmin } from "@/components/admin-reviews";
import { MobileAppLinksAdmin } from "@/components/admin-mobile-app-links";
import { ChargingStationsAdmin } from "@/components/admin-charging-stations";
import { BrandModelFields } from "@/components/brand-model-fields";
import { DEALERS } from "@/lib/dealers";
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AccountsAdmin } from "@/components/admin-accounts";
import { ListingsAdmin } from "@/components/admin-listings";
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
  BLOG_CATEGORIES,
  BODY_TYPES,
  blogFormSchema,
  isAdminQueryOptions,
  newCarFormSchema,
  parseVersionLines,
  slugify,
} from "@/lib/catalog";
import {
  BRANDS,
  FUELS,
  GEARBOXES,
  MAX_PHOTO_BYTES,
  firstError,
  formatDate,
  formatPrice,
} from "@/lib/listings";
import { ACCEPTED_PHOTO_TYPES, removeStoredPhotos, uploadListingPhotos } from "@/lib/photos";

const TITLE = "Gestion du site — Sayara";

const TABS = ["articles", "neuf", "electrique", "annonces", "comptes", "bornes", "avis", "applications", "publicites"];

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  validateSearch: (
    search: Record<string, unknown>,
  ): { onglet?: string; bornesPage?: number; avisPage?: number } => {
    const tab = search["onglet"];
    return typeof tab === "string" && TABS.includes(tab) && tab !== "articles"
      ? {
          onglet: tab,
          ...(Number.isFinite(Number(search["avisPage"])) && Number(search["avisPage"]) > 1
            ? { avisPage: Math.floor(Number(search["avisPage"])) }
            : {}),
          ...(Number(search["bornesPage"]) > 1
            ? { bornesPage: Math.floor(Number(search["bornesPage"])) }
            : {}),
        }
      : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      {
        name: "description",
        content:
          "Gérez les articles, les voitures neuves, les annonces d’occasion et Export les comptes et les bornes de recharge.",
      },
      { property: "og:title", content: TITLE },
      {
        property: "og:description",
        content:
          "Gérez les articles, les voitures neuves, les annonces d’occasion et Export les comptes et les bornes de recharge.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user } = Route.useRouteContext();
  const admin = useQuery(isAdminQueryOptions(user.id));
  const { onglet } = Route.useSearch();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Gestion du site</h1>
      {admin.isPending ? (
        <p className="mt-6 text-muted-foreground">Chargement…</p>
      ) : admin.isError ? (
        <p className="mt-6 text-muted-foreground">
          Vos droits n'ont pas pu être vérifiés. Rechargez la page pour réessayer.
        </p>
      ) : !admin.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Accès réservé</h2>
          <p className="mt-2 text-muted-foreground">
            Cette page est réservée à l'administrateur du site.
          </p>
          <Button asChild className="mt-4">
            <Link to="/">Retour à l'accueil</Link>
          </Button>
        </div>
      ) : (
        <Tabs
          value={onglet ?? "articles"}
          onValueChange={(tab) =>
            void navigate({ to: "/admin", search: tab === "articles" ? {} : { onglet: tab } })
          }
          className="mt-6"
        >
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="articles">Articles du blog</TabsTrigger>
            <TabsTrigger value="neuf">Voitures neuves thermiques</TabsTrigger>
            <TabsTrigger value="electrique">Voitures neuves électriques</TabsTrigger>
            <TabsTrigger value="annonces">Annonces occasion / Export</TabsTrigger>
            <TabsTrigger value="comptes">Comptes</TabsTrigger>
            <TabsTrigger value="bornes">Bornes de recharge</TabsTrigger>
            <TabsTrigger value="avis">Commentaires</TabsTrigger>
            <TabsTrigger value="applications">Applications</TabsTrigger>
            <TabsTrigger value="publicites">Publicités</TabsTrigger>
          </TabsList>
          <TabsContent value="publicites" className="mt-6">
            <AdvertisingAdmin />
          </TabsContent>
          <TabsContent value="applications" className="mt-6">
            <MobileAppLinksAdmin />
          </TabsContent>
          <TabsContent value="avis" className="mt-6">
            <ReviewsAdmin />
          </TabsContent>
          <TabsContent value="bornes" className="mt-6">
            <ChargingStationsAdmin />
          </TabsContent>
          <TabsContent value="annonces" className="mt-6">
            <ListingsAdmin />
          </TabsContent>
          <TabsContent value="comptes" className="mt-6">
            <AccountsAdmin adminId={user.id} />
          </TabsContent>
          <TabsContent value="articles" className="mt-6">
            <PostsAdmin userId={user.id} />
          </TabsContent>
          <TabsContent value="neuf" className="mt-6">
            <CarsAdmin userId={user.id} electricOnly={false} />
          </TabsContent>
          <TabsContent value="electrique" className="mt-6">
            <CarsAdmin userId={user.id} electricOnly />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

// Returns the uploaded photo's link, or "" when no photo was chosen.
async function uploadOptionalPhoto(userId: string, value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return "";
  if (!ACCEPTED_PHOTO_TYPES.includes(value.type))
    throw new Error("Format de photo non accepté (JPG, PNG ou WebP).");
  if (value.size > MAX_PHOTO_BYTES) throw new Error("La photo dépasse 5 Mo.");
  const [url] = await uploadListingPhotos(userId, [value]);
  return url ?? "";
}

function saveError(code: string, duplicate: string): Error {
  return new Error(code === "23505" ? duplicate : "L'enregistrement a échoué. Réessayez.");
}

const row =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3";

function PostsAdmin({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);
  const key = ["admin", "posts"];

  const posts = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("id,slug,title,published_at")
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

  const publish = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = blogFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const slug = slugify(parsed.data.title);
      if (!slug) throw new Error("Le titre doit contenir des lettres ou des chiffres.");
      const cover_url = await uploadOptionalPhoto(userId, form.get("photo"));
      const { error } = await supabase
        .from("blog_posts")
        .insert({ ...parsed.data, slug, cover_url, author_id: userId });
      if (error) throw saveError(error.code, "Un article porte déjà ce titre.");
    },
    onSuccess: async () => {
      toast.success("Article publié.");
      setFormKey((k) => k + 1);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("blog_posts").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
    },
    onSuccess: async () => {
      toast.success("Article supprimé.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="grid gap-8">
      <form
        key={formKey}
        onSubmit={(e) => {
          e.preventDefault();
          publish.mutate(new FormData(e.currentTarget));
        }}
        className="grid gap-4 rounded-2xl border border-border bg-card p-5"
      >
        <h2 className="text-xl font-bold">Nouvel article</h2>
        <div className="grid gap-1.5">
          <Label htmlFor="post-title">Titre</Label>
          <Input id="post-title" name="title" required maxLength={140} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="post-category">Rubrique</Label>
            <Select name="category" defaultValue="actualites">
              <SelectTrigger id="post-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BLOG_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="post-photo">Image (facultative)</Label>
            <Input
              id="post-photo"
              name="photo"
              type="file"
              accept={ACCEPTED_PHOTO_TYPES.join(",")}
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="post-excerpt">Résumé</Label>
          <Textarea id="post-excerpt" name="excerpt" required maxLength={300} rows={2} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="post-content">Texte de l'article</Label>
          <Textarea id="post-content" name="content" required maxLength={20000} rows={12} />
          <p className="text-sm text-muted-foreground">
            Laissez une ligne vide entre deux paragraphes. Pour un intertitre, commencez le
            paragraphe par « ## ».
          </p>
        </div>
        <Button type="submit" disabled={publish.isPending} className="justify-self-start">
          {publish.isPending ? "Publication…" : "Publier l'article"}
        </Button>
      </form>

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
                  <p className="text-sm text-muted-foreground">{formatDate(p.published_at)}</p>
                </div>
                <DeleteButton label={p.title} onConfirm={() => remove.mutate(p.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CarsAdmin({ userId, electricOnly }: { userId: string; electricOnly: boolean }) {
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);
  const key = ["admin", "new-cars", electricOnly ? "electrique" : "thermique"];

  const cars = useQuery({
    queryKey: key,
    queryFn: async () => {
      let query = supabase
        .from("new_cars")
        .select("id,slug,brand,model,price_from,dealer_name")
        .order("brand")
        .order("model")
        .order("id")
        .limit(500);
      query = electricOnly ? query.eq("fuel", "electrique") : query.neq("fuel", "electrique");
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data;
    },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: key });
    await queryClient.invalidateQueries({ queryKey: ["new-cars"] });
  }

  const add = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = newCarFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { versions: versionLines, power_hp, ...car } = parsed.data;
      const versions = parseVersionLines(versionLines);
      const slug = slugify(`${car.brand} ${car.model}`);
      if (!slug) throw new Error("Le modèle doit contenir des lettres ou des chiffres.");
      const image_url = await uploadOptionalPhoto(userId, form.get("photo"));
      const { data: created, error } = await supabase
        .from("new_cars")
        .insert({ ...car, slug, image_url, power_hp: power_hp ? Number(power_hp) : null })
        .select("id")
        .single();
      if (error) throw saveError(error.code, "Ce modèle est déjà au catalogue.");
      if (versions.length > 0) {
        const { error: versionsError } = await supabase.from("new_car_versions").insert(
          versions.map((v) => ({
            car_id: created.id,
            name: v.name,
            price: v.price,
            slug: slugify(v.name),
          })),
        );
        if (versionsError)
          throw new Error(
            "La voiture est ajoutée, mais ses versions n'ont pas pu être enregistrées. Ajoutez-les avec le bouton « Versions ».",
          );
      }
    },
    onSuccess: async () => {
      toast.success("Voiture ajoutée au catalogue.");
      setFormKey((k) => k + 1);
      await refresh();
    },
    onError: async (e) => {
      toast.error(e.message);
      await refresh();
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const car = await supabase
        .from("new_cars")
        .select("image_url, gallery_images")
        .eq("id", id)
        .maybeSingle();
      if (car.error) throw new Error("La suppression a échoué. Réessayez.");
      const versions = await supabase
        .from("new_car_versions")
        .select("image_url,gallery_images")
        .eq("car_id", id);
      if (versions.error) throw new Error("La suppression a échoué. Réessayez.");
      await removeStoredPhotos(versions.data.flatMap((v) => [v.image_url, ...v.gallery_images]));
      if (car.data) await removeStoredPhotos([car.data.image_url, ...car.data.gallery_images]);
      const { error } = await supabase.from("new_cars").delete().eq("id", id);
      if (error) throw new Error("La suppression a échoué. Réessayez.");
    },
    onSuccess: async () => {
      toast.success("Voiture retirée du catalogue.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="grid gap-8">
      <form
        key={formKey}
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate(new FormData(e.currentTarget));
        }}
        className="grid gap-4 rounded-2xl border border-border bg-card p-5"
      >
        <h2 className="text-xl font-bold">
          {electricOnly ? "Nouvelle voiture neuve électrique" : "Nouvelle voiture neuve thermique"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <BrandModelFields idPrefix="car-" brands={BRANDS.filter((b) => b !== "Autre")} />
          <div className="grid gap-1.5">
            <Label htmlFor="car-dealer">Concessionnaire</Label>
            <Select name="dealer_name" required>
              <SelectTrigger id="car-dealer" className="w-full">
                <SelectValue placeholder="Choisissez un concessionnaire" />
              </SelectTrigger>
              <SelectContent>
                {[...DEALERS]
                  .sort((a, b) => a.name.localeCompare(b.name, "fr"))
                  .map((dealer) => (
                    <SelectItem key={dealer.name} value={dealer.name}>
                      {dealer.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-body">Catégorie</Label>
            <Select name="body_type" defaultValue="citadine">
              <SelectTrigger id="car-body" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BODY_TYPES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-price">Prix à partir de (DT)</Label>
            <Input
              id="car-price"
              name="price_from"
              type="number"
              required
              min={1}
              step={1}
              inputMode="numeric"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-fuel">Carburant</Label>
            {electricOnly ? (
              <>
                <input type="hidden" name="fuel" value="electrique" />
                <Input id="car-fuel" value="Électrique" readOnly />
              </>
            ) : (
              <Select name="fuel" defaultValue="essence">
                <SelectTrigger id="car-fuel" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FUELS.filter((o) => o.value !== "electrique").map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-gearbox">Boîte de vitesses</Label>
            <Select name="gearbox" defaultValue="manuelle">
              <SelectTrigger id="car-gearbox" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GEARBOXES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-engine">Moteur (facultatif)</Label>
            <Input id="car-engine" name="engine" maxLength={80} placeholder="1.6 T-GDI" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-power">Puissance en ch (facultatif)</Label>
            <Input id="car-power" name="power_hp" inputMode="numeric" maxLength={4} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="car-photo">Photo (facultative)</Label>
          <Input id="car-photo" name="photo" type="file" accept={ACCEPTED_PHOTO_TYPES.join(",")} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="car-description">Présentation (facultative)</Label>
          <Textarea id="car-description" name="description" maxLength={3000} rows={4} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="car-versions">Versions et prix (facultatif)</Label>
          <Textarea
            id="car-versions"
            name="versions"
            rows={4}
            placeholder={"1.6 T-GDI Style ; 149900\n1.6 T-GDI GT Line ; 169900"}
          />
          <p className="text-sm text-muted-foreground">
            Une version par ligne, écrite « Nom ; prix ». Vous compléterez ensuite la fiche de
            chaque version avec le bouton « Versions ».
          </p>
        </div>
        <Button type="submit" disabled={add.isPending} className="justify-self-start">
          {add.isPending ? "Ajout…" : "Ajouter au catalogue"}
        </Button>
      </form>

      <section>
        <h2 className="text-xl font-bold">
          {electricOnly ? "Voitures électriques au catalogue" : "Voitures thermiques au catalogue"}
        </h2>
        {cars.isPending ? (
          <p className="mt-3 text-muted-foreground">Chargement…</p>
        ) : cars.isError ? (
          <p className="mt-3 text-muted-foreground">Le catalogue n'a pas pu être chargé.</p>
        ) : cars.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">
            {electricOnly
              ? "Aucune voiture neuve électrique pour le moment."
              : "Aucune voiture neuve thermique pour le moment."}
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {cars.data.map((c) => (
              <li key={c.id} className={row}>
                <div className="min-w-0">
                  <Link
                    to="/neuf/$slug"
                    params={{ slug: c.slug }}
                    className="block truncate font-semibold hover:underline"
                  >
                    {c.brand} {c.model}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    à partir de {formatPrice(c.price_from)}
                  </p>
                  <p className="text-sm text-muted-foreground">{c.dealer_name}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/admin/versions/$carId"
                      params={{ carId: c.id }}
                      aria-label={`Versions de ${c.brand} ${c.model}`}
                    >
                      Fiches et photos
                    </Link>
                  </Button>
                  <DeleteButton
                    label={`${c.brand} ${c.model}`}
                    onConfirm={() => remove.mutate(c.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
