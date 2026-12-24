import { MapPin, Phone } from "lucide-react";
import { DEALERS } from "@/lib/dealers";

export function findDealer(name: string | null | undefined) {
  const wanted = name?.trim().toLocaleLowerCase("fr");
  if (!wanted) return undefined;
  return DEALERS.find((dealer) => dealer.name.toLocaleLowerCase("fr") === wanted);
}

/** Adresse et téléphones du concessionnaire d'une voiture neuve, tels qu'enregistrés dans l'annuaire. */
export function DealerContact({ dealerName }: { dealerName: string | null | undefined }) {
  const dealer = findDealer(dealerName);
  if (!dealer || (!dealer.address && !dealer.phones?.length)) return null;

  return (
    <dl
      aria-label={`Contact details for ${dealer.name}`}
      className="mt-3 grid gap-3 rounded-xl border border-border bg-card p-4 text-sm"
    >
      {dealer.address ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Address</dt>
            <dd className="font-medium whitespace-pre-line [overflow-wrap:anywhere]">
              {dealer.address}
            </dd>
          </div>
        </div>
      ) : null}
      {dealer.phones?.length ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Phone</dt>
            <dd className="flex flex-wrap gap-x-4 gap-y-1">
              {dealer.phones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {phone}
                </a>
              ))}
            </dd>
          </div>
        </div>
      ) : null}
    </dl>
  );
}
