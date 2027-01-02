import { compressPhoto } from "@/lib/photos";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OpeningHoursEditor } from "@/components/opening-hours-editor";
import { ProfessionalLogo } from "@/components/professional-logo";
import { supabase } from "@/integrations/supabase/client";
import { firstError, type Profile } from "@/lib/listings";
import { parseOpeningHours, validateOpeningHours } from "@/lib/opening-hours";
import { logoUrl, professionalDetailsSchema, validateProfessionalLogo } from "@/lib/professionals";

export function ProfessionalProfileForm({ profile }: { profile: Profile }) {
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);
  const [hours, setHours] = useState(() => parseOpeningHours(profile.opening_hours));
  const logo = useQuery({
    queryKey: ["professional-logo", profile.logo_path],
    queryFn: () => logoUrl(profile.logo_path),
  });
  // The administrator approves each professional before the directory shows them.
  const approved = useQuery({
    queryKey: ["profile", profile.id, "approved"],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase
        .from("approved_professionals")
        .select("user_id")
        .eq("user_id", profile.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data !== null;
    },
  });
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = professionalDetailsSchema.safeParse({
        full_address: form.get("full_address"),
      });
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const opening_hours = validateOpeningHours(hours);
      let path = remove ? "" : profile.logo_path;
      let uploaded = "";
      if (file) {
        validateProfessionalLogo(file);
        const logo = await compressPhoto(file, 512);
        const ext = logo.type === "image/png" ? "png" : logo.type === "image/webp" ? "webp" : "jpg";
        path = `${profile.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("professional-logos")
          .upload(path, logo, { contentType: logo.type });
        if (error) throw new Error("Le logo n’a pas pu être envoyé. Réessayez.");
        uploaded = path;
      }
      const { data, error } = await supabase
        .from("profiles")
        .update({ ...parsed.data, logo_path: path, opening_hours })
        .eq("id", profile.id)
        .select("id");
      if (error || !data?.length) {
        if (uploaded) await supabase.storage.from("professional-logos").remove([uploaded]);
        throw new Error("Votre fiche n’a pas pu être enregistrée. Réessayez.");
      }
      if (profile.logo_path && profile.logo_path !== path) {
        const cleanup = await supabase.storage
          .from("professional-logos")
          .remove([profile.logo_path]);
        if (cleanup.error)
          toast.warning(
            "Fiche enregistrée, mais l’ancien logo n’a pas pu être retiré du stockage.",
          );
      }
    },
    onSuccess: async () => {
      setFile(null);
      setRemove(false);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["profile", profile.id] }),
        client.invalidateQueries({ queryKey: ["professionals"] }),
        client.invalidateQueries({ queryKey: ["professional-logo"] }),
        client.invalidateQueries({ queryKey: ["services"] }),
        client.invalidateQueries({ queryKey: ["my-services"] }),
      ]);
      toast.success("Fiche professionnelle enregistrée.");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      className="grid gap-4 rounded-2xl border border-border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
    >
      <h2 className="text-lg font-bold">Ma fiche professionnelle</h2>
      <p className="text-sm text-muted-foreground">
        Présentez votre entreprise dans l’annuaire des professionnels. Votre nom, votre ville et
        votre téléphone proviennent de « Mes informations ».
      </p>
      <ProfessionalLogo url={remove ? "" : (logo.data ?? "")} name={profile.display_name} />
      <div className="grid gap-1.5">
        <Label htmlFor="professional-logo">Logo de l’entreprise</Label>
        <Input
          id="professional-logo"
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
          {approved.data === false
            ? " Il sera visible par les visiteurs dès l’approbation de votre fiche."
            : ""}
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
      <div className="grid gap-1.5">
        <Label htmlFor="professional-address">Adresse complète de l’entreprise</Label>
        <Input
          id="professional-address"
          name="full_address"
          required
          minLength={5}
          maxLength={300}
          defaultValue={profile.full_address}
          placeholder="Numéro, rue, quartier, code postal et ville"
          autoComplete="street-address"
        />
      </div>
      <OpeningHoursEditor value={hours} onChange={setHours} />
      <p className="text-xs text-muted-foreground">
        Vos horaires de travail sont affichés sur vos annonces de services.
      </p>
      <p className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">
        {approved.data === false
          ? "Votre fiche est en attente d’approbation par l’administrateur : elle apparaîtra dans l’annuaire Showrooms dès son accord. "
          : "Votre fiche apparaît dans l’annuaire Showrooms. "}
        Votre logo, votre adresse complète, votre nom et votre téléphone y sont visibles par tous.
      </p>
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Enregistrement…" : "Enregistrer ma fiche professionnelle"}
      </Button>
    </form>
  );
}
