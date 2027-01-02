import { GOVERNORATES } from "@/lib/governorates";
import { FUELS, GEARBOXES, isServiceAccount, LISTING_DEFAULTS, sellerNeedsProfessionalApproval, USED_BODY_TYPES, VEHICLE_COLORS } from "@/lib/listings";
import { PART_CONDITIONS } from "@/lib/parts";
import { BRANDS, modelsForBrand } from "@/lib/vehicle-models";

/** What the phone app can publish. */
export type AdKind = "voiture" | "service" | "piece";

type Option = { value: string; label: string };

/** One line of a form the phone draws as it is described; `name` is the key the site's own form uses. */
export type FormField = {
  name: string;
  label: string;
  /** `text`, `number`, `phone`, `long`, `code`, `choice` or `switch`; the phone draws anything else as text. */
  type: string;
  required: boolean;
  placeholder: string;
  /** The value proposed when the form opens; a switch holds `true` or `false`. */
  value: string;
  maxLength: number | null;
  options: Option[];
  /** The field whose value picks this field's choices, such as the brand for a model. */
  parent: string | null;
  optionsByParent: { parent: string; options: Option[] }[];
  /** True when the field is typed freely while its parent offers no choice. */
  freeText: boolean;
  /** The field is shown only while another field holds this value. */
  onlyWhen: { field: string; value: string } | null;
};

export type FormSection = { title: string; fields: FormField[] };

const field = (name: string, label: string, type: string, rest: Partial<FormField> = {}): FormField => ({
  name,
  label,
  type,
  required: false,
  placeholder: "",
  value: "",
  maxLength: null,
  options: [],
  parent: null,
  optionsByParent: [],
  freeText: false,
  onlyWhen: null,
  ...rest,
});

const named = (names: readonly string[]): Option[] => names.map((name) => ({ value: name, label: name }));

const CITIES = named(Object.keys(GOVERNORATES));
const DELEGATIONS = Object.entries(GOVERNORATES).map(([parent, names]) => ({ parent, options: named(names) }));
const MODELS = BRANDS.map((parent) => ({ parent, options: named(modelsForBrand(parent)) })).filter((group) => group.options.length > 0);

type Defaults = { city: string; phone: string };

function placeFields(defaults: Defaults): FormField[] {
  return [
    field("city", "Ville", "choice", { required: true, options: CITIES, value: CITIES.some((c) => c.value === defaults.city) ? defaults.city : "" }),
    field("delegation", "Délégation (facultatif)", "choice", { parent: "city", optionsByParent: DELEGATIONS }),
  ];
}

const phoneField = (defaults: Defaults) => field("phone", "Téléphone", "phone", { required: true, maxLength: 20, value: defaults.phone });

/** The used-car form of the site, field for field. */
export function carSections(defaults: Defaults): FormSection[] {
  const electric = { field: "fuel", value: "electrique" };
  return [
    {
      title: "Le véhicule",
      fields: [
        field("title", "Titre de l’annonce", "text", { required: true, maxLength: 100, placeholder: "Peugeot 208 Active, première main" }),
        field("brand", "Marque", "choice", { required: true, options: named(BRANDS) }),
        field("model", "Modèle", "choice", { required: true, maxLength: 60, parent: "brand", optionsByParent: MODELS, freeText: true }),
        field("year", "Année", "number", { required: true, maxLength: 4, placeholder: "2019" }),
        field("mileage", "Kilométrage (km)", "number", { required: true, maxLength: 7, placeholder: "68000" }),
        field("fuel", "Carburant", "choice", { required: true, options: FUELS, value: LISTING_DEFAULTS.fuel }),
        field("gearbox", "Boîte de vitesses", "choice", { required: true, options: GEARBOXES, value: LISTING_DEFAULTS.gearbox }),
        field("color", "Couleur (facultatif)", "choice", { options: VEHICLE_COLORS }),
        field("body_type", "Type de carrosserie (facultatif)", "choice", { options: USED_BODY_TYPES }),
        field("engine_cc", "Cylindrée en cm³ (facultatif)", "number", { maxLength: 5 }),
        field("fiscal_hp", "Puissance fiscale en CV (facultatif)", "number", { maxLength: 3 }),
        field("battery", "Batterie (facultatif)", "text", { maxLength: 60, placeholder: "Ex. : 60 kWh", onlyWhen: electric }),
        field("recharge_ac", "Recharge normale AC (facultatif)", "text", { maxLength: 60, placeholder: "Ex. : 7 h 30 (0 à 100 %)", onlyWhen: electric }),
        field("recharge_dc", "Recharge rapide DC (facultatif)", "text", { maxLength: 60, placeholder: "Ex. : 30 min (10 à 80 %)", onlyWhen: electric }),
        field("price", "Prix (DT)", "number", { required: true, maxLength: 8, placeholder: "42500" }),
        field("description", "Description", "long", { maxLength: 3000, placeholder: "État général, entretien, options, raison de la vente…" }),
      ],
    },
    {
      title: "Contact",
      fields: [...placeFields(defaults), phoneField(defaults), field("phone_visible", "Afficher mon téléphone sur l’annonce", "switch", { value: "true" })],
    },
  ];
}

