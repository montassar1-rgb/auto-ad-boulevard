import { describe, expect, it } from "vitest";
import {
  blogCategoryFormSchema,
  blogFormSchema,
  EQUIPMENT_GROUPS,
  SPEC_SECTIONS,
  filledEquipmentGroups,
  filledSpecSections,
  newCarBrandChoices,
  meetsMinimumWltp,
  meetsChargingType,
  newCarFormSchema,
  parseNewCarSearch,
  parseVersionForm,
  parseVersionLines,
  slugify,
  specSectionsForEnergy,
} from "./catalog";

describe("voitures neuves et blog", () => {
  it("conserve le type de recharge uniquement dans la recherche électrique", () => {
    for (const typeRecharge of ["ac", "dc", "ac-dc", "rapide"])
      expect(parseNewCarSearch({ carburant: "electrique", typeRecharge })).toEqual({ carburant: "electrique", typeRecharge });
    expect(parseNewCarSearch({ carburant: "electrique", typeRecharge: "inconnu" })).toEqual({ carburant: "electrique" });
    expect(parseNewCarSearch({ carburant: "essence", typeRecharge: "ac" })).toEqual({ carburant: "essence" });
  });

  it("recherche AC selon le temps ou la puissance AC renseignée", () => {
    expect(meetsChargingType({ recharge_ac: "6 heures" }, "ac")).toBe(true);
    expect(meetsChargingType({ recharge_max_ac: "11" }, "ac")).toBe(true);
    expect(meetsChargingType({ recharge_dc: "30 minutes" }, "ac")).toBe(false);
    expect(meetsChargingType({ recharge_ac: "Non renseigné" }, "ac")).toBe(false);
  });
  it("recherche DC et recharge rapide selon le temps DC renseigné", () => {
    for (const type of ["dc", "rapide"]) {
      expect(meetsChargingType({ recharge_dc: "30 minutes" }, type)).toBe(true);
      expect(meetsChargingType({ recharge_ac: "6 heures" }, type)).toBe(false);
      expect(meetsChargingType({ recharge_dc: "Non disponible" }, type)).toBe(false);
    }
  });
  it("exige AC et DC sur la même version pour AC+DC", () => {
    expect(meetsChargingType({ recharge_ac: "6 heures", recharge_dc: "30 minutes" }, "ac-dc")).toBe(true);
    expect(meetsChargingType({ recharge_max_ac: "11", recharge_dc: "30 minutes" }, "ac-dc")).toBe(true);
    expect(meetsChargingType({ recharge_ac: "6 heures" }, "ac-dc")).toBe(false);
    expect(meetsChargingType({ recharge_dc: "30 minutes" }, "ac-dc")).toBe(false);
    expect(meetsChargingType(null, "ac-dc")).toBe(false);
  });
  it("conserve l’autonomie minimale uniquement dans la recherche électrique", () => {
    expect(parseNewCarSearch({ carburant: "electrique", autonomieMin: "400" })).toEqual({
      carburant: "electrique", autonomieMin: 400,
    });
    for (const autonomieMin of ["", "-1", "inconnu", "Infinity"])
      expect(parseNewCarSearch({ carburant: "electrique", autonomieMin })).toEqual({ carburant: "electrique" });
    expect(parseNewCarSearch({ carburant: "essence", autonomieMin: "400" })).toEqual({ carburant: "essence" });
  });

  it("filtre numériquement les autonomies WLTP, seuil inclus, sans utiliser NEDC", () => {
    expect(meetsMinimumWltp({ autonomie_electrique: "400" }, 400)).toBe(true);
    expect(meetsMinimumWltp({ autonomie_electrique: "805" }, 400)).toBe(true);
    expect(meetsMinimumWltp({ autonomie_electrique: "70" }, 400)).toBe(false);
    expect(meetsMinimumWltp({ autonomie_electrique: "399,5" }, 400)).toBe(false);
    expect(meetsMinimumWltp({ autonomie_electrique_nedc: "600" }, 400)).toBe(false);
    expect(meetsMinimumWltp({ autonomie_electrique: "Non renseigné" }, 400)).toBe(false);
    expect(meetsMinimumWltp(null, 400)).toBe(false);
  });
  it("organise les douze rubriques dans l’ordre demandé", () => {
    expect([...SPEC_SECTIONS.map((s) => s.title), ...EQUIPMENT_GROUPS.map((g) => g.label)]).toEqual(
      [
        "Caractéristiques",
        "Motorisation",
        "Transmission",
        "Dimensions",
        "Performances",
        "Consommation",
        "Équipements de sécurité",
        "Aides à la conduite",
        "Équipements extérieurs",
        "Audio et communication",
        "Équipements intérieurs",
        "Équipements fonctionnels",
      ],
    );
  });

  it("accepte les longs noms, caractéristiques et équipements sans tronquer leur contenu", () => {
    const longText = "Description détaillée ".repeat(200);
    const version = parseVersionForm({
      name: longText,
      price: "120000",
      spec_garantie: longText,
      ...Object.fromEntries(EQUIPMENT_GROUPS.map((g) => [`equip_${g.value}`, longText])),
    });
    expect(version.name).toBe(longText.trim());
    expect(version.specs["garantie"]).toBe(longText.trim());
    expect(filledSpecSections(version.specs)[0]?.rows[0]?.value).toBe(longText.trim());
    expect(filledEquipmentGroups(version.equipment).map((g) => g.items)).toEqual(
      EQUIPMENT_GROUPS.map(() => [longText.trim()]),
    );
    expect(parseVersionLines(`${longText};120000`)[0]?.name).toBe(longText.trim());
  });

  it("conserve les équipements déjà enregistrés dans les anciennes rubriques", () => {
    expect(
      filledEquipmentGroups({
        securite: ["ABS"],
        confort: ["Sellerie tissu"],
        exterieur: ["Jantes aluminium"],
        multimedia: ["Bluetooth", "Caméra de recul"],
      }),
    ).toEqual([
      { key: "securite", label: "Équipements de sécurité", items: ["ABS"] },
      { key: "exterieur", label: "Équipements extérieurs", items: ["Jantes aluminium"] },
      {
        key: "multimedia",
        label: "Audio et communication",
        items: ["Bluetooth", "Caméra de recul"],
      },
      { key: "confort", label: "Équipements intérieurs", items: ["Sellerie tissu"] },
    ]);
  });

  it("remplace la consommation par les temps de recharge uniquement en électrique", () => {
    for (const energy of ["Électrique", "Electric", "electrique", " ÉLECTRIQUE "]) {
      expect(
        specSectionsForEnergy(energy).find((section) => section.title === "Consommation")?.fields,
      ).toEqual([
        { key: "borne_recharge", label: "Borne de recharge", electricOnly: true },
        {
          key: "conso_electrique",
          label: "Consommation électrique (WLTP)",
          unit: "kWh/100 km",
          electricOnly: true,
        },
        {
          key: "recharge_max_ac",
          label: "Capacité de recharge maximale (AC)",
          unit: "kW",
          electricOnly: true,
        },
        { key: "recharge_ac", label: "Temps de recharge normale (AC)", electricOnly: true },
        { key: "recharge_dc", label: "Temps de recharge rapide (DC)", electricOnly: true },
      ]);
    }
    for (const energy of ["Essence", "Diesel", ""]) {
      expect(
        specSectionsForEnergy(energy)
          .find((section) => section.title === "Consommation")
          ?.fields.map((field) => field.key),
      ).toEqual(["conso_urbaine", "conso_extra_urbaine", "conso_mixte", "co2"]);
    }
    expect(
      specSectionsForEnergy("", "electrique")
        .find((section) => section.title === "Consommation")
        ?.fields.map((field) => field.key),
    ).toEqual([
      "borne_recharge",
      "conso_electrique",
      "recharge_max_ac",
      "recharge_ac",
      "recharge_dc",
    ]);
  });

  it("enregistre et affiche les informations spécifiques du neuf électrique sans limite de texte", () => {
    const details = {
      garantie_batterie: "8 ans ou 200.000 km",
      moteurs_electriques: "1",
      autonomie_electrique: "300",
      borne_recharge: "Offerte",
      conso_electrique: "13.5",
      recharge_max_ac: "7",
    };
    const form = {
      name: "38.88 KWH",
      price: "51900",
      spec_energie: "Électrique",
      ...Object.fromEntries(Object.entries(details).map(([key, value]) => [`spec_${key}`, value])),
    };
    const version = parseVersionForm(form);
    expect(version.specs).toEqual({ energie: "Électrique", ...details });
    const rows = filledSpecSections(version.specs).flatMap((section) => section.rows);
    expect(rows.map((row) => [row.key, row.value])).toEqual([
      ["garantie_batterie", "8 ans ou 200.000 km"],
      ["energie", "Électrique"],
      ["moteurs_electriques", "1"],
      ["autonomie_electrique", "300 km"],
      ["borne_recharge", "Offerte"],
      ["conso_electrique", "13.5 kWh/100 km"],
      ["recharge_max_ac", "7 kW"],
    ]);
    for (const energy of ["Essence", "Diesel"]) {
      expect(parseVersionForm({ ...form, spec_energie: energy }).specs).toEqual({
        energie: energy,
      });
      expect(
        filledSpecSections({ ...version.specs, energie: energy })
          .flatMap((s) => s.rows)
          .map((r) => r.key),
      ).toEqual(["energie"]);
    }
    const longText = "Garantie détaillée ".repeat(200).trim();
    expect(
      parseVersionForm({ ...form, spec_garantie_batterie: longText }).specs["garantie_batterie"],
    ).toBe(longText);
    expect(parseVersionForm({ ...form, spec_energie: "" }, "electrique").specs).toEqual(details);
  });

  it("enregistre et affiche les temps de recharge sans les anciennes consommations", () => {
    const form = {
      name: "Version électrique",
      price: "120000",
      spec_energie: "Électrique",
      spec_recharge_ac: " 7 h 30 ",
      spec_recharge_dc: "30 min (10 à 80 %)",
      spec_conso_urbaine: "5",
      spec_conso_extra_urbaine: "4",
      spec_conso_mixte: "4.5",
      spec_co2: "100",
    };
    const version = parseVersionForm(form);
    expect(version.specs).toEqual({
      energie: "Électrique",
      recharge_ac: "7 h 30",
      recharge_dc: "30 min (10 à 80 %)",
    });
    const oldSpecs = {
      conso_urbaine: "5",
      conso_extra_urbaine: "4",
      conso_mixte: "4.5",
      co2: "100",
    };
    expect(
      filledSpecSections({ ...version.specs, ...oldSpecs }).find(
        (section) => section.title === "Consommation",
      )?.rows,
    ).toEqual([
      { key: "recharge_ac", label: "Temps de recharge normale (AC)", value: "7 h 30" },
      { key: "recharge_dc", label: "Temps de recharge rapide (DC)", value: "30 min (10 à 80 %)" },
    ]);
    expect(parseVersionForm({ ...form, spec_energie: "Diesel" }).specs).toEqual({
      energie: "Diesel",
      ...oldSpecs,
    });
    expect(
      filledSpecSections({ ...version.specs, ...oldSpecs, energie: "Essence" })
        .find((section) => section.title === "Consommation")
        ?.rows.map((row) => row.key),
    ).toEqual(Object.keys(oldSpecs));
    expect(
      filledSpecSections({
        energie: "Électrique",
        ...oldSpecs,
        recharge_ac: "",
        recharge_dc: "",
      }).some((section) => section.title === "Consommation"),
    ).toBe(false);
  });

  it("enregistre l’autonomie NEDC dans les performances uniquement électriques, séparément du WLTP", () => {
    const form = {
      name: "Version électrique",
      price: "120000",
      spec_autonomie_electrique: "300",
      spec_autonomie_electrique_nedc: "350",
    };
    for (const energy of ["Électrique", ""]) {
      const version = parseVersionForm({ ...form, spec_energie: energy }, "electrique");
      expect(version.specs["autonomie_electrique_nedc"]).toBe("350");
      expect(version.specs["autonomie_electrique"]).toBe("300");
      expect(
        filledSpecSections(version.specs, "electrique")
          .find((section) => section.title === "Performances")?.rows,
      ).toEqual([
        { key: "autonomie_electrique", label: "Autonomie électrique (WLTP)", value: "300 km" },
        { key: "autonomie_electrique_nedc", label: "Autonomie électrique (NEDC)", value: "350 km" },
      ]);
    }
    for (const energy of ["Essence", "Diesel"]) {
      const version = parseVersionForm({ ...form, spec_energie: energy });
      expect(version.specs["autonomie_electrique_nedc"]).toBeUndefined();
      expect(filledSpecSections({ energie: energy, autonomie_electrique_nedc: "350" }))
        .toEqual([{ title: "Motorisation", rows: [{ key: "energie", label: "Énergie", value: energy }] }]);
    }
    expect(filledSpecSections({ energie: "Électrique" }).some(
      (section) => section.rows.some((row) => row.key === "autonomie_electrique_nedc"),
    )).toBe(false);
  });

  it("affiche la batterie, l’autonomie électrique et la recharge des hybrides avec leur consommation", () => {
    const specs = {
      energie: "Essence | Hybride rechargeable",
      puissance: "292",
      puissance_thermique: "184",
      puissance_electrique: "109",
      batterie: "19.5 kWh",
      couple_electrique: "265",
      autonomie_electrique: "101",
      conso_mixte: "1.0",
      conso_electrique: "22.6",
      recharge_ac: "2.25 heures",
    };
    for (const energie of ["Essence | Hybride rechargeable", "Essence | Hybride", "Hybride léger"]) {
      expect(
        filledSpecSections({ ...specs, energie })
          .flatMap((section) => section.rows)
          .map((row) => [row.key, row.value]),
      ).toEqual([
        ["energie", energie],
        ["batterie", "19.5 kWh"],
        ["puissance", "292 ch"],
        ["puissance_thermique", "184 ch"],
        ["puissance_electrique", "109 ch"],
        ["couple_electrique", "265 Nm"],
        ["autonomie_electrique", "101 km"],
        ["conso_mixte", "1.0 l/100 km"],
        ["conso_electrique", "22.6 kWh/100 km"],
        ["recharge_ac", "2.25 heures"],
      ]);
    }
    for (const energie of ["Essence", "Diesel", "Électrique"]) {
      expect(
        filledSpecSections({ ...specs, energie })
          .flatMap((section) => section.rows)
          .some((row) => row.key === "puissance_thermique"),
      ).toBe(false);
    }
  });

  it("réserve les champs batterie aux motorisations électriques", () => {
    for (const energy of ["Électrique", "electrique", " ÉLECTRIQUE "]) {
      const fields = specSectionsForEnergy(energy).flatMap((section) => section.fields);
      expect(fields.map((field) => field.key)).toContain("batterie");
      expect(fields.map((field) => field.key)).toContain("type_batterie");
    }
    for (const energy of ["Essence", "Diesel", ""]) {
      const fields = specSectionsForEnergy(energy).flatMap((section) => section.fields);
      expect(fields.some((field) => field.electricOnly)).toBe(false);
    }
    expect(
      specSectionsForEnergy("", "electrique")
        .flatMap((s) => s.fields)
        .some((f) => f.key === "batterie"),
    ).toBe(true);
    expect(
      specSectionsForEnergy("Essence", "electrique")
        .flatMap((s) => s.fields)
        .some((f) => f.electricOnly),
    ).toBe(false);
  });

  it("enregistre et affiche les batteries renseignées uniquement en électrique", () => {
    const form = {
      name: "Électrique",
      price: "120000",
      spec_energie: "Électrique",
      spec_batterie: "60 kWh",
      spec_type_batterie: "Lithium-ion",
    };
    const version = parseVersionForm(form);
    expect(version.specs).toEqual({
      energie: "Électrique",
      batterie: "60 kWh",
      type_batterie: "Lithium-ion",
    });
    expect(filledSpecSections(version.specs)[0]?.rows).toEqual([
      { key: "energie", label: "Énergie", value: "Électrique" },
      { key: "batterie", label: "Batterie", value: "60 kWh" },
      { key: "type_batterie", label: "Type de batterie", value: "Lithium-ion" },
    ]);
    expect(parseVersionForm({ ...form, spec_energie: "Essence" }).specs).toEqual({
      energie: "Essence",
    });
    expect(filledSpecSections({ ...version.specs, energie: "Diesel" })[0]?.rows).toEqual([
      { key: "energie", label: "Énergie", value: "Diesel" },
    ]);
    expect(
      filledSpecSections({ batterie: "60 kWh", type_batterie: "LFP" }, "electrique")[0]?.rows,
    ).toHaveLength(2);
    expect(
      filledSpecSections({ energie: "Électrique", batterie: "", type_batterie: "" })[0]?.rows,
    ).toHaveLength(1);
  });
  it("n’affiche que les marques ayant un modèle électrique dans la recherche électrique", () => {
    expect(
      newCarBrandChoices(["Bako", "Bako", "BYD"]),
    ).toEqual(["Bako", "BYD"]);
    expect(newCarBrandChoices(["Audi", "Bako", "Autre"])).toEqual([
      "Audi",
      "Bako",
    ]);
  });

  it("ne propose pas de marque absente du catalogue et accepte un catalogue vide", () => {
    expect(newCarBrandChoices(["Isuzu", "Audi", "Isuzu"])).toEqual(["Isuzu", "Audi"]);
    expect(newCarBrandChoices([])).toEqual([]);
  });

  it("conserve le concessionnaire avec les autres filtres", () => {
    expect(
      parseNewCarSearch({ concessionnaire: "City Car", marque: "Kia", carburant: "essence" }),
    ).toEqual({ concessionnaire: "City Car", marque: "Kia", carburant: "essence" });
    expect(parseNewCarSearch({ concessionnaire: "Inconnu" })).toEqual({});
  });
  it("conserve les filtres du neuf sans les critères d’occasion", () => {
    expect(
      parseNewCarSearch({
        marque: "Kia",
        categorie: "citadine",
        carburant: "essence",
        boite: "manuelle",
        prixMin: "50000",
        prixMax: "70000",
        tri: "prix-decroissant",
        ville: "Tunis",
      }),
    ).toEqual({
      marque: "Kia",
      categorie: "citadine",
      carburant: "essence",
      boite: "manuelle",
      prixMin: 50000,
      prixMax: 70000,
      tri: "prix-decroissant",
    });
    expect(parseNewCarSearch({ categorie: "inconnue", prixMax: "-1" })).toEqual({});
  });
  it("fabrique une adresse lisible à partir d'un nom", () => {
    expect(slugify("Citroën C3 Aircross")).toBe("citroen-c3-aircross");
    expect(slugify("  Neuf ou occasion : comment choisir ?")).toBe(
      "neuf-ou-occasion-comment-choisir",
    );
  });

  it("lit les versions écrites « Nom ; prix »", () => {
    expect(parseVersionLines("1.0 L Style ; 53500\n\n1.2 L GT Line BVA ; 61 900")).toEqual([
      { name: "1.0 L Style", price: 53500 },
      { name: "1.2 L GT Line BVA", price: 61900 },
    ]);
    expect(() => parseVersionLines("1.0 L Style")).toThrow();
    expect(() => parseVersionLines("1.0 L Style ; gratuit")).toThrow();
  });

  it("refuse une voiture neuve sans prix ou de marque inconnue", () => {
    const car = {
      dealer_name: "City Car",
      brand: "Kia",
      model: "Picanto",
      body_type: "citadine",
      fuel: "essence",
      gearbox: "manuelle",
      price_from: "53500",
      engine: "1.0 L",
      power_hp: "",
      description: "",
      versions: "",
    };
    expect(newCarFormSchema.safeParse(car).success).toBe(true);
    expect(newCarFormSchema.parse({ ...car, body_type: "compact" }).body_type).toBe("compact");
    expect(parseNewCarSearch({ categorie: "compact" })).toEqual({ categorie: "compact" });
    expect(newCarFormSchema.parse({ ...car, body_type: "cabriolet" }).body_type).toBe("cabriolet");
    expect(parseNewCarSearch({ categorie: "cabriolet" })).toEqual({ categorie: "cabriolet" });
    expect(newCarFormSchema.parse({ ...car, body_type: "coupe" }).body_type).toBe("coupe");
    expect(parseNewCarSearch({ categorie: "coupe" })).toEqual({ categorie: "coupe" });
    expect(newCarFormSchema.safeParse({ ...car, price_from: "0" }).success).toBe(false);
    expect(newCarFormSchema.safeParse({ ...car, brand: "Inconnue" }).success).toBe(false);
    expect(newCarFormSchema.safeParse({ ...car, dealer_name: "" }).success).toBe(false);
    expect(newCarFormSchema.safeParse({ ...car, dealer_name: "Inconnu" }).success).toBe(false);
  });

  it("refuse un article sans rubrique connue", () => {
    const post = {
      title: "Bien acheter une voiture",
      category: "conseils",
      excerpt: "Les points à vérifier avant de signer.",
      content: "Un texte d'article suffisamment long pour être publié.",
    };
    expect(blogFormSchema.safeParse(post).success).toBe(true);
    expect(blogFormSchema.safeParse({ ...post, category: "Sport auto !" }).success).toBe(false);
    expect(blogFormSchema.safeParse({ ...post, category: "" }).success).toBe(false);
  });

  it("limite les champs de référencement d'un article", () => {
    const post = {
      title: "Bien acheter une voiture",
      category: "conseils",
      excerpt: "Les points à vérifier avant de signer.",
      content: "Un texte d'article suffisamment long pour être publié.",
    };
    const ok = blogFormSchema.safeParse({
      ...post,
      slug: "bien-acheter-voiture-occasion",
      meta_title: "a".repeat(70),
      meta_description: "b".repeat(160),
    });
    expect(ok.success).toBe(true);
    expect(blogFormSchema.safeParse(post).data?.slug).toBe("");
    expect(blogFormSchema.safeParse({ ...post, meta_title: "a".repeat(71) }).success).toBe(false);
    expect(blogFormSchema.safeParse({ ...post, meta_description: "b".repeat(161) }).success).toBe(
      false,
    );
    expect(blogFormSchema.safeParse({ ...post, slug: "Mon Article" }).success).toBe(false);
  });

  it("valide une rubrique du blog", () => {
    const parsed = blogCategoryFormSchema.safeParse({ name: " Voitures électriques ", position: "5" });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({ name: "Voitures électriques", slug: "", position: 5 });
    expect(blogCategoryFormSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(blogCategoryFormSchema.safeParse({ name: "Essais", slug: "Essais Auto" }).success).toBe(
      false,
    );
    expect(blogCategoryFormSchema.safeParse({ name: "Essais", meta_title: "t".repeat(71) }).success).toBe(
      false,
    );
  });

  it("lit la fiche complète d'une version", () => {
    const version = parseVersionForm({
      name: " 1.0 L Style ",
      price: "53 500",
      spec_puissance: "67",
      spec_boite: " Manuelle ",
      spec_couple: "",
      equip_securite: "ABS\n\n  Airbags frontaux \n",
      equip_confort: "",
    });
    expect(version).toEqual({
      name: "1.0 L Style",
      slug: "1-0-l-style",
      price: 53500,
      specs: { puissance: "67", boite: "Manuelle" },
      equipment: { securite: ["ABS", "Airbags frontaux"] },
    });
    expect(() => parseVersionForm({ name: "", price: "53500" })).toThrow();
    expect(() => parseVersionForm({ name: "Style", price: "0" })).toThrow();
    expect(() => parseVersionForm({ name: "Style", price: "gratuit" })).toThrow();
  });

  it("n'affiche que les lignes renseignées, avec leur unité", () => {
    expect(filledSpecSections({ puissance: "67", boite: "Manuelle", inconnu: "x" })).toEqual([
      { title: "Motorisation", rows: [{ key: "puissance", label: "Puissance", value: "67 ch" }] },
      {
        title: "Transmission",
        rows: [{ key: "boite", label: "Boîte de vitesses", value: "Manuelle" }],
      },
    ]);
    expect(filledSpecSections(null)).toEqual([]);
  });
});
