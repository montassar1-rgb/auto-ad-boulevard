import { compressPhoto } from "@/lib/photos";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProfessionalLogo } from "@/components/professional-logo";
import { supabase } from "@/integrations/supabase/client";
import { firstError, type Profile } from "@/lib/listings";
import { logoUrl, professionalDetailsSchema, validateProfessionalLogo } from "@/lib/professionals";

export function ProfessionalProfileForm({ profile }: { profile: Profile }) {
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);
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
        if (error) throw new Error("The logo could not be uploaded. Try again.");
        uploaded = path;
      }
      const { data, error } = await supabase
        .from("profiles")
        .update({ ...parsed.data, logo_path: path })
        .eq("id", profile.id)
        .select("id");
      if (error || !data?.length) {
        if (uploaded) await supabase.storage.from("professional-logos").remove([uploaded]);
        throw new Error("Your profile could not be saved. Try again.");
      }
      if (profile.logo_path && profile.logo_path !== path) {
        const cleanup = await supabase.storage
          .from("professional-logos")
          .remove([profile.logo_path]);
        if (cleanup.error)
          toast.warning(
            "Profile saved, but the old logo could not be removed from storage.",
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
      ]);
      toast.success("Professional profile saved.");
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
      <h2 className="text-lg font-bold">My professional profile</h2>
      <p className="text-sm text-muted-foreground">
        Present your business in the professional directory. Your name, city and phone come from “My details”.
      </p>
      <ProfessionalLogo url={remove ? "" : (logo.data ?? "")} name={profile.display_name} />
      <div className="grid gap-1.5">
        <Label htmlFor="professional-logo">Business logo</Label>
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
              toast.error(error instanceof Error ? error.message : "Invalid logo");
            }
          }}
        />
        <p className="text-xs text-muted-foreground">
          JPG, PNG or WebP, 2 MB maximum. Use a logo you have permission to publish.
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
          Remove logo
        </Button>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="professional-address">Full business address</Label>
        <Input
          id="professional-address"
          name="full_address"
          required
          minLength={5}
          maxLength={300}
          defaultValue={profile.full_address}
          placeholder="Number, street, neighbourhood, postal code and city"
          autoComplete="street-address"
        />
      </div>
      <p className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">
        {approved.data === false
          ? "Your profile is awaiting administrator approval: it will appear in Showrooms once approved."
          : "Your profile appears in the Showrooms directory."}
        Your logo, full address, name and phone are visible to everyone there.
      </p>
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save my professional profile"}
      </Button>
    </form>
  );
}
