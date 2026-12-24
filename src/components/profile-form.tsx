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
import { countryLabel, EXPORT_REGIONS } from "@/lib/export-countries";
import { supabase } from "@/integrations/supabase/client";
import { firstError, signupProfileFormSchema } from "@/lib/listings";

const TYPES = [
  {
    value: "particulier",
    label: "Private seller",
    text: "I am selling my own car.",
    icon: User,
  },
  {
    value: "garage",
    label: "Professional",
    text: "I am requesting a professional account, subject to administrator approval.",
    icon: Wrench,
  },
  {
    value: "export",
    label: "Export professional",
    text: "I am a professional in Europe, China, South Korea or a Gulf country and ship cars to Tunisia. Account subject to administrator approval.",
    icon: Globe,
  },
];

export function ProfileForm({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState("particulier");

  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = signupProfileFormSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { error } = await supabase.from("profiles").insert({ id: userId, ...parsed.data });
      if (error) throw new Error("Your profile could not be saved. Try again.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      await queryClient.invalidateQueries({ queryKey: ["professionals"] });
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
      <fieldset>
        <legend className="mb-2 text-sm font-medium">You are…</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TYPES.map((t) => (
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
      <p className="text-sm text-muted-foreground">
        Choosing “Professional” or “Export professional” submits a request: your account requires administrator approval before posting listings (and appearing in Showrooms for professionals).
      </p>
      <div className="grid gap-1.5">
        <Label htmlFor="display_name">
          {type === "particulier" ? "Your name (displayed on your listings)" : "Business name"}
        </Label>
        <Input
          id="display_name"
          name="display_name"
          required
          maxLength={80}
          placeholder={
            type === "export" ? "Euro Cars Export" : type === "garage" ? "Central Motors" : "Sami B."
          }
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="profile-phone">Phone</Label>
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
          <Label htmlFor="profile-city">City</Label>
          {type === "export" ? (
            <Input id="profile-city" name="city" required minLength={2} maxLength={60} />
          ) : (
            <CitySelect id="profile-city" required />
          )}
        </div>
        {type === "export" ? (
        <div className="grid gap-1.5">
          <Label htmlFor="profile-country">Country</Label>
          <Select name="country" required>
            <SelectTrigger id="profile-country" className="w-full">
              <SelectValue placeholder="Choose a country" />
            </SelectTrigger>
            <SelectContent>
              {EXPORT_REGIONS.map((region) => (
                <SelectGroup key={region.value}>
                  <SelectLabel>{region.label}</SelectLabel>
                  {region.countries.map((c) => (
                    <SelectItem key={c} value={c}>
                      {countryLabel(c)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        ) : null}
      </div>
      {type === "export" ? (
        <p className="text-sm text-muted-foreground">
          Your new or used cars will appear in “Export cars” after administrator approval. The selected country appears on each listing.
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={save.isPending}>
        Continue
      </Button>
    </form>
  );
}
