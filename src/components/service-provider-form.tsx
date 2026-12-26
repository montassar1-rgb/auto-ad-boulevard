import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OpeningHoursEditor } from "@/components/opening-hours-editor";
import { ProfessionalLogo } from "@/components/professional-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/listings";
import { parseOpeningHours, validateOpeningHours } from "@/lib/opening-hours";
import { logoUrl, uploadProfessionalLogo, validateProfessionalLogo } from "@/lib/professionals";

/** Logo and opening hours of a professional Services auto account, shown on its service ads. */
export function ServiceProviderForm({ profile }: { profile: Profile }) {
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);
  const [hours, setHours] = useState(() => parseOpeningHours(profile.opening_hours));
  const logo = useQuery({
    queryKey: ["professional-logo", profile.logo_path],
    queryFn: () => logoUrl(profile.logo_path),
  });
  const save = useMutation({
    mutationFn: async () => {
      const opening_hours = validateOpeningHours(hours);
      let path = remove ? "" : profile.logo_path;
      let uploaded = "";
      if (file) {
        path = await uploadProfessionalLogo(profile.id, file);
        uploaded = path;
      }
      const { data, error } = await supabase
        .from("profiles")
        .update({ opening_hours, logo_path: path })
        .eq("id", profile.id)
        .select("id");
      if (error || !data.length) {
        if (uploaded) await supabase.storage.from("professional-logos").remove([uploaded]);
        throw new Error("Votre fiche n’a pas pu être enregistrée. Réessayez.");
      }
      if (profile.logo_path && profile.logo_path !== path) {
        const cleanup = await supabase.storage
          .from("professional-logos")
          .remove([profile.logo_path]);
        if (cleanup.error)
          toast.warning("Fiche enregistrée, mais l’ancien logo n’a pas pu être retiré du stockage.");
      }
    },
    onSuccess: async () => {
      setFile(null);
      setRemove(false);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["profile", profile.id] }),
        client.invalidateQueries({ queryKey: ["professional-logo"] }),
        client.invalidateQueries({ queryKey: ["services"] }),
        client.invalidateQueries({ queryKey: ["my-services"] }),
      ]);
      toast.success("Logo et horaires enregistrés.");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      className="grid gap-4 rounded-2xl border border-border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h2 className="text-lg font-bold">Logo et horaires de travail</h2>
      <p className="text-sm text-muted-foreground">
        Votre logo et vos horaires sont affichés sur toutes vos annonces de services.
      </p>
      <ProfessionalLogo url={remove ? "" : (logo.data ?? "")} name={profile.display_name} />
      <div className="grid gap-1.5">
        <Label htmlFor="service-logo">Logo de l’entreprise</Label>
        <Input
          id="service-logo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const next = e.target.files?.[0];
            if (!next) return;
            try {
              validateProfessionalLogo(next);
              setFile(next);
              setRemove(false);
            } catch (error) {
              e.target.value = "";
              setFile(null);
              toast.error(error instanceof Error ? error.message : "Logo invalide");
            }
          }}
        />
        <p className="text-xs text-muted-foreground">
          JPG, PNG ou WebP, 2 Mo maximum. Utilisez un logo que vous êtes autorisé à publier.
        </p>
      </div>
      {profile.logo_path && !remove ? (
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => {
            setRemove(true);
            setFile(null);
          }}
        >
          Retirer le logo
        </Button>
      ) : null}
      <OpeningHoursEditor value={hours} onChange={setHours} />
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Enregistrement…" : "Enregistrer le logo et les horaires"}
      </Button>
    </form>
  );
}
