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
