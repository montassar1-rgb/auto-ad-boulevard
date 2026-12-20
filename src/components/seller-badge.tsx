import { User, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function SellerBadge({ type, className }: { type: string; className?: string }) {
  const garage = type === "garage";
  const Icon = garage ? Wrench : User;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        garage
          ? "bg-primary text-primary-foreground"
          : "border border-border bg-card text-foreground",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {garage ? "Professionnel" : "Particulier"}
    </span>
  );
}
