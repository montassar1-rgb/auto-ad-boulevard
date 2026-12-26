/** One open day of a professional's week: day 0 is Monday, 6 is Sunday; a missing day is closed. */
export type OpeningDay = { day: number; open: string; close: string };

export const WEEK_DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const SHORT_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

/** Reads stored hours, dropping anything that is not a valid open day. */
export function parseOpeningHours(value: unknown): OpeningDay[] {
  if (!Array.isArray(value)) return [];
  const days = new Map<number, OpeningDay>();
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const { day, open, close } = entry as Record<string, unknown>;
    if (
      typeof day === "number" &&
      Number.isInteger(day) &&
      day >= 0 &&
      day <= 6 &&
      typeof open === "string" &&
      typeof close === "string" &&
      TIME.test(open) &&
      TIME.test(close) &&
      open < close
    )
      days.set(day, { day, open, close });
  }
  return [...days.values()].sort((a, b) => a.day - b.day);
}

/** Checks the hours typed in a form; an open day needs a closing time after its opening time. */
export function validateOpeningHours(hours: OpeningDay[]): OpeningDay[] {
  for (const h of hours) {
    const name = WEEK_DAYS[h.day] ?? "Jour";
    if (!TIME.test(h.open) || !TIME.test(h.close))
      throw new Error(`${name} : indiquez l’heure d’ouverture et de fermeture.`);
    if (h.open >= h.close)
      throw new Error(`${name} : l’heure de fermeture doit suivre l’heure d’ouverture.`);
  }
  return parseOpeningHours(hours);
}

export type OpeningGroup = { label: string; time: string; days: number[] };

/** Consecutive days with the same hours share one line, e.g. « Lun - Sam 08:30 - 18:30 ». */
export function groupOpeningHours(hours: OpeningDay[]): OpeningGroup[] {
  const groups: OpeningGroup[] = [];
  for (let day = 0; day < 7; day++) {
    const h = hours.find((x) => x.day === day);
    const time = h ? `${h.open} - ${h.close}` : "Fermé";
    const last = groups[groups.length - 1];
    if (last && last.time === time) last.days.push(day);
    else groups.push({ label: "", time, days: [day] });
  }
  return groups.map((g) => {
    const first = SHORT_DAYS[g.days[0] ?? 0] ?? "";
    const end = SHORT_DAYS[g.days[g.days.length - 1] ?? 0] ?? "";
    return { ...g, label: g.days.length > 1 ? `${first} - ${end}` : first };
  });
}

const tunisClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Tunis",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const EN_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Day (0 = Monday) and « HH:MM » in Tunisia, where the providers work. */
export function tunisDayAndTime(now: Date): { day: number; time: string } {
  const parts = tunisClock.formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: Math.max(0, EN_DAYS.indexOf(part("weekday"))), time: `${part("hour")}:${part("minute")}` };
}

function clock(time: string): string {
  return time.replace(":", "h");
}

/** « Ouvert · Ferme à 18h30 » or « Fermé actuellement · Ouvre lundi à 08h30 »; null without hours. */
export function openingStatus(
  hours: OpeningDay[],
  now: Date,
): { open: boolean; label: string; today: number } | null {
  if (!hours.length) return null;
  const { day, time } = tunisDayAndTime(now);
  const today = hours.find((h) => h.day === day);
  if (today && time >= today.open && time < today.close)
    return { open: true, label: `Ouvert · Ferme à ${clock(today.close)}`, today: day };
  if (today && time < today.open)
    return { open: false, label: `Fermé actuellement · Ouvre à ${clock(today.open)}`, today: day };
  for (let i = 1; i <= 7; i++) {
    const next = hours.find((h) => h.day === (day + i) % 7);
    if (next) {
      const when = i === 1 ? "demain" : (WEEK_DAYS[next.day] ?? "").toLowerCase();
      return { open: false, label: `Fermé actuellement · Ouvre ${when} à ${clock(next.open)}`, today: day };
    }
  }
  return null;
}
