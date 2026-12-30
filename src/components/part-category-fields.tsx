import { useState } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PartFamily } from "@/lib/parts";

const ANY = "toutes";

/** Family and sub-category of a part; the second list follows the first. */
export function PartCategoryFields({
  idPrefix,
  families,
  categoryName,
  subcategoryName,
  defaultCategory = "",
  defaultSubcategory = "",
  filter = false,
}: {
  idPrefix: string;
  families: PartFamily[];
  categoryName: string;
  subcategoryName: string;
  defaultCategory?: string;
  defaultSubcategory?: string;
  /** A search offers "all"; a form asks for a choice. */
  filter?: boolean;
}) {
  const [category, setCategory] = useState(defaultCategory);
  const [subcategory, setSubcategory] = useState(defaultSubcategory);
  const children = families.find((f) => f.value === category)?.children ?? [];

  return (
    <>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}category`}>Catégorie</Label>
        <input type="hidden" name={categoryName} value={category} />
        <Select
          value={category || (filter ? ANY : "")}
          onValueChange={(value) => {
            setCategory(value === ANY ? "" : value);
            setSubcategory("");
          }}
        >
          <SelectTrigger id={`${idPrefix}category`} className="w-full min-w-0">
            <SelectValue placeholder="Choisir une catégorie" />
          </SelectTrigger>
          <SelectContent>
            {filter ? <SelectItem value={ANY}>Toutes les catégories</SelectItem> : null}
            {families.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={`${idPrefix}subcategory`}>Sous-catégorie</Label>
        <input type="hidden" name={subcategoryName} value={subcategory} />
        <Select
          key={category}
          value={subcategory || (filter ? ANY : "")}
          onValueChange={(value) => setSubcategory(value === ANY ? "" : value)}
          disabled={children.length === 0}
        >
          <SelectTrigger id={`${idPrefix}subcategory`} className="w-full min-w-0">
            <SelectValue placeholder={category ? "Choisir une sous-catégorie" : "Choisissez d’abord la catégorie"} />
          </SelectTrigger>
          <SelectContent>
            {filter ? (
              <SelectItem value={ANY}>
                {category ? "Toutes les sous-catégories" : "Choisissez d’abord la catégorie"}
              </SelectItem>
            ) : null}
            {children.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
}
