import suv from "@/assets/body-types/suv.png.asset.json";
import berline from "@/assets/body-types/berline.png.asset.json";
import breakCar from "@/assets/body-types/break.png.asset.json";
import citadine from "@/assets/body-types/citadine.png.asset.json";
import monospace from "@/assets/body-types/monospace.png.asset.json";
import coupe from "@/assets/body-types/coupe.png.asset.json";
import cabriolet from "@/assets/body-types/cabriolet.png.asset.json";
import utilitaire from "@/assets/body-types/utilitaire.png.asset.json";

const icons: Record<string, { url: string }> = {
  suv, berline, break: breakCar, citadine, compact: citadine,
  monospace, coupe, cabriolet, utilitaire, pickup: suv, "pick-up": suv,
};

/** Original cars from the owner's reference; labels and stored values are unchanged. */
export function BodyTypeLabel({ value, label }: { value: string; label: string }) {
  const icon = icons[value];
  return (
    <span data-body-type-label className="flex w-full min-w-0 items-center justify-between gap-3 align-middle">
      <span className="min-w-0 truncate">{label}</span>
      {icon && (
        <img
          data-testid={`body-icon-${value}`}
          src={icon.url}
          alt=""
          aria-hidden="true"
          width={160}
          height={70}
          className="ml-auto h-6 w-14 shrink-0 object-contain"
        />
      )}
    </span>
  );
}
