import { Facebook, Link2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { facebookShareUrl, whatsappShareUrl } from "@/lib/share";

export function ShareButtons({ title }: { title: string }) {
  const open = (build: (url: string) => string) =>
    window.open(build(window.location.href), "_blank", "noopener,noreferrer");
  return (
    <div className="mt-5 border-t border-border pt-5">
      <h2 className="text-sm font-semibold">Partager cette annonce</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button type="button" variant="outline" onClick={() => open((url) => whatsappShareUrl(title, url))}>
          <MessageCircle /> WhatsApp
        </Button>
        <Button type="button" variant="outline" onClick={() => open(facebookShareUrl)}>
          <Facebook /> Facebook
        </Button>
        <Button
          type="button"
          variant="outline"
          aria-label="Copier le lien"
          onClick={() =>
            void navigator.clipboard.writeText(window.location.href).then(
              () => toast.success("Lien copié."),
              () => toast.error("Le lien n’a pas pu être copié."),
            )
          }
        >
          <Link2 /> Copier
        </Button>
      </div>
    </div>
  );
}
