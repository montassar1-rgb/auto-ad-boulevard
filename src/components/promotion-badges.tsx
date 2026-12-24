import { Flame, Star } from "lucide-react";
import { isPromoted } from "@/lib/promotions";
import { cn } from "@/lib/utils";

const badge = "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm";

export function PromotionBadges({
  featuredUntil,
  urgentUntil,
  className,
}: {
  featuredUntil: string | null;
  urgentUntil: string | null;
  className?: string;
}) {
  const featured = isPromoted(featuredUntil);
  const urgent = isPromoted(urgentUntil);
  if (!featured && !urgent) return null;
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {featured ? (
        <span className={cn(badge, "bg-highlight text-highlight-foreground")}>
          <Star className="size-3" aria-hidden="true" /> À la une
        </span>
      ) : null}
      {urgent ? (
        <span className={cn(badge, "bg-foreground text-background")}>
          <Flame className="size-3" aria-hidden="true" /> Urgent
        </span>
      ) : null}
    </span>
  );
}
