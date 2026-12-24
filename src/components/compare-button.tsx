import { useSyncExternalStore } from "react";
import { Link, useMatchRoute } from "@tanstack/react-router";
import { GitCompareArrows, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  MAX_COMPARED,
  readCompared,
  serverCompared,
  subscribeCompared,
  toggleCompared,
  writeCompared,
} from "@/lib/compare";
import { cn } from "@/lib/utils";

export function useCompared() {
  return useSyncExternalStore(subscribeCompared, readCompared, serverCompared);
}

export function CompareButton({
  listingId,
  full = false,
  className,
}: {
  listingId: string;
  full?: boolean;
  className?: string;
}) {
  const ids = useCompared();
  const selected = ids.includes(listingId);
  const label = selected ? "Retirer de la comparaison" : "Ajouter à la comparaison";
  const onClick = () => {
    const next = toggleCompared(ids, listingId);
    if (!next) {
      toast.info(`Vous pouvez comparer ${MAX_COMPARED} annonces au maximum.`);
      return;
    }
    writeCompared(next);
  };
  return full ? (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className={cn("w-full", className)}
      aria-pressed={selected}
      onClick={onClick}
    >
      <GitCompareArrows className={cn(selected && "text-primary")} aria-hidden="true" /> {label}
    </Button>
  ) : (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex size-10 cursor-pointer items-center justify-center rounded-full shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden [&_svg]:size-5",
        selected ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-accent",
        className,
      )}
    >
      <GitCompareArrows aria-hidden="true" />
    </button>
  );
}

/** Follows the visitor while a selection exists, so the comparison is one tap away. */
export function CompareBar() {
  const ids = useCompared();
  const onComparator = Boolean(useMatchRoute()({ to: "/comparateur-occasion" }));
  if (ids.length === 0 || onComparator) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3">
      <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-border bg-card py-1.5 pr-1.5 pl-4 shadow-card">
        <p className="min-w-0 truncate text-sm font-semibold">
          {ids.length} annonce{ids.length > 1 ? "s" : ""} à comparer
        </p>
        <Button asChild size="sm">
          <Link to="/comparateur-occasion" search={{ ids: ids.join(",") }}>
            Comparer
          </Link>
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="rounded-full"
          aria-label="Vider la comparaison"
          onClick={() => writeCompared([])}
        >
          <X />
        </Button>
      </div>
    </div>
  );
}
