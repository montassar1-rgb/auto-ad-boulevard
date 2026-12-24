import { Building2 } from "lucide-react";
export function ProfessionalLogo({ url, name }: { url: string; name: string }) {
  return (
    <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background p-2">
      {url ? (
        <img
          src={url}
          alt={`Logo of ${name}`}
          width={96}
          height={96}
          className="size-full object-contain"
        />
      ) : (
        <Building2 className="size-10 text-muted-foreground" aria-hidden="true" />
      )}
    </div>
  );
}
