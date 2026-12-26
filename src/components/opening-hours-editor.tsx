import { Input } from "@/components/ui/input";
import { WEEK_DAYS, type OpeningDay } from "@/lib/opening-hours";

/** One line per day: a day left unticked is closed. */
export function OpeningHoursEditor({
  value,
  onChange,
}: {
  value: OpeningDay[];
  onChange: (next: OpeningDay[]) => void;
}) {
  const set = (day: number, next: OpeningDay | null) =>
    onChange(
      [...value.filter((h) => h.day !== day), ...(next ? [next] : [])].sort((a, b) => a.day - b.day),
    );
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Horaires de travail</legend>
      {WEEK_DAYS.map((name, day) => {
        const hours = value.find((h) => h.day === day);
        return (
          <div
            key={name}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border p-2 sm:grid-cols-[9rem_minmax(0,1fr)]"
          >
            <label className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={Boolean(hours)}
                onChange={(e) =>
                  set(day, e.target.checked ? { day, open: "08:00", close: "18:00" } : null)
                }
              />
              {name}
            </label>
            {hours ? (
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                <Input
                  type="time"
                  required
                  aria-label={`${name}, ouverture`}
                  value={hours.open}
                  onChange={(e) => set(day, { ...hours, open: e.target.value })}
                />
                <span className="text-sm text-muted-foreground">à</span>
                <Input
                  type="time"
                  required
                  aria-label={`${name}, fermeture`}
                  value={hours.close}
                  onChange={(e) => set(day, { ...hours, close: e.target.value })}
                />
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">Fermé</span>
            )}
          </div>
        );
      })}
      <p className="text-xs text-muted-foreground">
        Cochez les jours d’ouverture. Les horaires sont affichés sur vos annonces de services.
      </p>
    </fieldset>
  );
}
