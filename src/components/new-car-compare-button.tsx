import { Link } from "@tanstack/react-router";
import { GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewCarCompareButton({ fuel }: { fuel: string | null }) {
  return (
    <Button asChild variant="outline">
      <Link to={fuel === "electrique" ? "/comparateur-electrique" : "/comparateur-thermique"}>
        <GitCompareArrows aria-hidden="true" />
        Comparer
      </Link>
    </Button>
  );
}
