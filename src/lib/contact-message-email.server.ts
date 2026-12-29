export type ContactEmail = { name: string; email: string; subject: string; message: string };
type Stored = ContactEmail & { created_at: string };

/** Only a message saved moments ago is e-mailed: an old ID cannot replay a notification. */
const FRESH_MS = 10 * 60 * 1000;
/** Beyond this many messages in an hour the form is being flooded: they stay in the administration only. */
const HOURLY_CAP = 30;

/**
 * E-mails the site's contact address about a message the form has just saved.
 * The content is reread from the saved row, never taken from the request, and the
 * recipient is fixed by the template.
 */
export async function notifyContactMessage(input: {
  id: string;
  load: (id: string) => Promise<Stored | null>;
  countSince: (iso: string) => Promise<number>;
  send: (data: ContactEmail, key: string) => Promise<unknown>;
  now?: number;
}): Promise<boolean> {
  const now = input.now ?? Date.now();
  const row = await input.load(input.id);
  if (!row || now - new Date(row.created_at).getTime() > FRESH_MS) return false;
  if ((await input.countSince(new Date(now - 60 * 60 * 1000).toISOString())) > HOURLY_CAP) return false;
  await input.send(
    { name: row.name, email: row.email, subject: row.subject, message: row.message },
    `contact-message-${input.id}`,
  );
  return true;
}

/** Runs the notification with the privileged client; a failed e-mail never fails the visitor's message. */
export async function notifySavedContactMessage(id: string): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    await notifyContactMessage({
      id,
      load: async (messageId) => {
        const { data, error } = await supabaseAdmin
          .from("contact_messages")
          .select("name,email,subject,message,created_at")
          .eq("id", messageId)
          .maybeSingle();
        if (error) throw new Error(error.message);
        return data;
      },
      countSince: async (iso) => {
        const { count, error } = await supabaseAdmin
          .from("contact_messages")
          .select("id", { count: "exact", head: true })
          .gte("created_at", iso);
        if (error) throw new Error(error.message);
        return count ?? 0;
      },
      send: (data, key) =>
        sendTemplateEmail("contact-message", "", {
          templateData: data,
          idempotencyKey: key,
          replyTo: data.email,
        }),
    });
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    console.error("contact message e-mail", typeof code === "string" ? code : "failed");
  }
}
