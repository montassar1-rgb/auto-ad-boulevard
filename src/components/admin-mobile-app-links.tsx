import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { mobileAppLinksQueryOptions, mobileAppLinksSchema } from "@/lib/mobile-app-links";
import { firstError } from "@/lib/listings";

export function MobileAppLinksAdmin() {
  const links = useQuery(mobileAppLinksQueryOptions);
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const parsed = mobileAppLinksSchema.safeParse(Object.fromEntries(form));
      if (!parsed.success) throw new Error(firstError(parsed.error));
      const { error } = await supabase
        .from("mobile_app_links")
        .update(parsed.data)
        .eq("id", true)
        .select("id")
        .single();
      if (error)
        throw new Error(
          "Links could not be saved. Check your permissions and try again.",
        );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: mobileAppLinksQueryOptions.queryKey });
      toast.success("App links saved.");
    },
    onError: (error) => toast.error(error.message),
  });
  if (links.isPending) return <p>Loading links…</p>;
  if (links.isError)
    return (
      <div>
        <p>{links.error.message}</p>
        <Button variant="outline" onClick={() => void links.refetch()}>
          Try again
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
      <h2 className="text-xl font-bold">App links</h2>
      <p className="text-sm text-muted-foreground">
        These links appear in the homepage download section. Leave a field blank to show “Coming soon” for that platform. This does not create an app.
      </p>
      <div className="grid gap-1.5">
        <Label htmlFor="android-app-url">Android link — Google Play</Label>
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
        <Label htmlFor="ios-app-url">iOS link — App Store</Label>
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
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save links"}
      </Button>
    </form>
  );
}
