import { describe, expect, it, vi } from "vitest";
import { notifyContactMessage } from "./contact-message-email.server";
import { handleContactEmailRequest } from "./contact-message-email-api.server";

const now = Date.parse("2026-12-29T12:00:00Z");
const saved = (minutesAgo: number) => ({
  name: "Amine",
  email: "amine@example.com",
  subject: "Question",
  message: "Bonjour, une question.",
  created_at: new Date(now - minutesAgo * 60_000).toISOString(),
});
const id = "3f0c1b9e-6a55-4c0e-9a57-2f0f3f6f1a11";

describe("contact message e-mail", () => {
  it("sends a message saved moments ago, with the content of the saved row", async () => {
    const send = vi.fn(async () => undefined);
    const sent = await notifyContactMessage({
      id, now, send, load: async () => saved(1), countSince: async () => 1,
    });
    expect(sent).toBe(true);
    expect(send).toHaveBeenCalledWith(
      { name: "Amine", email: "amine@example.com", subject: "Question", message: "Bonjour, une question." },
      `contact-message-${id}`,
    );
  });

  it("sends nothing for an unknown or an old message", async () => {
    const send = vi.fn(async () => undefined);
    expect(await notifyContactMessage({ id, now, send, load: async () => null, countSince: async () => 0 })).toBe(false);
    expect(await notifyContactMessage({ id, now, send, load: async () => saved(11), countSince: async () => 1 })).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("stops e-mailing when the form is flooded", async () => {
    const send = vi.fn(async () => undefined);
    expect(await notifyContactMessage({ id, now, send, load: async () => saved(1), countSince: async () => 31 })).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses other sites and malformed requests", async () => {
    const notify = vi.fn(async () => undefined);
    const post = (origin: string, body: unknown) =>
      new Request("https://cloud.example/api/public/contact-message-email", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    expect((await handleContactEmailRequest(post("https://evil.example", { id }), notify)).status).toBe(403);
    expect((await handleContactEmailRequest(post("https://sayara.tn", { id: "x" }), notify)).status).toBe(400);
    expect(notify).not.toHaveBeenCalled();
    expect((await handleContactEmailRequest(post("https://sayara.tn", { id }), notify)).status).toBe(200);
    expect(notify).toHaveBeenCalledWith(id);
  });
});
