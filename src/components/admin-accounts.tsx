import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SellerBadge } from "@/components/seller-badge";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { accountDetailsSchema } from "@/lib/account";
import {
  ACCOUNT_TYPES,
  SELLER_TYPES,
  firstError,
  formatDate,
  profileFormSchema,
} from "@/lib/listings";

type Account = Database["public"]["Functions"]["admin_list_accounts"]["Returns"][number];

/** The administrator's view of seller accounts: edit a profile, suspend or reactivate an account. */
export function AccountsAdmin({ adminId }: { adminId: string }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [editing, setEditing] = useState<Account | null>(null);

  const accounts = useQuery({
    queryKey: ["admin", "accounts", search, type],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_accounts", {
        _search: search,
        _type: type === "all" ? "" : type,
      });
      if (error) throw new Error(error.message);
      return data;
    },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
  }

  const save = useMutation({
    mutationFn: async (input: { id: string; form: FormData; exportAccount: boolean }) => {
      // An export account keeps its type and country: only its contact details are edited here.
      const parsed = (input.exportAccount ? accountDetailsSchema : profileFormSchema).safeParse(
        Object.fromEntries(input.form),
      );
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { data, error } = await supabase
        .from("profiles")
        .update(parsed.data)
        .eq("id", input.id)
        .select("id");
      if (error || data.length === 0) throw new Error("Saving failed. Try again.");
    },
    onSuccess: async () => {
      toast.success("Account updated.");
      setEditing(null);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const suspend = useMutation({
    mutationFn: async (input: { id: string; suspended: boolean }) => {
      const result = input.suspended
        ? await supabase.from("suspended_accounts").insert({ user_id: input.id })
        : await supabase.from("suspended_accounts").delete().eq("user_id", input.id);
      if (result.error) throw new Error("The update failed. Try again.");
      return input.suspended;
    },
    onSuccess: async (suspended) => {
      toast.success(suspended ? "Account suspended." : "Account reactivated.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const approve = useMutation({
    mutationFn: async (input: { id: string; approved: boolean }) => {
      const result = input.approved
        ? await supabase.from("approved_professionals").insert({ user_id: input.id })
        : await supabase.from("approved_professionals").delete().eq("user_id", input.id);
      if (result.error) throw new Error("The update failed. Try again.");
      return input.approved;
    },
    onSuccess: async (approved) => {
      toast.success(
        approved
          ? "Account approved: it can now post listings."
          : "Approval removed: this account can no longer post listings.",
      );
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["professionals"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <section>
      <h2 className="text-xl font-bold">User accounts</h2>
      <p className="text-sm text-muted-foreground">
        Suspended accounts cannot post and their live listings are hidden. Professional and export sellers can post only after your approval; approved professionals appear in Showrooms.
      </p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const value = String(new FormData(e.currentTarget).get("q") ?? "");
          setSearch(value.replace(/[%_]/g, "").trim().slice(0, 60));
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="account-search">Name, email, phone or city</Label>
          <Input id="account-search" name="q" type="search" maxLength={60} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="account-type-filter">Account type</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger id="account-type-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              {ACCOUNT_TYPES.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {accounts.isPending ? (
        <p className="mt-4 text-muted-foreground">Loading…</p>
      ) : accounts.isError ? (
        <p className="mt-4 text-muted-foreground">Accounts could not be loaded.</p>
      ) : accounts.data.length === 0 ? (
        <p className="mt-4 text-muted-foreground">No matching accounts.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            {accounts.data.length} compte{accounts.data.length > 1 ? "s" : ""}
            {accounts.data.length === 500 ? "(the 500 most recent; refine your search)" : ""}
          </p>
          <ul className="mt-2 grid gap-2">
            {accounts.data.map((a) => (
              <li
                key={a.id}
                className="grid gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold">{a.display_name}</span>
                    <SellerBadge type={a.account_type} />
                    {a.suspended ? (
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                        Suspended
                      </span>
                    ) : null}
                    {(a.account_type === "garage" || a.account_type === "export") && !a.approved ? (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                        Awaiting approval
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {a.email || "Unknown email"} · {a.phone} · {a.city}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Joined on {formatDate(a.created_at)} · {a.listings_count} listing
                    {a.listings_count > 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Edit account ${a.display_name}`}
                    onClick={() => setEditing(a)}
                  >
                    Edit
                  </Button>
                  {a.account_type === "garage" || a.account_type === "export" ? (
                    <Button
                      size="sm"
                      variant={a.approved ? "outline" : "default"}
                      disabled={approve.isPending}
                      aria-label={
                        a.approved
                          ? `Remove approval for ${a.display_name}`
                          : `Approve professional seller ${a.display_name}`
                      }
                      onClick={() => approve.mutate({ id: a.id, approved: !a.approved })}
                    >
                      {a.approved ? "Remove approval" : "Approve"}
                    </Button>
                  ) : null}
                  {a.suspended ? (
                    <Button
                      size="sm"
                      disabled={suspend.isPending}
                      aria-label={`Reactivate account ${a.display_name}`}
                      onClick={() => suspend.mutate({ id: a.id, suspended: false })}
                    >
                      Reactivate
                    </Button>
                  ) : a.id !== adminId ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Suspend account ${a.display_name}`}
                        >
                          Suspend
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Suspend “ {a.display_name} » ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This account will no longer be able to post, and its live listings will be hidden. You can reactivate it at any time.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => suspend.mutate({ id: a.id, suspended: true })}
                          >
                            Suspend
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => (open ? null : setEditing(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit account</DialogTitle>
            <DialogDescription>
              {editing?.email || "Seller account"} — the name and type appear on their listings.
            </DialogDescription>
          </DialogHeader>
          {editing ? (
            <form
              key={editing.id}
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate({
                  id: editing.id,
                  form: new FormData(e.currentTarget),
                  exportAccount: editing.account_type === "export",
                });
              }}
            >
              {editing.account_type === "export" ? (
                <p className="text-sm text-muted-foreground">
                  Account type: <span className="font-semibold text-foreground">Export professional</span>
                </p>
              ) : (
                <div className="grid gap-1.5">
                  <Label htmlFor="account-type">Account type</Label>
                  <Select name="account_type" defaultValue={editing.account_type}>
                    <SelectTrigger id="account-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SELLER_TYPES.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="account-name">Display name</Label>
                <Input
                  id="account-name"
                  name="display_name"
                  required
                  maxLength={80}
                  defaultValue={editing.display_name}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="account-phone">Phone</Label>
                <Input
                  id="account-phone"
                  name="phone"
                  type="tel"
                  required
                  maxLength={20}
                  defaultValue={editing.phone}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="account-city">City</Label>
                {editing.account_type === "export" ? (
                  <Input
                    id="account-city"
                    name="city"
                    required
                    minLength={2}
                    maxLength={60}
                    defaultValue={editing.city}
                  />
                ) : (
                  <CitySelect id="account-city" required defaultValue={editing.city} />
                )}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  Save
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
