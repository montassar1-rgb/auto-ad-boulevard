import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DeleteButton } from "@/components/delete-button";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  ACCOUNT_TYPES,
  LISTING_STATUSES,
  formatDate,
  formatPrice,
  optionLabel,
} from "@/lib/listings";
import { removeStoredPhotos } from "@/lib/photos";

const PAGE_SIZE = 20;

/** The administrator's view of every local and export listing: accept, refuse, edit or delete. */
export function ListingsAdmin() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);

  const listings = useQuery({
    queryKey: ["admin", "listings", status, page],
    queryFn: async () => {
      let query = supabase
        .from("listings")
        .select("id,title,price,currency,status,seller_name,seller_type,city,created_at", {
          count: "exact",
        });
      if (status !== "all") query = query.eq("status", status);
      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .order("id")
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      if (error) {
        if (error.code === "PGRST103") return { items: [], count: 0 };
        throw new Error(error.message);
      }
      return { items: data, count: count ?? data.length };
    },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    await queryClient.invalidateQueries({ queryKey: ["my-listings"] });
  }

  const decide = useMutation({
    mutationFn: async (input: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from("listings")
        .update({ status: input.status })
        .eq("id", input.id)
        .select("id");
      if (error || data.length === 0) throw new Error("The update failed. Try again.");
      return input.status;
    },
    onSuccess: async (next) => {
      toast.success(
        next === "active" ? "Listing approved: it is now online." : "Listing rejected.",
      );
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const listing = await supabase.from("listings").select("images").eq("id", id).maybeSingle();
      if (listing.error) throw new Error("Deletion failed. Try again.");
      if (listing.data) await removeStoredPhotos(listing.data.images);
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw new Error("Deletion failed. Try again.");
    },
    onSuccess: async () => {
      toast.success("Listing deleted.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Used and export listings</h2>
          <p className="text-sm text-muted-foreground">
            Approve pending listings to publish them in Used cars or Export cars. Fictional examples on the Export page are not listings awaiting approval.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="listing-status-filter">Show</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="listing-status-filter" className="w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LISTING_STATUSES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
              <SelectItem value="all">All listings</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {listings.isPending ? (
        <p className="mt-4 text-muted-foreground">Loading…</p>
      ) : listings.isError ? (
        <p className="mt-4 text-muted-foreground">Listings could not be loaded.</p>
      ) : listings.data.items.length === 0 ? (
        <p className="mt-4 text-muted-foreground">No listings in this list.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            {listings.data.count} listing{listings.data.count > 1 ? "s" : ""}
          </p>
          <ul className="mt-2 grid gap-2">
            {listings.data.items.map((l) => (
              <li
                key={l.id}
                className="grid gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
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
                    {formatPrice(l.price, l.currency)} · {l.seller_name} (
                    {optionLabel(ACCOUNT_TYPES, l.seller_type).toLowerCase()}) · {l.city} ·{" "}
                    {formatDate(l.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {l.status === "pending" || l.status === "rejected" ? (
                    <Button
                      size="sm"
                      disabled={decide.isPending}
                      aria-label={`Approve ${l.title}`}
                      onClick={() => decide.mutate({ id: l.id, status: "active" })}
                    >
                      Approve
                    </Button>
                  ) : null}
                  {l.status === "pending" || l.status === "active" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={decide.isPending}
                      aria-label={`Reject ${l.title}`}
                      onClick={() => decide.mutate({ id: l.id, status: "rejected" })}
                    >
                      {l.status === "active" ? "Remove from site" : "Reject"}
                    </Button>
                  ) : null}
                  <Button asChild size="sm" variant="outline">
                    <Link
                      to="/admin/annonces/$id"
                      params={{ id: l.id }}
                      aria-label={`Edit ${l.title}`}
                    >
                      Edit
                    </Link>
                  </Button>
                  <DeleteButton label={l.title} onConfirm={() => remove.mutate(l.id)} />
                </div>
              </li>
            ))}
          </ul>
          <Pager
            page={page}
            pageCount={Math.ceil(listings.data.count / PAGE_SIZE)}
            onPage={setPage}
          />
        </>
      )}
    </section>
  );
}
