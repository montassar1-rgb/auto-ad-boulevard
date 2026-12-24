// Turns a seller's phone into the international digits WhatsApp expects; null when the format is unknown.
export function whatsappNumber(phone: string): string | null {
  const value = phone.replace(/[^\d+]/g, "");
  if (/^\+\d{8,15}$/.test(value)) return value.slice(1);
  if (/^00\d{8,15}$/.test(value)) return value.slice(2);
  if (/^\d{8}$/.test(value)) return `216${value}`;
  if (/^216\d{8}$/.test(value)) return value;
  return null;
}

export function whatsappShareUrl(title: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`;
}

export function facebookShareUrl(url: string) {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}
