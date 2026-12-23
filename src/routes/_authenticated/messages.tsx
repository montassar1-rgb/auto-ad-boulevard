import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { conversationsQueryOptions, conversationQueryOptions, messagesQueryOptions, messageSchema } from "@/lib/messaging";

export const Route = createFileRoute("/_authenticated/messages")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { conversation?: string; page?: number; messagesPage?: number } => {
    const id = z.string().uuid().safeParse(s["conversation"]);
    const page = Math.max(1, Math.floor(Number(s["page"]) || 1));
    const messagesPage = Math.max(1, Math.floor(Number(s["messagesPage"]) || 1));
    return { ...(id.success ? { conversation: id.data } : {}), ...(Number.isFinite(page) && page > 1 ? { page } : {}), ...(Number.isFinite(messagesPage) && messagesPage > 1 ? { messagesPage } : {}) };
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(conversationsQueryOptions(context.user.id, deps.page ?? 1));
    if (deps.conversation) await Promise.all([
      context.queryClient.ensureQueryData(conversationQueryOptions(context.user.id, deps.conversation)),
      context.queryClient.ensureQueryData(messagesQueryOptions(context.user.id, deps.conversation, deps.messagesPage ?? 1)),
    ]);
  },
  head: () => ({ meta: [
    { title: "Mes messages — Sayara" }, { name: "description", content: "Échangez en privé avec les acheteurs et vendeurs sur Sayara." },
    { property: "og:title", content: "Mes messages — Sayara" }, { property: "og:description", content: "Votre messagerie privée entre acheteurs et vendeurs." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: MessagesPage,
  errorComponent: () => <div className="mx-auto max-w-4xl p-8"><h1 className="text-2xl font-bold">Messagerie indisponible</h1><p className="mt-3">Cette conversation est inaccessible ou n’a pas pu être chargée.</p><Link to="/messages" search={{}} className="mt-4 block text-primary">Retour à mes messages</Link></div>,
  notFoundComponent: () => <p className="p-8">Conversation introuvable.</p>,
});

function MessagesPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const page = search.page ?? 1;
  const { data } = useSuspenseQuery(conversationsQueryOptions(user.id, page));
  return <div className="mx-auto max-w-6xl px-4 py-8">
    <h1 className="text-3xl font-extrabold">Mes messages</h1>
    <p className="mt-2 text-muted-foreground">Vos échanges privés avec les acheteurs et vendeurs.</p>
    <div className="mt-6 grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <aside className="min-w-0 rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 font-semibold">Conversations</h2>
        {data.items.length === 0 ? <p className="py-6 text-sm text-muted-foreground">Aucune conversation pour le moment. Contactez un vendeur depuis son annonce.</p> : <ul className="space-y-2">{data.items.map(c => <li key={c.id}>
          <Link to="/messages" search={{ conversation: c.id, ...(page > 1 ? { page } : {}) }} className={`block rounded-xl border p-3 ${search.conversation === c.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}>
            <p className="truncate font-semibold">{user.id === c.seller_id ? c.buyer_name : c.seller_name}</p>
            <p className="truncate text-sm text-muted-foreground">{c.listing_title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{new Date(c.updated_at).toLocaleDateString("fr-FR")}</p>
          </Link>
        </li>)}</ul>}
        <div className="mt-4 flex gap-2">
          {page > 1 ? <Button asChild variant="outline" size="sm"><Link to="/messages" search={{ ...search, page: page - 1 }}>Précédent</Link></Button> : null}
          {page * 20 < data.count ? <Button asChild variant="outline" size="sm"><Link to="/messages" search={{ ...search, page: page + 1 }}>Suivant</Link></Button> : null}
        </div>
      </aside>
      {search.conversation ? <Conversation key={search.conversation} id={search.conversation} userId={user.id} /> : <div className="rounded-2xl border border-dashed border-border p-12 text-center"><MessageCircle className="mx-auto size-10 text-primary" /><h2 className="mt-4 font-semibold">Sélectionnez une conversation</h2><p className="mt-2 text-sm text-muted-foreground">Les messages ne sont visibles que par vous et votre interlocuteur.</p></div>}
    </div>
  </div>;
}

function Conversation({ id, userId }: { id: string; userId: string }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const page = search.messagesPage ?? 1;
  const queryClient = useQueryClient();
  const { data: conversation } = useSuspenseQuery(conversationQueryOptions(userId, id));
  const { data } = useSuspenseQuery(messagesQueryOptions(userId, id, page));
  const [body, setBody] = useState("");
  const [live, setLive] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["messages", userId, id] });
        void queryClient.invalidateQueries({ queryKey: ["conversations", userId] });
      }, 100);
    };
    const channel = supabase.channel(`messages-${id}-${crypto.randomUUID()}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, refresh)
      .subscribe(status => { setLive(status === "SUBSCRIBED"); if (status === "SUBSCRIBED") refresh(); });
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [id, userId, queryClient]);
  const send = useMutation({
    mutationFn: async () => {
      const text = messageSchema.parse(body);
      const { error } = await supabase.from("messages").insert({ conversation_id: id, sender_id: userId, body: text });
      if (error) throw new Error("Message non envoyé. Réessayez ; les comptes suspendus ne peuvent pas échanger.");
    },
    onSuccess: async () => {
      setBody("");
      await queryClient.invalidateQueries({ queryKey: ["messages", userId, id] });
      await queryClient.invalidateQueries({ queryKey: ["conversations", userId] });
      if (page > 1) void navigate({ to: "/messages", search: { ...search, messagesPage: 1 } });
    },
    onError: error => toast.error(error instanceof z.ZodError ? error.issues[0]?.message ?? "Message invalide." : error.message),
  });
  return <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card" aria-label="Conversation privée">
    <div className="border-b border-border p-5"><h2 className="text-lg font-bold">{userId === conversation.seller_id ? conversation.buyer_name : conversation.seller_name}</h2><p className="break-words text-sm text-muted-foreground">{conversation.listing_title}</p>
      {conversation.listing_id ? <Link to="/annonces/$id" params={{ id: conversation.listing_id }} className="mt-1 inline-block text-sm text-primary">Voir l’annonce</Link> : <p className="text-sm text-muted-foreground">Annonce supprimée</p>}
      <p className="mt-2 text-xs text-muted-foreground" role="status">{live ? "Échanges en direct" : "Connexion aux échanges en cours…"}</p>
    </div>
    <div className="flex justify-between gap-2 px-5 pt-4">
      {page * 30 < data.count ? <Button asChild variant="outline" size="sm"><Link to="/messages" search={{ ...search, messagesPage: page + 1 }}>Messages plus anciens</Link></Button> : null}
      {page > 1 ? <Button asChild variant="outline" size="sm"><Link to="/messages" search={{ ...search, messagesPage: page - 1 }}>Messages plus récents</Link></Button> : null}
    </div>
    <div className="max-h-[32rem] min-h-60 space-y-4 overflow-y-auto p-5" role="log" aria-label="Messages de la conversation" aria-live="polite">
      {data.items.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Commencez la conversation : posez votre question au vendeur.</p> : data.items.map(m => <div key={m.id} className={`flex ${m.sender_id === userId ? "justify-end" : "justify-start"}`}><div className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${m.sender_id === userId ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}><p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{m.body}</p><p className="mt-1 text-xs opacity-75">{new Date(m.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</p></div></div>)}
    </div>
    <form className="border-t border-border p-5" onSubmit={e => { e.preventDefault(); if (!send.isPending) send.mutate(); }}>
      <label htmlFor="message-body" className="text-sm font-semibold">Votre message</label>
      <Textarea id="message-body" className="mt-2" placeholder="Bonjour, votre voiture est-elle toujours disponible ?" value={body} onChange={e => setBody(e.target.value)} maxLength={3000} disabled={send.isPending} />
      <div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{body.length} / 3 000</p><Button type="submit" disabled={send.isPending || !body.trim()}><Send /> {send.isPending ? "Envoi…" : "Envoyer"}</Button></div>
    </form>
  </section>;
}