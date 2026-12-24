import { useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { REPORT_REASONS, canReportListing } from "@/lib/reports";

export function ReportListingButton({
  listingId,
  sellerId,
  status,
}: {
  listingId: string;
  sellerId: string;
  status: string;
}) {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("arnaque");
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("listing_reports")
        .insert({ listing_id: listingId, user_id: userId, reason, details: details.trim() });
      if (error?.code === "23505") throw new Error("Vous avez déjà signalé cette annonce.");
      if (error) throw new Error("Le signalement n’a pas pu être envoyé. Réessayez plus tard.");
    },
    onSuccess: () => {
      setOpen(false);
      setDetails("");
      toast.success("Merci, votre signalement a été transmis à l’administrateur.");
    },
    onError: (error) => toast.error(error.message),
  });
  if (!hydrated || loading || !canReportListing(user?.id ?? null, sellerId, status)) return null;
  const trigger = "mt-4 w-full text-muted-foreground";
  if (!user)
    return (
      <Button asChild variant="ghost" size="sm" className={trigger}>
        <Link to="/auth">
          <Flag /> Signaler cette annonce
        </Link>
      </Button>
    );
  return (
    <>
      <Button variant="ghost" size="sm" className={trigger} onClick={() => setOpen(true)}>
        <Flag /> Signaler cette annonce
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
          <DialogTitle>Signaler cette annonce</DialogTitle>
          <DialogDescription>
            Votre signalement est transmis à l’administrateur du site. Le vendeur n’en est pas informé.
          </DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              send.mutate(user.id);
            }}
          >
            <RadioGroup value={reason} onValueChange={setReason} aria-label="Motif du signalement">
              {REPORT_REASONS.map((item) => (
                <div key={item.value} className="flex items-center gap-3">
                  <RadioGroupItem value={item.value} id={`report-${item.value}`} />
                  <Label htmlFor={`report-${item.value}`} className="font-normal">
                    {item.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <div className="grid gap-2">
              <Label htmlFor="report-details">Précisions (facultatif)</Label>
              <Textarea
                id="report-details"
                value={details}
                maxLength={1000}
                rows={4}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={send.isPending}>
              {send.isPending ? "Envoi…" : "Envoyer le signalement"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
