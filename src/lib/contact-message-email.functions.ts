import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Public like the contact form itself: it only names a message the visitor has just saved. */
export const sendContactMessageEmail = createServerFn({ method: "POST" })
  .validator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { notifySavedContactMessage } = await import("./contact-message-email.server");
    await notifySavedContactMessage(data.id);
    return { ok: true };
  });
