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
  const [name, setName] = useState("Ma recherche automobile");
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Connectez-vous pour enregistrer une recherche.");
      const { error } = await supabase.from("saved_searches").insert({ user_id: user.id, name: savedSearchName.parse(name), criteria: savedSearchCriteria(search) });
      if (error) throw error;
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["saved-searches"] });
      setOpen(false);
      toast.success("Recherche enregistrée.");
    },
    onError: (error) => toast.error("code" in error && error.code === "23505" ? "Cette recherche est déjà enregistrée." : "Impossible d’enregistrer cette recherche. Vérifiez son nom et réessayez."),
  });
  return <div className="mt-4 flex flex-wrap items-center gap-3">
    {!hydrated || loading ? <Button variant="outline" disabled><Bookmark /> Enregistrer ma recherche</Button> : user ? <>
      <Button variant="outline" onClick={() => setOpen(true)}><Bookmark /> Enregistrer ma recherche</Button>
      <Link to="/mes-recherches" className="text-sm font-semibold text-primary hover:underline">Mes alertes</Link>
    </> : <Button asChild variant="outline" className="min-h-11 h-auto whitespace-normal py-2"><Link to="/auth"><Bookmark /> Se connecter pour enregistrer une recherche</Link></Button>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
        <DialogTitle>Enregistrer ma recherche</DialogTitle>
        <DialogDescription>Retrouvez les nouvelles annonces validées correspondant à ces critères dans votre compte. L’envoi d’e-mails n’est pas encore disponible.</DialogDescription>
        <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="grid gap-3">
          <label htmlFor="saved-search-name" className="text-sm font-semibold">Nom de la recherche</label>
          <Input id="saved-search-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
          <Button type="submit" disabled={save.isPending || !savedSearchName.safeParse(name).success}>{save.isPending ? "Enregistrement…" : "Enregistrer"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
