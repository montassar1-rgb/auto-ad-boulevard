import { formatDate } from "@/lib/listings";

export function CatalogSource({
  url,
  checkedAt,
}: {
  url: string | null;
  checkedAt: string | null;
}) {
  if (!url?.startsWith("https://")) return null;
  return (
    <aside className="mt-6 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-primary underline underline-offset-4"
      >
        Source du concessionnaire
      </a>
      {checkedAt ? (
        <p className="mt-1">Consultée le {formatDate(`${checkedAt}T12:00:00Z`)}.</p>
      ) : null}
      <p className="mt-1">
        Prix affichés par le concessionnaire, à confirmer avant achat. Seules les informations
        disponibles dans cette source sont reprises ; les autres restent à compléter.
      </p>
    </aside>
  );
}
