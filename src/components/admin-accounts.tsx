import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { SellerBadge } from "@/components/seller-badge";
import { ProfessionalLogo } from "@/components/professional-logo";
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
import { accountDetailsSchema, adminAccountUpdateArgs } from "@/lib/account";
import { deleteAccount } from "@/lib/account-deletion.functions";
import { logoUrl, uploadProfessionalLogo, validateProfessionalLogo } from "@/lib/professionals";
import { requestCloudAccountDeletion, usesExternalAccountDeletion } from "@/lib/account-deletion-client";
import {
  ACCOUNT_TYPES,
  SELLER_TYPES,
  SERVICE_ACCOUNT_TYPES,
  firstError,
  formatDate,
  profileFormSchema,
} from "@/lib/listings";

type Account = Database["public"]["Functions"]["admin_list_accounts"]["Returns"][number];

/** The administrator's view of seller accounts: edit a profile, suspend, reactivate or permanently delete an account. */
export function AccountsAdmin({
  adminId,
  scope,
}: {
  adminId: string;
  /** Car-seller accounts and service accounts are managed in separate places. */
  scope: "vehicules" | "services";
}) {
  const services = scope === "services";
  const typeChoices = services ? SERVICE_ACCOUNT_TYPES : ACCOUNT_TYPES;
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [editing, setEditing] = useState<Account | null>(null);

  const accounts = useQuery({
    queryKey: ["admin", "accounts", scope, search, type],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_list_accounts", {
        _search: search,
        _type: type === "all" ? scope : type,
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
      // Members' profiles are not readable by the administrator: the edit goes through a scoped action.
      const { error } = await supabase.rpc(
        "admin_update_account",
        adminAccountUpdateArgs(input.id, parsed.data),
      );
      if (error) throw new Error("L'enregistrement a échoué. Réessayez.");
    },
    onSuccess: async () => {
      toast.success("Compte mis à jour.");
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
      if (result.error) throw new Error("La modification a échoué. Réessayez.");
      return input.suspended;
    },
    onSuccess: async (suspended) => {
      toast.success(suspended ? "Compte suspendu." : "Compte réactivé.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteAccountFn = useServerFn(deleteAccount);
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const result = await (async () => {
        if (!usesExternalAccountDeletion(window.location.origin)) {
          return deleteAccountFn({ data: { userId: id } });
        }
        const { data, error } = await supabase.auth.getSession();
        if (error || !data.session) throw new Error("Veuillez vous reconnecter.");
        return requestCloudAccountDeletion(id, data.session.access_token);
      })();
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      toast.success("Compte supprimé définitivement.");
      // Listings, conversations, reviews and the professionals directory may all have changed.
      await queryClient.invalidateQueries();
    },
    onError: (e) => toast.error(e.message || "La suppression a échoué. Réessayez."),
  });

  const approve = useMutation({
    mutationFn: async (input: { id: string; approved: boolean }) => {
      const result = input.approved
        ? await supabase.from("approved_professionals").insert({ user_id: input.id })
        : await supabase.from("approved_professionals").delete().eq("user_id", input.id);
      if (result.error) throw new Error("La modification a échoué. Réessayez.");
      return input.approved;
    },
    onSuccess: async (approved) => {
      toast.success(
        approved
          ? "Compte approuvé : il peut déposer des annonces."
          : "Approbation retirée : il ne peut plus déposer d’annonce.",
      );
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["professionals"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <section>
      <h2 className="text-xl font-bold">{services ? "Comptes Services auto" : "Comptes utilisateurs"}</h2>
      {services ? (
        <p className="text-sm text-muted-foreground">
          Comptes particuliers et professionnels qui proposent des services, indépendants des
          comptes vendeurs de voitures. Un compte suspendu ne peut plus publier et ses annonces en
          ligne sont masquées ; un compte supprimé est effacé définitivement avec ses annonces.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
        Un compte suspendu ne peut plus publier et ses annonces en ligne sont masquées ; un compte
        supprimé est effacé définitivement avec ses annonces. Un
        professionnel dépose des annonces seulement après votre approbation ;
        un professionnel approuvé apparaît dans Showrooms.
      </p>
      )}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const value = String(new FormData(e.currentTarget).get("q") ?? "");
          setSearch(value.replace(/[%_]/g, "").trim().slice(0, 60));
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="account-search">Nom, e-mail, téléphone ou ville</Label>
          <Input id="account-search" name="q" type="search" maxLength={60} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="account-type-filter">Type de compte</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger id="account-type-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les comptes</SelectItem>
              {typeChoices.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" variant="outline">
          Rechercher
        </Button>
      </form>

      {accounts.isPending ? (
        <p className="mt-4 text-muted-foreground">Chargement…</p>
      ) : accounts.isError ? (
        <p className="mt-4 text-muted-foreground">Les comptes n'ont pas pu être chargés.</p>
      ) : accounts.data.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Aucun compte ne correspond.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            {accounts.data.length} compte{accounts.data.length > 1 ? "s" : ""}
            {accounts.data.length === 500 ? " (les 500 plus récents ; affinez la recherche)" : ""}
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
                        Suspendu
                      </span>
                    ) : null}
                    {(a.account_type === "garage" || a.account_type === "export") && !a.approved ? (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                        À approuver
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {a.email || "E-mail inconnu"} · {a.phone} · {a.city}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Inscrit le {formatDate(a.created_at)} · {a.listings_count} annonce
                    {a.listings_count > 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Modifier le compte ${a.display_name}`}
                    onClick={() => setEditing(a)}
                  >
                    Modifier
                  </Button>
                  {a.account_type === "garage" || a.account_type === "export" ? (
                    <Button
                      size="sm"
                      variant={a.approved ? "outline" : "default"}
                      disabled={approve.isPending}
                      aria-label={
                        a.approved
                          ? `Retirer l’approbation de ${a.display_name}`
                          : `Approuver le professionnel ${a.display_name}`
                      }
                      onClick={() => approve.mutate({ id: a.id, approved: !a.approved })}
                    >
                      {a.approved ? "Retirer l’approbation" : "Approuver"}
                    </Button>
                  ) : null}
                  {a.suspended ? (
                    <Button
                      size="sm"
                      disabled={suspend.isPending}
                      aria-label={`Réactiver le compte ${a.display_name}`}
                      onClick={() => suspend.mutate({ id: a.id, suspended: false })}
                    >
                      Réactiver
                    </Button>
                  ) : a.id !== adminId ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Suspendre le compte ${a.display_name}`}
                        >
                          Suspendre
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Suspendre « {a.display_name} » ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Ce compte ne pourra plus publier et ses annonces en ligne seront
                            masquées. Vous pourrez le réactiver à tout moment.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => suspend.mutate({ id: a.id, suspended: true })}
                          >
                            Suspendre
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : null}
                  {a.id !== adminId ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={remove.isPending}
                          aria-label={`Supprimer le compte ${a.display_name}`}
                        >
                          Supprimer
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Supprimer définitivement « {a.display_name} » ?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Le compte, ses {a.listings_count} annonce
                            {a.listings_count > 1 ? "s" : ""} et leurs photos, ses messages, ses
                            avis, ses favoris et ses recherches enregistrées seront effacés. Cette
                            action est irréversible ; pour un retrait temporaire, utilisez
                            « Suspendre ».
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction onClick={() => remove.mutate(a.id)}>
                            Supprimer définitivement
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
            <DialogTitle>Modifier le compte</DialogTitle>
            <DialogDescription>
              {editing?.email || "Compte vendeur"} — le nom et le type sont repris sur ses annonces.
            </DialogDescription>
          </DialogHeader>
          {editing && (editing.account_type === "garage" || editing.account_type === "service_pro") ? (
            <AccountLogo key={editing.id} id={editing.id} name={editing.display_name} />
          ) : null}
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
                  Type de compte : <span className="font-semibold text-foreground">Professionnel export</span>
                </p>
              ) : (
                <div className="grid gap-1.5">
                  <Label htmlFor="account-type">Type de compte</Label>
                  <Select name="account_type" defaultValue={editing.account_type}>
                    <SelectTrigger id="account-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(services ? SERVICE_ACCOUNT_TYPES : SELLER_TYPES).map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="account-name">Nom affiché</Label>
                <Input
                  id="account-name"
                  name="display_name"
                  required
                  maxLength={80}
                  defaultValue={editing.display_name}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="account-phone">Téléphone</Label>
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
                <Label htmlFor="account-city">Ville</Label>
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
                  Annuler
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  Enregistrer
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** The administrator adds, replaces or removes a professional's logo; the change is saved at once. */
function AccountLogo({ id, name }: { id: string; name: string }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const key = ["admin", "account-logo", id];
  // Members' profiles are not readable by the administrator: the path comes from a scoped action.
  const logo = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_account_logo", { _user_id: id });
      if (error) throw new Error(error.message);
      return { path: data, url: await logoUrl(data) };
    },
  });
  const change = useMutation({
    mutationFn: async (next: File | null) => {
      const path = next ? await uploadProfessionalLogo(id, next) : "";
      const { data: old, error } = await supabase.rpc("admin_set_account_logo", {
        _user_id: id,
        _path: path,
      });
      if (error) {
        if (path) await supabase.storage.from("professional-logos").remove([path]);
        throw new Error("Le logo n’a pas pu être enregistré. Réessayez.");
      }
      if (old && old !== path) {
        const cleanup = await supabase.storage.from("professional-logos").remove([old]);
        if (cleanup.error)
          toast.warning("Logo enregistré, mais l’ancien n’a pas pu être retiré du stockage.");
      }
      return next !== null;
    },
    onSuccess: async (added) => {
      setFile(null);
      toast.success(added ? "Logo enregistré." : "Logo retiré.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: ["profile", id] }),
        queryClient.invalidateQueries({ queryKey: ["professionals"] }),
        queryClient.invalidateQueries({ queryKey: ["professional-logo"] }),
        queryClient.invalidateQueries({ queryKey: ["services"] }),
      ]);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
      <ProfessionalLogo url={logo.data?.url ?? ""} name={name} />
      <div className="grid min-w-0 gap-2">
        <Label htmlFor="account-logo">Logo de l’entreprise</Label>
        <Input
          key={logo.data?.path ?? ""}
          id="account-logo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const next = e.target.files?.[0];
            if (!next) return;
            try {
              validateProfessionalLogo(next);
              setFile(next);
            } catch (error) {
              e.target.value = "";
              setFile(null);
              toast.error(error instanceof Error ? error.message : "Logo invalide");
            }
          }}
        />
        <p className="text-xs text-muted-foreground">
          JPG, PNG ou WebP, 2 Mo maximum. Le logo est enregistré dès que vous cliquez sur
          « Enregistrer le logo ».
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!file || change.isPending}
            onClick={() => change.mutate(file)}
          >
            {change.isPending ? "Enregistrement…" : "Enregistrer le logo"}
          </Button>
          {logo.data?.path ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
            >
              Retirer le logo
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
