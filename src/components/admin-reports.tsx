import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/delete-button";
import { formatDate, optionLabel } from "@/lib/listings";
import { REPORT_REASONS } from "@/lib/reports";
import { slugParam } from "@/lib/seo";

const FAILED = "L’action n’a pas pu être effectuée. Rechargez la liste.";

export function ReportsAdmin() {
  const client = useQueryClient();
  const reports = useQuery({
    queryKey: ["admin", "listing-reports"],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("listing_reports")
        .select("id,reason,details,created_at,listings(id,title,status)", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .limit(50);
      if (error) throw new Error("Les signalements n’ont pas pu être chargés.");
      return { items: data, count: count ?? data.length };
    },
  });
  const messages = useQuery({
    queryKey: ["admin", "contact-messages"],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("contact_messages")
        .select("id,name,email,subject,message,handled,created_at", { count: "exact" })
        .order("handled")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(50);
      if (error) throw new Error("Les messages n’ont pas pu être chargés.");
      return { items: data, count: count ?? data.length };
    },
  });
  const dismiss = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("listing_reports").delete().eq("id", id).select("id");
      if (error || !data.length) throw new Error(FAILED);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin", "listing-reports"] });
      toast.success("Signalement classé.");
    },
    onError: (error) => toast.error(error.message),
  });
  const message = useMutation({
    mutationFn: async ({ id, remove, handled }: { id: string; remove: boolean; handled: boolean }) => {
      const { data, error } = remove
        ? await supabase.from("contact_messages").delete().eq("id", id).select("id")
        : await supabase.from("contact_messages").update({ handled }).eq("id", id).select("id");
      if (error || !data.length) throw new Error(FAILED);
    },
    onSuccess: async (_, variables) => {
      await client.invalidateQueries({ queryKey: ["admin", "contact-messages"] });
      toast.success(variables.remove ? "Message supprimé." : "Message mis à jour.");
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <div className="grid gap-10">
      <section>
        <h2 className="text-xl font-bold">Annonces signalées</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Signalements envoyés par les membres. Ouvrez l’annonce pour la modifier, la suspendre ou la
          supprimer, puis classez le signalement.
        </p>
        {reports.isPending ? (
          <p className="mt-4">Chargement…</p>
        ) : reports.isError ? (
          <div className="mt-4">
            <p>{reports.error.message}</p>
            <Button variant="outline" onClick={() => void reports.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : reports.data.items.length === 0 ? (
          <p className="mt-4 text-sm">Aucun signalement à traiter.</p>
        ) : (
          <>
            <p className="mt-4 text-sm">
              {reports.data.count} signalement(s){reports.data.count > 50 ? " — les 50 plus récents sont affichés" : ""}
            </p>
            <div className="mt-4 space-y-4">
              {reports.data.items.map((report) => (
                <article key={report.id} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">{formatDate(report.created_at)}</p>
                  <h3 className="mt-1 [overflow-wrap:anywhere] font-bold">
                    {report.listings?.title ?? "Annonce supprimée"}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-destructive">
                    {optionLabel(REPORT_REASONS, report.reason)}
                  </p>
                  {report.details ? (
                    <p className="mt-2 [overflow-wrap:anywhere] text-sm whitespace-pre-line">{report.details}</p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {report.listings ? (
                      <>
                        <Button asChild variant="outline" size="sm">
                          <Link
                            to="/annonces/$id"
                            params={{ id: slugParam(report.listings.title, report.listings.id) }}
                          >
                            Voir l’annonce
                          </Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link to="/admin/annonces/$id" params={{ id: report.listings.id }}>
                            Modifier l’annonce
                          </Link>
                        </Button>
                      </>
                    ) : null}
                    <Button size="sm" disabled={dismiss.isPending} onClick={() => dismiss.mutate(report.id)}>
                      Classer le signalement
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <section>
        <h2 className="text-xl font-bold">Messages de contact</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Messages envoyés depuis la page Contact. Répondez par e-mail, puis marquez le message comme
          traité.
        </p>
        {messages.isPending ? (
          <p className="mt-4">Chargement…</p>
        ) : messages.isError ? (
          <div className="mt-4">
            <p>{messages.error.message}</p>
            <Button variant="outline" onClick={() => void messages.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : messages.data.items.length === 0 ? (
          <p className="mt-4 text-sm">Aucun message reçu.</p>
        ) : (
          <>
            <p className="mt-4 text-sm">
              {messages.data.count} message(s){messages.data.count > 50 ? " — les 50 premiers sont affichés" : ""}
            </p>
            <div className="mt-4 space-y-4">
              {messages.data.items.map((item) => (
                <article key={item.id} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">
                    {formatDate(item.created_at)} · {item.handled ? "Traité" : "À traiter"}
                  </p>
                  <h3 className="mt-1 [overflow-wrap:anywhere] font-bold">{item.subject}</h3>
                  <p className="[overflow-wrap:anywhere] text-sm text-muted-foreground">
                    {item.name} · {item.email}
                  </p>
                  <p className="mt-2 [overflow-wrap:anywhere] text-sm whitespace-pre-line">{item.message}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}>
                        Répondre par e-mail
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      variant={item.handled ? "outline" : "default"}
                      disabled={message.isPending}
                      onClick={() => message.mutate({ id: item.id, remove: false, handled: !item.handled })}
                    >
                      {item.handled ? "Remettre à traiter" : "Marquer comme traité"}
                    </Button>
                    <DeleteButton
                      label={`le message de ${item.name}`}
                      onConfirm={() => message.mutate({ id: item.id, remove: true, handled: item.handled })}
                    />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
