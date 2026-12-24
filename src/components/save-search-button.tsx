import { useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { savedSearchCriteria, savedSearchName } from "@/lib/saved-searches";
import type { ListingSearch } from "@/lib/listings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function SaveSearchButton({ search }: { search: ListingSearch }) {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("My car search");
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to save a search.");
      const { error } = await supabase.from("saved_searches").insert({ user_id: user.id, name: savedSearchName.parse(name), criteria: savedSearchCriteria(search) });
      if (error) throw error;
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["saved-searches"] });
      setOpen(false);
      toast.success("Search saved.");
    },
    onError: (error) => toast.error("code" in error && error.code === "23505" ? "This search is already saved." : "Unable to save this search. Check its name and try again."),
  });
  return <div className="mt-4 flex flex-wrap items-center gap-3">
    {!hydrated || loading ? <Button variant="outline" disabled><Bookmark /> Save my search</Button> : user ? <>
      <Button variant="outline" onClick={() => setOpen(true)}><Bookmark /> Save my search</Button>
      <Link to="/mes-recherches" className="text-sm font-semibold text-primary hover:underline">My alerts</Link>
    </> : <Button asChild variant="outline" className="min-h-11 h-auto whitespace-normal py-2"><Link to="/auth"><Bookmark /> Sign in to save a search</Link></Button>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
        <DialogTitle>Save my search</DialogTitle>
        <DialogDescription>Find newly approved listings matching these criteria in your account. Email notifications are not available yet.</DialogDescription>
        <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="grid gap-3">
          <label htmlFor="saved-search-name" className="text-sm font-semibold">Search name</label>
          <Input id="saved-search-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
          <Button type="submit" disabled={save.isPending || !savedSearchName.safeParse(name).success}>{save.isPending ? "Saving…" : "Save"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
