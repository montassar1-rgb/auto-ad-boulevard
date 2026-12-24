import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Car, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { formatDate, formatPrice, sellerCanToggleSold, type Listing } from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";

export const Route = createFileRoute("/_authenticated/mes-annonces")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My listings — Sayara" },
      {
        name: "description",
        content:
          "Manage your car listings: edit, mark as sold or delete them.",
      },
      { property: "og:title", content: "My listings — Sayara" },
      {
        property: "og:description",
        content:
          "Manage your car listings: edit, mark as sold or delete them.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyListingsPage,
});

function MyListingsPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const key = ["my-listings", user.id];

  const listings = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Listing[]> => {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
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

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: key });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
  }

  const setStatus = useMutation({
    mutationFn: async (input: { id: string; status: string }) => {
      const { error } = await supabase
        .from("listings")
        .update({ status: input.status })
        .eq("id", input.id);
      if (error) throw new Error("The update failed. Try again.");
      return input.status;
    },
    onSuccess: async (status) => {
      await refresh();
      // A sold car put back on sale waits for the administrator again.
      if (status === "active")
        toast.success("Listing submitted for approval before going online again.");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const listing = await supabase.from("listings").select("images").eq("id", id).maybeSingle();
      if (listing.error) throw new Error("Deletion failed. Try again.");
      // The photo files go first: their links must stop working once the listing is removed.
      if (listing.data) await removeStoredPhotos(listing.data.images);
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw new Error("Deletion failed. Try again.");
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Listing deleted.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold sm:text-4xl">My listings</h1>
        <Button asChild variant="highlight">
          <Link to="/deposer">
            <Plus /> New listing
          </Link>
        </Button>
      </div>

      {listings.isPending ? (
        <p className="mt-8 text-muted-foreground">Loading…</p>
      ) : listings.isError ? (
        <p className="mt-8 text-muted-foreground">
          Your listings could not be loaded. Reload the page to try again.
        </p>
      ) : listings.data.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">You have no listings yet.</p>
          <Button asChild className="mt-4">
            <Link to="/deposer">Post my first listing</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4">
          {listings.data.map((l) => {
            const sold = l.status === "sold";
            const image = l.images[0];
            return (
              <li
                key={l.id}
                className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                  {image ? (
                    <img src={image} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Car className="size-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <ListingStatusBadge status={l.status} />
                  <Link
                    to="/annonces/$id"
                    params={{ id: l.id }}
                    className="mt-1 block truncate font-semibold hover:underline"
                  >
                    {l.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(l.price, l.currency)} · posted on {formatDate(l.created_at)}
                  </p>
                  {l.status === "pending" ? (
                    <p className="text-sm text-muted-foreground">
                      It will appear on the site once approved by the administrator.
                    </p>
                  ) : l.status === "rejected" ? (
                    <p className="text-sm text-muted-foreground">
                      This listing has not been approved by the administrator.
                    </p>
                  ) : l.status === "suspended" ? (
                    <p className="text-sm text-muted-foreground">
                      Your account is suspended: this listing is hidden.
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sellerCanToggleSold(l.status) && !suspended.data ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={setStatus.isPending}
                      onClick={() =>
                        setStatus.mutate({ id: l.id, status: sold ? "active" : "sold" })
                      }
                    >
                      {sold ? "Request relisting" : "Mark as sold"}
                    </Button>
                  ) : null}
                  {suspended.data ? null : (
                    <Button asChild variant="outline" size="sm">
                      <Link to="/mes-annonces/$id" params={{ id: l.id }}>
                        <Pencil /> Edit
                      </Link>
                    </Button>
                  )}
                  {suspended.data ? null : (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
                          <AlertDialogDescription>
                            « {l.title} ” will be permanently removed from the site.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => remove.mutate(l.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
