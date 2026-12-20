import { cn } from "@/lib/utils";
import { LISTING_STATUSES, optionLabel } from "@/lib/listings";

export function ListingStatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
        status === "active"
          ? "bg-accent text-accent-foreground"
          : status === "pending"
            ? "bg-highlight text-highlight-foreground"
            : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {optionLabel(LISTING_STATUSES, status)}
    </span>
  );
}
