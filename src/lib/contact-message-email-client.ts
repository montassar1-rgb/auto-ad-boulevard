// Immutable Cloud deployment address: the Hostinger host holds no sending credentials.
const endpoint =
  "https://project--df6324a8-a1dd-4d7a-ac42-06fcd7cd6812.lovable.app/api/public/contact-message-email";

export async function requestCloudContactEmail(id: string, fetcher = fetch) {
  await fetcher(endpoint, {
    method: "POST",
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
}
