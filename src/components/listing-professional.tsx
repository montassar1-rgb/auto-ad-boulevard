import { slugParam } from "@/lib/seo";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProfessionalLogo } from "@/components/professional-logo";
import { professionalQueryOptions } from "@/lib/professionals";
export function ListingProfessional({ userId }: { userId: string }) {
  const { data: p } = useQuery({ ...professionalQueryOptions(userId), retry: false });
  if (!p) return null;
  return (
    <div className="mt-4 grid gap-3">
      <ProfessionalLogo url={p.logo_url} name={p.display_name} />
      <p className="text-sm text-muted-foreground break-words">
        {p.full_address || "Full address not yet provided"} · {p.city}
      </p>
      <Link
        to="/professionnels/$id"
        params={{ id: slugParam(p.display_name, p.id) }}
        search={{}}
        className="text-sm font-semibold text-primary"
      >
        View profile and all listings
      </Link>
    </div>
  );
}
