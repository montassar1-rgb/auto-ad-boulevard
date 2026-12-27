import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { mobileAppLinksQueryOptions, applicationsLinksSchema } from "@/lib/mobile-app-links";
import { firstError } from "@/lib/listings";

export function MobileAppLinksAdmin() {
  const links = useQuery(mobileAppLinksQueryOptions);
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = applicationsLinksSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { error } = await supabase
        .from("mobile_app_links")
        .update(parsed.data)
        .eq("id", true)
        .select("id")
        .single();
      if (error)
        throw new Error(
          "Les liens n’ont pas pu être enregistrés. Vérifiez vos droits et réessayez.",
        );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: mobileAppLinksQueryOptions.queryKey });
      toast.success("Liens des applications et réseaux sociaux enregistrés.");
    },
    onError: (error) => toast.error(error.message),
  });
  if (links.isPending) return <p>Chargement des liens…</p>;
  if (links.isError)
    return (
      <div>
        <p>{links.error.message}</p>
        <Button variant="outline" onClick={() => void links.refetch()}>
          Réessayer
        </Button>
      </div>
    );
  return (
    <form
      className="grid gap-5 rounded-2xl border border-border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(new FormData(event.currentTarget));
      }}
    >
      <h2 className="text-xl font-bold">Liens des applications</h2>
      <p className="text-sm text-muted-foreground">
        Ces liens alimentent la section de téléchargement sur l’accueil et les boutons du pied de page. Laissez un champ vide pour
        afficher « Bientôt disponible » sur cette plateforme. Cela ne crée pas l’application.
      </p>
      <div className="grid gap-1.5">
        <Label htmlFor="android-app-url">Lien Android — Google Play</Label>
        <Input
          id="android-app-url"
          name="android_url"
          type="url"
          maxLength={2000}
          defaultValue={links.data.android_url}
          placeholder="https://play.google.com/store/apps/details?id=…"
          disabled={save.isPending}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="ios-app-url">Lien iOS — App Store</Label>
        <Input
          id="ios-app-url"
          name="ios_url"
          type="url"
          maxLength={2000}
          defaultValue={links.data.ios_url}
          placeholder="https://apps.apple.com/…/id…"
          disabled={save.isPending}
        />
      </div>
      <h2 className="text-xl font-bold">Réseaux sociaux</h2>
      <p className="text-sm text-muted-foreground">
        Vos pages apparaissent sur l’accueil, à côté du téléchargement de l’application.
        Laissez un champ vide si vous ne souhaitez pas ajouter ce lien.
      </p>
      {[
        { field: "facebook_url" as const, name: "Facebook", placeholder: "https://www.facebook.com/votre-page" },
        { field: "instagram_url" as const, name: "Instagram", placeholder: "https://www.instagram.com/votre-compte/" },
        { field: "tiktok_url" as const, name: "TikTok", placeholder: "https://www.tiktok.com/@votre-compte" },
      ].map((network) => (
        <div key={network.field} className="grid gap-1.5">
          <Label htmlFor={network.field}>Lien {network.name}</Label>
          <Input id={network.field} name={network.field} type="url" maxLength={2000}
            defaultValue={links.data[network.field]} placeholder={network.placeholder} disabled={save.isPending} />
        </div>
      ))}
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Enregistrement…" : "Enregistrer les liens"}
      </Button>
    </form>
  );
}
