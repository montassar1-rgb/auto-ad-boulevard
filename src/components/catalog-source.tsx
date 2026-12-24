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
        Dealership source
      </a>
      {checkedAt ? (
        <p className="mt-1">Accessed on {formatDate(`${checkedAt}T12:00:00Z`)}.</p>
      ) : null}
      <p className="mt-1">
        Dealership prices, to be confirmed before purchase. Only information available in this source is included; other details are not yet provided.
      </p>
    </aside>
  );
}
