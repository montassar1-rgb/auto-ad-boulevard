import { BlogAdmin } from "@/components/admin-blog";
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
  BODY_TYPES,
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

const TITLE = "Site management — Sayara";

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
          "Manage articles, new cars, used and export listings, accounts and charging stations.",
      },
      { property: "og:title", content: TITLE },
      {
        property: "og:description",
        content:
          "Manage articles, new cars, used and export listings, accounts and charging stations.",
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
      <h1 className="text-3xl font-extrabold sm:text-4xl">Site management</h1>
      {admin.isPending ? (
        <p className="mt-6 text-muted-foreground">Loading…</p>
      ) : admin.isError ? (
        <p className="mt-6 text-muted-foreground">
          Your permissions could not be verified. Reload the page to try again.
        </p>
      ) : !admin.data ? (
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold">Restricted access</h2>
          <p className="mt-2 text-muted-foreground">
            This page is reserved for the site administrator.
          </p>
          <Button asChild className="mt-4">
            <Link to="/">Back to home</Link>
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
            <TabsTrigger value="articles">Blog: articles and categories</TabsTrigger>
            <TabsTrigger value="neuf">New combustion-engine cars</TabsTrigger>
            <TabsTrigger value="electrique">New electric cars</TabsTrigger>
            <TabsTrigger value="annonces">Used / Export listings</TabsTrigger>
            <TabsTrigger value="comptes">Accounts</TabsTrigger>
            <TabsTrigger value="bornes">Charging stations</TabsTrigger>
            <TabsTrigger value="avis">Comments</TabsTrigger>
            <TabsTrigger value="applications">Apps</TabsTrigger>
            <TabsTrigger value="publicites">Advertisements</TabsTrigger>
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
            <BlogAdmin userId={user.id} />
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
    throw new Error("Unsupported photo format (JPG, PNG or WebP).");
  if (value.size > MAX_PHOTO_BYTES) throw new Error("The photo exceeds 5 MB.");
  const [url] = await uploadListingPhotos(userId, [value]);
  return url ?? "";
}

function saveError(code: string, duplicate: string): Error {
  return new Error(code === "23505" ? duplicate : "Saving failed. Try again.");
}

const row =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3";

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
      if (!slug) throw new Error("The model must contain letters or numbers.");
      const image_url = await uploadOptionalPhoto(userId, form.get("photo"));
      const { data: created, error } = await supabase
        .from("new_cars")
        .insert({ ...car, slug, image_url, power_hp: power_hp ? Number(power_hp) : null })
        .select("id")
        .single();
      if (error) throw saveError(error.code, "This model is already in the catalog.");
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
            "The car was added, but its trims could not be saved. Add them using the “Trims” button.",
          );
      }
    },
    onSuccess: async () => {
      toast.success("Car added to catalog.");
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
      if (car.error) throw new Error("Deletion failed. Try again.");
      const versions = await supabase
        .from("new_car_versions")
        .select("image_url,gallery_images")
        .eq("car_id", id);
      if (versions.error) throw new Error("Deletion failed. Try again.");
      await removeStoredPhotos(versions.data.flatMap((v) => [v.image_url, ...v.gallery_images]));
      if (car.data) await removeStoredPhotos([car.data.image_url, ...car.data.gallery_images]);
      const { error } = await supabase.from("new_cars").delete().eq("id", id);
      if (error) throw new Error("Deletion failed. Try again.");
    },
    onSuccess: async () => {
      toast.success("Car removed from catalog.");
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
          {electricOnly ? "New electric car" : "New combustion-engine car"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <BrandModelFields idPrefix="car-" brands={BRANDS.filter((b) => b !== "Other")} />
          <div className="grid gap-1.5">
            <Label htmlFor="car-dealer">Dealership</Label>
            <Select name="dealer_name" required>
              <SelectTrigger id="car-dealer" className="w-full">
                <SelectValue placeholder="Choose a dealership" />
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
            <Label htmlFor="car-body">Category</Label>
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
            <Label htmlFor="car-price">Starting price (TND)</Label>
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
            <Label htmlFor="car-fuel">Fuel</Label>
            {electricOnly ? (
              <>
                <input type="hidden" name="fuel" value="electrique" />
                <Input id="car-fuel" value="Electric" readOnly />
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
            <Label htmlFor="car-gearbox">Transmission</Label>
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
            <Label htmlFor="car-engine">Engine (optional)</Label>
            <Input id="car-engine" name="engine" maxLength={80} placeholder="1.6 T-GDI" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="car-power">Power in ch (optional)</Label>
            <Input id="car-power" name="power_hp" inputMode="numeric" maxLength={4} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="car-photo">Photo (optional)</Label>
          <Input id="car-photo" name="photo" type="file" accept={ACCEPTED_PHOTO_TYPES.join(",")} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="car-description">Overview (optional)</Label>
          <Textarea id="car-description" name="description" maxLength={3000} rows={4} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="car-versions">Trims and prices (optional)</Label>
          <Textarea
            id="car-versions"
            name="versions"
            rows={4}
            placeholder={"1.6 T-GDI Style ; 149900\n1.6 T-GDI GT Line ; 169900"}
          />
          <p className="text-sm text-muted-foreground">
            One trim per line, as “Name ; price”. Complete each trim’s specifications using the “Trims” button.
          </p>
        </div>
        <Button type="submit" disabled={add.isPending} className="justify-self-start">
          {add.isPending ? "Adding…" : "Add to catalog"}
        </Button>
      </form>

      <section>
        <h2 className="text-xl font-bold">
          {electricOnly ? "Electric cars in the catalog" : "Combustion-engine cars in the catalog"}
        </h2>
        {cars.isPending ? (
          <p className="mt-3 text-muted-foreground">Loading…</p>
        ) : cars.isError ? (
          <p className="mt-3 text-muted-foreground">The catalog could not be loaded.</p>
        ) : cars.data.length === 0 ? (
          <p className="mt-3 text-muted-foreground">
            {electricOnly
              ? "No new electric cars yet."
              : "No new combustion-engine cars yet."}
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
                    from {formatPrice(c.price_from)}
                  </p>
                  <p className="text-sm text-muted-foreground">{c.dealer_name}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/admin/versions/$carId"
                      params={{ carId: c.id }}
                      aria-label={`Trims for ${c.brand} ${c.model}`}
                    >
                      Specifications and photos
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