/** The spare-part form of the site; `families` are the categories with their sub-categories. */
export function partSections(defaults: Defaults, families: readonly (Option & { children: readonly Option[] })[]): FormSection[] {
  return [
    {
      title: "La pièce",
      fields: [
        field("category", "Catégorie", "choice", { required: true, options: families.map(({ value, label }) => ({ value, label })) }),
        field("subcategory", "Sous-catégorie", "choice", {
          required: true,
          parent: "category",
          optionsByParent: families.map((family) => ({ parent: family.value, options: family.children.map(({ value, label }) => ({ value, label })) })),
        }),
        field("title", "Titre de l’annonce", "text", { required: true, maxLength: 120, placeholder: "Ex. : Disques de frein avant Peugeot 208" }),
        field("condition", "État", "choice", { required: true, options: PART_CONDITIONS }),
        field("reference", "Référence (facultative)", "text", { maxLength: 60, placeholder: "Ex. : DF4183" }),
        field("price", "Prix en DT (facultatif)", "number", { maxLength: 9, placeholder: "Prix sur demande" }),
        field("description", "Description", "long", { required: true, maxLength: 4000, placeholder: "État, marque de la pièce, véhicules compatibles, garantie…" }),
      ],
    },
    {
      title: "Véhicule compatible (facultatif)",
      fields: [
        field("brand", "Marque", "choice", { options: named(BRANDS) }),
        field("model", "Modèle", "choice", { maxLength: 60, parent: "brand", optionsByParent: MODELS, freeText: true }),
        field("engine", "Motorisation", "text", { maxLength: 60, placeholder: "Ex. : 1.6 HDi 92 ch" }),
        field("year", "Année", "number", { maxLength: 4 }),
        field("vin", "Numéro de châssis (VIN)", "code", { maxLength: 17, placeholder: "17 caractères, sur la carte grise" }),
      ],
    },
    { title: "Contact", fields: [...placeFields(defaults), phoneField(defaults)] },
  ];
}

/** The service form of the site. */
export function serviceSections(defaults: Defaults, categories: readonly Option[]): FormSection[] {
  return [
    {
      title: "Le service",
      fields: [
        field("category", "Catégorie de service", "choice", { required: true, options: categories.map(({ value, label }) => ({ value, label })) }),
        field("title", "Titre de l’annonce", "text", { required: true, maxLength: 120, placeholder: "Ex. : Diagnostic électronique toutes marques" }),
        field("description", "Description", "long", { required: true, maxLength: 4000, placeholder: "Prestations proposées, horaires, tarifs indicatifs…" }),
      ],
    },
    {
      title: "Contact",
      fields: [...placeFields(defaults), field("address", "Adresse (facultative)", "text", { maxLength: 200 }), phoneField(defaults)],
    },
  ];
}

/** The account types a member may pick for each kind of ad: service accounts are a family of their own. */
export function profileTypes(kind: AdKind): Option[] {
  return kind === "service"
    ? [
        { value: "service_particulier", label: "Particulier" },
        { value: "service_pro", label: "Professionnel" },
      ]
    : [
        { value: "particulier", label: "Particulier" },
        { value: "garage", label: "Professionnel (validé par l’administrateur)" },
      ];
}

/** What a member says about themselves before a first ad. */
export function profileSections(kind: AdKind): FormSection[] {
  const types = profileTypes(kind);
  return [
    {
      title: "Votre profil",
      fields: [
        field("account_type", "Vous êtes…", "choice", { required: true, options: types, value: types[0]?.value ?? "" }),
        field("display_name", "Nom affiché sur vos annonces", "text", { required: true, maxLength: 80 }),
        field("city", "Ville", "choice", { required: true, options: CITIES }),
        field("phone", "Téléphone", "phone", { required: true, maxLength: 20 }),
      ],
    },
  ];
}

export type Publisher = { accountType: string; suspended: boolean; approved: boolean; admin: boolean };

/** Why this member cannot publish this kind of ad, as the site says it; null when they can. */
export function publishBlock(kind: AdKind, who: Publisher): { title: string; message: string } | null {
  if (who.suspended) {
    return {
      title: "Compte suspendu",
      message: "Votre compte a été suspendu par l’administrateur du site. Vous ne pouvez plus publier d’annonce et vos annonces en ligne sont masquées.",
    };
  }
  const service = isServiceAccount(who.accountType);
  if (kind === "service") {
    if (who.admin || service || who.accountType === "particulier") return null;
    // A showroom (professional car seller) and a professional service provider are two distinct accounts.
    if (who.accountType === "garage") {
      return {
        title: "Compte Services auto requis",
        message:
          "Votre compte est un compte professionnel vendeur de voitures. Pour proposer des services, créez un compte Services auto distinct avec une autre adresse e-mail.",
      };
    }
    return { title: "Dépôt de service indisponible", message: "Ce type de compte ne peut pas publier d’annonce de service." };
  }
  if (kind === "voiture" && service) {
    return {
      title: "Compte Services auto",
      message: "Votre compte sert à proposer des services automobiles. Pour vendre une voiture, créez un compte vendeur avec une autre adresse e-mail.",
    };
  }
  // The site lets the administrator write part ads without the approval asked of professionals.
  const exempt = kind === "piece" && who.admin;
  if (!exempt && sellerNeedsProfessionalApproval(who.accountType, who.approved)) {
    return {
      title: "Compte professionnel en attente de validation",
      message: "Votre demande a été enregistrée. L’administrateur doit l’approuver avant votre première annonce.",
    };
  }
  return null;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** The file extension of a JPEG, PNG or WebP photo, read from its first bytes; null for anything else. */
export function photoExtension(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  const starts = (signature: number[], offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return "jpg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  return null;
}

/** The bytes of a base64 photo sent by the phone; null when the text is not base64. */
export function decodePhoto(data: string): Uint8Array | null {
  try {
    const text = atob(data.replace(/^data:[^,]*,/, ""));
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}
