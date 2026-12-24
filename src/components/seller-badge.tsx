import { Globe, User, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function SellerBadge({ type, className }: { type: string; className?: string }) {
  const exportSeller = type === "export";
  const garage = type === "garage" || exportSeller;
  const Icon = exportSeller ? Globe : garage ? Wrench : User;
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
      {exportSeller ? "Export" : garage ? "Professional" : "Private seller"}
    </span>
  );
}
