import { Globe, User, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export function SellerBadge({ type, className }: { type: string; className?: string }) {
  const exportSeller = type === "export";
  const service = type === "service_particulier" || type === "service_pro";
  const garage = type === "garage" || type === "service_pro" || type === "professionnel" || exportSeller;
  const Icon = exportSeller ? Globe : garage ? Wrench : User;
  const label = exportSeller ? "Export" : garage ? "Professionnel" : "Particulier";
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
      {service ? `Services auto · ${label}` : label}
    </span>
  );
}
