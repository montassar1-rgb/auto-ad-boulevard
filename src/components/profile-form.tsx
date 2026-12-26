import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Globe, User, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EXPORT_REGIONS } from "@/lib/export-countries";
import { supabase } from "@/integrations/supabase/client";
import { firstError, signupProfileFormSchema } from "@/lib/listings";
import { OpeningHoursEditor } from "@/components/opening-hours-editor";
import { validateOpeningHours, type OpeningDay } from "@/lib/opening-hours";
import { uploadProfessionalLogo, validateProfessionalLogo } from "@/lib/professionals";

const TYPES = [
  {
    value: "particulier",
    label: "Particulier",
    text: "Je vends ma propre voiture.",
    icon: User,
  },
  {
    value: "garage",
    label: "Professionnel",
    text: "Je demande un compte professionnel, soumis à la validation de l’administrateur.",
    icon: Wrench,
  },
  {
    value: "export",
    label: "Professionnel export",
    text: "Je suis un professionnel en Europe, en Chine, en Corée du Sud ou dans un pays du Golfe et j’envoie des voitures en Tunisie. Compte soumis à la validation de l’administrateur.",
    icon: Globe,
  },
];

const SERVICE_TYPES = [
  {
    value: "service_particulier",
    label: "Particulier",
    text: "Je propose mes services automobiles à titre individuel.",
    icon: User,
  },
  {
    value: "service_pro",
    label: "Professionnel",
    text: "Je représente une entreprise de services automobiles (garage, lavage, pneus, location…).",
    icon: Wrench,
  },
];

/** `kind` limits the choices to car-seller accounts or to service accounts; without it, both families are offered. */
export function ProfileForm({ userId, kind }: { userId: string; kind?: "vehicules" | "services" }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState(kind === "services" ? "service_particulier" : "particulier");
  const groups = [
    ...(kind === "services" ? [] : [{ legend: kind ? "Vous êtes…" : "Compte vendeur de voitures", types: TYPES }]),
    ...(kind === "vehicules" ? [] : [{ legend: kind ? "Vous êtes…" : "Compte Services auto", types: SERVICE_TYPES }]),
  ];
  const service = type === "service_particulier" || type === "service_pro";
  const individual = type === "particulier" || type === "service_particulier";
  const servicePro = type === "service_pro";
  const [logo, setLogo] = useState<File | null>(null);
  const [hours, setHours] = useState<OpeningDay[]>([]);

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = signupProfileFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const pro = parsed.data.account_type === "service_pro";
      const opening_hours = pro ? validateOpeningHours(hours) : [];
      const { error } = await supabase
        .from("profiles")
        .insert({ id: userId, ...parsed.data, opening_hours });
      if (error) throw new Error("Votre profil n'a pas pu être enregistré. Réessayez.");
      // The logo can only be sent once the professional account exists.
      if (pro && logo) {
        try {
          const logo_path = await uploadProfessionalLogo(userId, logo);
          const saved = await supabase.from("profiles").update({ logo_path }).eq("id", userId).select("id");
          if (saved.error || !saved.data.length) throw new Error("logo");
        } catch {
          toast.warning("Compte créé, mais le logo n’a pas pu être envoyé. Ajoutez-le depuis « Mon compte ».");
        }
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      await queryClient.invalidateQueries({ queryKey: ["professionals"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "accounts"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
      className="grid gap-5 rounded-2xl border border-border bg-card p-6 shadow-card"
    >
      {groups.map((group) => (
      <fieldset key={group.legend}>
        <legend className="mb-2 text-sm font-medium">{group.legend}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {group.types.map((t) => (
            <label
              key={t.value}
              className="flex cursor-pointer gap-3 rounded-xl border-2 border-border p-4 transition-colors has-checked:border-primary has-checked:bg-accent"
            >
              <input
                type="radio"
                name="account_type"
                value={t.value}
                checked={type === t.value}
                onChange={() => setType(t.value)}
                className="sr-only"
              />
              <t.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="block font-semibold">{t.label}</span>
                <span className="block text-sm text-muted-foreground">{t.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      ))}
{service ? (
        <p className="text-sm text-muted-foreground">
          Un compte Services auto sert uniquement à proposer des services : il est indépendant des
          comptes vendeurs de voitures. Vos annonces de services sont publiées après validation par
          l’administrateur.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
        Les choix « Professionnel » et « Professionnel export » envoient une demande : votre compte
        reste en attente de validation par l’administrateur avant de déposer une annonce (et
        d’apparaître dans Showrooms pour un professionnel).
      </p>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="display_name">
          {individual ? "Votre nom (affiché sur vos annonces)" : "Nom de l’entreprise"}
        </Label>
        <Input
          id="display_name"
          name="display_name"
          required
          maxLength={80}
          placeholder={
            type === "export" ? "Euro Cars Export" : type === "service_pro" ? "Auto Services du Centre" : type === "garage" ? "Professionnel du Centre" : "Sami B."
          }
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="profile-phone">Téléphone</Label>
          <Input
            id="profile-phone"
            name="phone"
            type="tel"
            required
            maxLength={20}
            placeholder={type === "export" ? "+49 30 000 000" : "+216 20 000 000"}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="profile-city">Ville</Label>
          {type === "export" ? (
            <Input id="profile-city" name="city" required minLength={2} maxLength={60} />
          ) : (
            <CitySelect id="profile-city" required />
          )}
        </div>
        {type === "export" ? (
        <div className="grid gap-1.5">
          <Label htmlFor="profile-country">Pays</Label>
          <Select name="country" required>
            <SelectTrigger id="profile-country" className="w-full">
              <SelectValue placeholder="Choisir un pays" />
            </SelectTrigger>
            <SelectContent>
              {EXPORT_REGIONS.map((region) => (
                <SelectGroup key={region.value}>
                  <SelectLabel>{region.label}</SelectLabel>
                  {region.countries.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        ) : null}
      </div>
      {servicePro ? (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor="profile-logo">Logo de l’entreprise (facultatif)</Label>
            <Input
              id="profile-logo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const next = e.target.files?.[0] ?? null;
                try {
                  if (next) validateProfessionalLogo(next);
                  setLogo(next);
                } catch (error) {
                  e.target.value = "";
                  setLogo(null);
                  toast.error(error instanceof Error ? error.message : "Logo invalide");
                }
              }}
            />
            <p className="text-xs text-muted-foreground">
              JPG, PNG ou WebP, 2 Mo maximum. Il sera affiché sur vos annonces de services.
            </p>
          </div>
          <OpeningHoursEditor value={hours} onChange={setHours} />
        </>
      ) : null}
      {type === "export" ? (
        <p className="text-sm text-muted-foreground">
          Vos voitures, neuves ou d’occasion, apparaîtront dans la rubrique « Voiture Export » après
          validation par l’administrateur. Le pays choisi est affiché sur chacune de vos annonces.
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={save.isPending}>
        Continuer
      </Button>
    </form>
  );
}
