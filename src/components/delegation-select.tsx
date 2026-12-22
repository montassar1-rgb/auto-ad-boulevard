import { useState } from "react";
import { delegationsOf } from "@/lib/governorates";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DelegationSelect({
  id,
  governorate,
  defaultValue = "",
  filter = false,
}: {
  id: string;
  governorate: string;
  defaultValue?: string;
  filter?: boolean;
}) {
  const choices = delegationsOf(governorate);
  const [value, setValue] = useState(choices.includes(defaultValue) ? defaultValue : "tous");
  return (
    <>
      <input type="hidden" name="delegation" value={value === "tous" ? "" : value} />
      <Select value={value || "tous"} onValueChange={setValue} disabled={choices.length === 0}>
        <SelectTrigger id={id} className="w-full min-w-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="tous">
            {choices.length === 0
              ? "Choisissez d’abord une ville"
              : filter
                ? "Toutes les délégations"
                : "Non renseignée"}
          </SelectItem>
          {choices.map((choice) => (
            <SelectItem key={choice} value={choice}>
              {choice}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
