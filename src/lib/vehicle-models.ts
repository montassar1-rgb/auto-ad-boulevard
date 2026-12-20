// Brands and their models. A model is always chosen within its brand;
// "Autre" stays available so a rare or old car can still be listed.
const CATALOG: Record<string, string> = {
  "Alfa Romeo": "147|156|159|Giulia|Giulietta|MiTo|Stelvio|Tonale",
  Audi: "A1|A3|A4|A5|A6|A7|A8|Q2|Q3|Q5|Q7|Q8|TT|e-tron",
  Avantier: "A5|C5|Z5",
  BAIC: "BJ40|D20|X25|X35|X55|X7",
  Bako: "Bee",
  BMW: "Série 1|Série 2|Série 3|Série 4|Série 5|Série 7|X1|X2|X3|X4|X5|X6|X7|i3|i4|iX",
  BYD: "Atto 3|Dolphin|Han|Seal|Seal U|Song Plus|Tang",
  Cenntro: "Avantier C5|Logistar 100|Metro",
  Changan: "Alsvin|CS15|CS35 Plus|CS55 Plus|CS75 Plus|Eado|Star Truck|UNI-K|UNI-T",
  Chery:
    "Arrizo 5|Arrizo 8|QQ|Tiggo 1X|Tiggo 2|Tiggo 2 Pro|Tiggo 3X|Tiggo 4 Pro|Tiggo 7 Pro|Tiggo 8 Pro",
  Chevrolet: "Aveo|Captiva|Cruze|Malibu|Optra|Sonic|Spark|Trax",
  Citroën:
    "Berlingo|C-Elysée|C1|C2|C3|C3 Aircross|C4|C4 Cactus|C4 X|C5|C5 Aircross|Jumper|Jumpy|Nemo|Saxo|Xsara",
  Cupra: "Ateca|Born|Formentor|Leon|Terramar",
  Dacia: "Dokker|Duster|Jogger|Lodgy|Logan|Sandero|Sandero Stepway|Spring",
  Daewoo: "Kalos|Lanos|Matiz|Nubira",
  Daihatsu: "Charade|Cuore|Sirion|Terios",
  Deepal: "S05|S07",
  DFSK: "C31|C35|Glory 500|Glory 580|K01|K05",
  Dongfeng: "AX7|Box|Mage|Rich 6|S50|Shine",
  DS: "DS 3|DS 4|DS 5|DS 7",
  FAW: "Bestune B70|Bestune T77|V80",
  Fiat: "500|500X|Doblo|Ducato|Fiorino|Grande Punto|Linea|Palio|Panda|Punto|Siena|Tipo|Uno",
  Foday: "Landfort|Lion F22",
  Ford: "EcoSport|Fiesta|Focus|Fusion|Ka|Kuga|Mondeo|Puma|Ranger|Transit",
  Foton: "Gratour|Tunland|View",
  "GAC Motor": "Emkoo|Empow|GS3|GS4|GS8",
  Geely: "Azkarra|Coolray|Emgrand|GX3 Pro|Monjaro|Okavango|Starray",
  Genesis: "G70|G80|GV70|GV80",
  "Great Wall": "Poer|Wingle 5|Wingle 7",
  Haval: "Dargo|H2|H6|H9|Jolion",
  Honda: "Accord|City|Civic|CR-V|HR-V|Jazz|ZR-V",
  Hyundai:
    "Accent|Atos|Bayon|Creta|Elantra|Getz|Grand i10|H-1|H100|i10|i20|i30|i40|ix35|Kona|Palisade|Santa Fe|Sonata|Staria|Tucson|Venue",
  "IM Motors": "IM5|IM6",
  Infiniti: "FX|Q30|Q50|QX50",
  Isuzu: "D-Max|MU-X|NPR",
  Iveco: "Daily",
  JAC: "J7|JS2|JS3|JS4|T6|T8",
  Jaguar: "E-Pace|F-Pace|F-Type|I-Pace|XE|XF|XJ",
  Jeep: "Avenger|Cherokee|Compass|Grand Cherokee|Renegade|Wrangler",
  Jetour: "Dashing|T2|X70|X70 Plus",
  JMC: "Grand Avenue|Vigus",
  JMEV: "EV3",
  Kia: "Carens|Carnival|Ceed|Cerato|EV6|K5|Niro|Optima|Picanto|Rio|Seltos|Sonet|Sorento|Soul|Sportage|Stonic",
  Lada: "Granta|Niva|Vesta",
  Lancia: "Delta|Musa|Ypsilon",
  "Land Rover":
    "Defender|Discovery|Discovery Sport|Freelander|Range Rover|Range Rover Evoque|Range Rover Sport|Range Rover Velar",
  Lexus: "ES|IS|LX|NX|RX|UX",
  "Lynk & Co": "01|06",
  "M-Hero": "917",
  Mahindra: "KUV100|Pik-Up|Scorpio|XUV300|XUV500|XUV700",
  Maxus: "D60|T60|T90",
  Mazda: "2|3|6|BT-50|CX-3|CX-30|CX-5|CX-9",
  "Mercedes-Benz":
    "Classe A|Classe B|Classe C|Classe E|Classe G|Classe S|Classe V|CLA|CLS|GLA|GLB|GLC|GLE|GLS|Sprinter|Vito",
  MG: "MG3|MG4|MG5|MG6|GT|HS|One|RX5|ZS|ZS EV",
  Mini: "Clubman|Cooper|Countryman|Paceman",
  Mitsubishi: "ASX|Attrage|Eclipse Cross|L200|Lancer|Mirage|Outlander|Pajero|Pajero Sport",
  Nissan: "Juke|Micra|Navara|Note|Patrol|Qashqai|Sunny|Terrano|X-Trail",
  "Omoda & Jaecoo": "Jaecoo J7|Jaecoo J8|Omoda C5|Omoda C7",
  Opel: "Astra|Combo|Corsa|Crossland|Grandland|Insignia|Meriva|Mokka|Vectra|Zafira",
  Peugeot:
    "106|107|108|2008|206|207|208|3008|301|307|308|406|407|408|5008|508|Boxer|Expert|Landtrek|Partner|Rifter",
  Porsche: "911|Cayenne|Cayman|Macan|Panamera|Taycan",
  Renault:
    "Arkana|Austral|Captur|Clio|Duster|Express|Fluence|Kadjar|Kangoo|Kardian|Koleos|Kwid|Laguna|Logan|Master|Megane|Sandero|Scenic|Symbol|Talisman|Trafic|Twingo",
  Seat: "Altea|Arona|Ateca|Cordoba|Ibiza|Leon|Tarraco|Toledo",
  Sinotruk: "Howo",
  Skoda: "Fabia|Kamiq|Karoq|Kodiaq|Kushaq|Octavia|Rapid|Scala|Superb",
  Smart: "Forfour|Fortwo",
  SsangYong: "Korando|Musso|Rexton|Tivoli|Torres",
  Subaru: "Forester|Impreza|Outback|XV",
  Suzuki: "Alto|Baleno|Celerio|Dzire|Ertiga|Fronx|Grand Vitara|Ignis|Jimny|S-Presso|Swift|Vitara",
  Tata: "Indica|Indigo|Super Ace|Xenon",
  Tesla: "Model 3|Model S|Model X|Model Y",
  Toyota:
    "Agya|Auris|Avensis|C-HR|Corolla|Corolla Cross|Fortuner|Hiace|Hilux|Land Cruiser|Land Cruiser Prado|RAV4|Starlet|Yaris|Yaris Cross",
  Volkswagen:
    "Amarok|Arteon|Caddy|Golf|Jetta|Passat|Polo|T-Cross|T-Roc|Taigo|Tiguan|Touareg|Touran|Transporter|Virtus",
  Volvo: "S60|S90|V40|XC40|XC60|XC90",
  Voyah: "Dream|Free",
  Wallyscar: "216|619|Iris|Izis",
  Xpeng: "G6|G9|P7",
};

export const OTHER = "Autre";

export const MODELS_BY_BRAND: Record<string, string[]> = Object.fromEntries(
  Object.entries(CATALOG).map(([brand, models]) => [brand, models.split("|")]),
);

export const BRANDS = [...Object.keys(MODELS_BY_BRAND), OTHER];

/** The models offered for a brand; empty for "Autre" or an unknown brand. */
export function modelsForBrand(brand: string | undefined): string[] {
  return (brand && MODELS_BY_BRAND[brand]) || [];
}
