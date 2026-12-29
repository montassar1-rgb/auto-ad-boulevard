import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Mail, MapPin, Phone } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { usesExternalAccountDeletion } from "@/lib/account-deletion-client";
import { requestCloudContactEmail } from "@/lib/contact-message-email-client";
import { sendContactMessageEmail } from "@/lib/contact-message-email.functions";
import { seoHead } from "@/lib/seo";
import { CONTACT_EMAIL, PUBLISHER } from "@/lib/site-info";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom.").max(80, "Nom trop long."),
  email: z.string().trim().email("Adresse e-mail invalide.").max(200, "Adresse e-mail trop longue."),
  subject: z.string().trim().min(2, "Indiquez un sujet.").max(120, "Sujet trop long."),
  message: z
    .string()
    .trim()
    .min(10, "Votre message doit contenir au moins 10 caractères.")
    .max(3000, "Votre message est limité à 3000 caractères."),
});

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () =>
    seoHead({
      title: "Contacter Sayara : e-mail, téléphone et formulaire",
      description:
        "Une question sur une annonce, votre compte ou un partenariat ? Écrivez à l’équipe Sayara par formulaire, e-mail ou téléphone.",
      path: "/contact",
    }),
  component: Contact,
});

function Contact() {
  const [sent, setSent] = useState(false);
  const notify = useServerFn(sendContactMessageEmail);
  const send = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      const id = crypto.randomUUID();
      const { error } = await supabase.from("contact_messages").insert({ ...values, id });
      if (error) throw new Error("Votre message n’a pas pu être envoyé. Réessayez ou écrivez-nous par e-mail.");
      // The message is saved; the e-mail to the contact address is a best-effort copy.
      try {
        if (usesExternalAccountDeletion(window.location.origin)) await requestCloudContactEmail(id);
        else await notify({ data: { id } });
      } catch {
        // The administration still lists the message.
      }
    },
    onSuccess: () => setSent(true),
    onError: (error) => toast.error(error.message),
  });
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Contact</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Une question sur une annonce, votre compte, la publicité ou un partenariat ? Écrivez-nous.
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <ul className="grid content-start gap-4 rounded-2xl border border-border bg-card p-6">
          <li className="flex gap-3">
            <Mail className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <a className="min-w-0 [overflow-wrap:anywhere] font-medium underline" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </li>
          <li className="flex gap-3">
            <Phone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <a className="font-medium underline" href={`tel:${PUBLISHER.phone.replace(/\s/g, "")}`}>
              {PUBLISHER.phone}
            </a>
          </li>
          <li className="flex gap-3">
            <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {PUBLISHER.name}
              <br />
              {PUBLISHER.address}
            </span>
          </li>
        </ul>
        {sent ? (
          <div role="status" className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-xl font-bold">Message envoyé</h2>
            <p className="mt-2 text-muted-foreground">
              Merci, votre message a bien été transmis à l’équipe Sayara.
            </p>
            <Button variant="outline" className="mt-4" onClick={() => setSent(false)}>
              Envoyer un autre message
            </Button>
          </div>
        ) : (
          <form
            className="grid gap-4 rounded-2xl border border-border bg-card p-6"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
              if (!parsed.success) {
                toast.error(parsed.error.issues[0]?.message ?? "Vérifiez le formulaire.");
                return;
              }
              send.mutate(parsed.data);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="contact-name">Nom</Label>
                <Input id="contact-name" name="name" autoComplete="name" required maxLength={80} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-email">E-mail</Label>
                <Input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={200} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="contact-subject">Sujet</Label>
              <Input id="contact-subject" name="subject" required maxLength={120} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="contact-message">Message</Label>
              <Textarea id="contact-message" name="message" required rows={6} maxLength={3000} />
            </div>
            <Button type="submit" size="lg" disabled={send.isPending}>
              {send.isPending ? "Envoi…" : "Envoyer le message"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
