const SIGNS: Record<string, string> = { TND: "DT", EUR: "€", USD: "$" };
const FUELS: Record<string, string> = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  electrique: "Électrique",
  gpl: "GPL",
};

/** 42500 becomes "42 500", grouped as people say it. */
export function group(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function currencySign(currency: string): string {
  return SIGNS[currency] ?? "DT";
}

export function formatKm(km: number): string {
  return `${group(km)} km`;
}

/** The stored value in the words the site uses; an unknown value is shown capitalised. */
export function fuelLabel(fuel: string): string {
  const known = FUELS[fuel.toLowerCase()];
  if (known) return known;
  return fuel ? fuel.charAt(0).toUpperCase() + fuel.slice(1) : "";
}

/** 24188358 becomes "24 188 358"; anything else is left as typed. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, "");
  return /^\d{8}$/.test(digits) ? `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}` : phone;
}

/** A number the phone's dialer accepts: digits and a leading plus only. */
export function dialLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** A date as people say it: « Aujourd’hui », otherwise the day and month. */
export function formatDay(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return "Aujourd’hui";
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** The VIN typed in a search field: 17 letters and digits without I, O or Q, spaces and hyphens dropped; null for anything else. */
export function vinFrom(text: string): string | null {
  const vin = text.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? vin : null;
}
