import { Button } from "@/components/ui/button";

export function Pager(props: { page: number; pageCount: number; onPage: (page: number) => void }) {
  const { page, pageCount, onPage } = props;
  if (pageCount <= 1) return null;
  return (
    <div className="mt-10 flex items-center justify-center gap-4">
      <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Précédent
      </Button>
      <span className="text-sm text-muted-foreground">
        Page {Math.min(page, pageCount)} sur {pageCount}
      </span>
      <Button variant="outline" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
        Suivant
      </Button>
    </div>
  );
}
