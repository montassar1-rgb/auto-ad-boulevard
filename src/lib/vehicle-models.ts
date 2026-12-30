// Brands and their models. A model is always chosen within its brand;
// "Autre" stays available so a rare or old car can still be listed.
const CATALOG: Record<string, string> = {
  Abarth: "500",
  "Alfa Romeo": "147|156|159|Giulia|Giulietta|MiTo|Stelvio|Tonale",
  Audi: "A1|A3|A4|A5|A6|A7|A8|Q2|Q3|Q5|Q7|Q8|TT|e-tron|A3 Sportback|A3 Berline|Q3 Sportback|A6 Sportback e-tron|Q6 e-tron|A1 Sportback|A5 Sportback|A8 L|E-tron Sportback|Q4 E-tron|Q5 Sportback|S5",
  Avantier: "A5|C5|Z5|Avantier C|Commuter",
  BAIC: "BJ40|D20|X25|X35|X55|X7|U5 Plus",
  Bako: "Bee|B-Van",
  BMW: "Série 1|Série 2|Série 3|Série 4|Série 5|Série 7|X1|X2|X3|X4|X5|X6|X7|i3|i4|iX|Série 2 Gran Coupé|Série 3 Hybride|Série 4 Gran Coupé|Série 4 Coupé|Z4|Série 5 Hybride|i5|X1 Hybride|iX2|X3 Hybride|iX3|iX1|Série 1 3p|Série 3 GT|Série 6 Cabriolet|Série 6 Gran Coupé|XM",
  BYD: "Atto 3|Dolphin|Han|Seal|Seal U|Song Plus|Tang|Dolphin Surf|Tang EV|King|Qin Plus|Sealion 7|Song",
  Cenntro: "Avantier C5|Logistar 100|Metro|Logistar 210 Pickup|Logistar 210|Logistar 260",
  Changan:
    "Alsvin|CS15|CS35 Plus|CS55 Plus|CS75 Plus|Eado|Star Truck|UNI-K|UNI-T|New Star Van|Star Truck Double Cabine|Hunter",
  Chery:
    "Arrizo 5|Arrizo 8|QQ|Tiggo 1X|Tiggo 2|Tiggo 2 Pro|Tiggo 3X|Tiggo 4 Pro|Tiggo 7 Pro|Tiggo 8 Pro|Tiggo 1X populaire|Tiggo 2 Pro Max|I03|Tiggo 4 HEV|Tiggo 7 PHEV|Tiggo 8 PHEV|Arrizo 8 PHEV|Tiggo 9 PHEV|Himla|E3|Tiggo 8",
  Chevrolet:
    "Aveo|Captiva|Cruze|Malibu|Optra|Sonic|Spark|Trax|Spark EUV|Groove|Captiva EV|Camaro|Sonic 4p",
  Citroën:
    "Berlingo|C-Elysée|C1|C2|C3|C3 Aircross|C4|C4 Cactus|C4 X|C5|C5 Aircross|Jumper|Jumpy|Nemo|Saxo|Xsara|C3 Populaire|Jumpy Combi|Berlingo Van|Jumpy Fourgon|C4 Picasso|Grand C4 Picasso",
  Cupra: "Ateca|Born|Formentor|Leon|Terramar|Formentor Hybride|Terramar VZ Hybride",
  Dacia: "Dokker|Duster|Jogger|Lodgy|Logan|Sandero|Sandero Stepway|Spring|Dokker Van",
  Daewoo: "Kalos|Lanos|Matiz|Nubira",
  Daihatsu: "Charade|Cuore|Sirion|Terios",
  Deepal: "S05|S07|G318",
  DFSK: "C31|C35|Glory 500|Glory 580|K01|K05|E5 PHEV|Glory iX5|K01S|K01H|K02S|C32|EC75",
  Dongfeng: "AX7|Box|Mage|Rich 6|S50|Shine|Shine Max Hybride|Forthing T5 EVO|AX4|SX3",
  DS: "DS 3|DS 4|DS 5|DS 7|DS 7 Crossback",
  FAW: "Bestune B70|Bestune T77|V80|Bestune T77 Pro|Bestune T90",
  Fiat: "500|500X|Doblo|Ducato|Fiorino|Grande Punto|Linea|Palio|Panda|Punto|Siena|Tipo|Uno|Doblo Combi|Scudo Combi|Scudo Fourgon|Panda City Cross|Punto Classic|Punto Evo|Qubo|Seicento|Tipo 5 portes",
  Foday: "Landfort|Lion F22|F22 S|F22 D|F22 Max",
  Ford: "EcoSport|Fiesta|Focus|Fusion|Ka|Kuga|Mondeo|Puma|Ranger|Transit|Territory|Everest|Ranger Raptor|Transit Minibus|Focus sedan|Mustang|Transit Custom",
  Foton:
    "Gratour|Tunland|View|Tunland G7 Simple Cabine|Tunland G7 Double Cabine|TM5 3.4T Chassis Cabine|View CS2 Van 16 places",
  "GAC Motor": "Emkoo|Empow|GS3|GS4|GS8|Emzoom",
  Geely:
    "Azkarra|Coolray|Emgrand|GX3 Pro|Monjaro|Okavango|Starray|EX2|EX5 Hybride|EX5|Cityray|Tugella|GC6|GX3",
  Genesis: "G70|G80|GV70|GV80|GV60|Electrified GV70|Electrified G80|G90|GV80 Coupé",
  "Great Wall":
    "Poer|Wingle 5|Wingle 7|Tank 300 HEV|Tank 500 HEV|Wingle 5 Simple Cabine|Wingle 5 Double Cabine|Poer MT|Poer AT|M4",
  Haval: "Dargo|H2|H6|H9|Jolion|H6 Hybride",
  Honda:
    "Accord|City|Civic|CR-V|HR-V|Jazz|ZR-V|Civic Hybride|Civic Type R|HR-V Hybride|CR-V Hybride|Brio Amaze",
  Hummer: "H3",
  Hyundai:
    "Accent|Atos|Bayon|Creta|Elantra|Getz|Grand i10|H-1|H100|i10|i20|i30|i40|ix35|Kona|Palisade|Santa Fe|Sonata|Staria|Tucson|Venue|Grand i10 Populaire|Grand i10 Sedan|i30 Fastback|Kona Electric|Tucson Hybride|Ioniq 5|Ioniq 5 N|Ioniq 6|Staria 11 places|Staria 9 places|Staria 7 places",
  "IM Motors": "IM5|IM6|IM7",
  Infiniti: "FX|Q30|Q50|QX50",
  Isuzu: "D-Max|MU-X|NPR|D-Max Double Cabine|D-Max Simple Cabine",
  Iveco: "Daily|Daily Simple Cabine",
  JAC: "J7|JS2|JS3|JS4|T6|T8|T8 4x2|T8 Pro 4x4|T9 4x4",
  Jaguar: "E-Pace|F-Pace|F-Type|I-Pace|XE|XF|XJ|X-Type",
  Jeep: "Avenger|Cherokee|Compass|Grand Cherokee|Renegade|Wrangler|Wrangler Unlimited",
  Jetour: "Dashing|T2|X70|X70 Plus|L7|T1|T2 Hybride",
  JMC: "Grand Avenue|Vigus|Vigus Simple Cabine|Vigus Double Cabine|Vigus Plus Double Cabine",
  JMEV: "EV3|Elight",
  Kia: "Carens|Carnival|Ceed|Cerato|EV6|K5|Niro|Optima|Picanto|Rio|Seltos|Sonet|Sorento|Soul|Sportage|Stonic|Picanto Populaire|Niro Hybride|Sportage PHEV|EV3|EV9|Sorento Hybride|Cee'd Sporty Wagon|Cerato 5p|Rio 5p|Rio Berline|XCeed",
  Lada: "Granta|Niva|Vesta|4x4",
  Lancia: "Delta|Musa|Ypsilon",
  "Land Rover":
    "Defender|Discovery|Discovery Sport|Freelander|Range Rover|Range Rover Evoque|Range Rover Sport|Range Rover Velar|Defender 110",
  Lexus: "ES|IS|LX|NX|RX|UX",
  "Lynk & Co": "01|06|02|08",
  "M-Hero": "917|817",
  Mahindra: "KUV100|Pik-Up|Scorpio|XUV300|XUV500|XUV700|XUV 3XO|Pick-up SC|Pick-up DC|Scorpio SUV",
  Maxus: "D60|T60|T90|eDeliver 3|G10|eDeliver 5|Deliver 9|Terron 9",
  Mazda: "2|3|6|BT-50|CX-3|CX-30|CX-5|CX-9|2 Sedan|3 sedan",
  "Mercedes-Benz":
    "Classe A|Classe B|Classe C|Classe E|Classe G|Classe S|Classe V|CLA|CLS|GLA|GLB|GLC|GLE|GLS|Sprinter|Vito|Classe A Berline|Classe C Plug-in Hybride|CLE Coupé|Classe E Plug-in Hybride|EQE Berline|GLC Plug-in Hybride|GLC Coupé|GLC Coupé Plug-in Hybride|EQE SUV|Classe G Electrique|Classe S Plug-in Hybride|190|200|220|250|AMG GT|Classe C coupé|Classe E coupé|Classe GL|Classe X|CLK|EQA|EQS Berline|GLE Coupé|ML",
  MG: "MG3|MG4|MG5|MG6|GT|HS|One|RX5|ZS|ZS EV|MG3 Hybrid+|MG4 Urban|ZS Hybrid+|S5|S6|HS Hybrid+|RX9|MG7|Cyberster|e-HS|RX8",
  Mini: "Clubman|Cooper|Countryman|Paceman|Cooper 5 portes|Cooper 3 portes|Cooper Electric|Aceman Electric|Countryman Electric|Cooper Cabriolet|John Cooper Works",
  Mitsubishi:
    "ASX|Attrage|Eclipse Cross|L200|Lancer|Mirage|Outlander|Pajero|Pajero Sport|Attrage Populaire|L200 Double Cabine|L200 Sportero",
  Nissan:
    "Juke|Micra|Navara|Note|Patrol|Qashqai|Sunny|Terrano|X-Trail|Magnite|Qashqai e-Power|Altima|Leaf|Rogue",
  "Omoda & Jaecoo": "Jaecoo J7|Jaecoo J8|Omoda C5|Omoda C7|Jaecoo J5|Omoda E5",
  Opel: "Astra|Combo|Corsa|Crossland|Grandland|Insignia|Meriva|Mokka|Vectra|Zafira|Frontera|Combo Cargo|Calibra|Kadett",
  Peugeot:
    "106|107|108|2008|206|207|208|3008|301|307|308|406|407|408|5008|508|Boxer|Expert|Landtrek|Partner|Rifter|Expert Combi|Landtrek Simple Cabine|Landtrek Double Cabine|Boxer Double Cabine|Traveller|206 Berline|208 3P|307 cc|Bipper Tepee|Partner Tepee|Pickup",
  Porsche:
    "911|Cayenne|Cayman|Macan|Panamera|Taycan|Macan Electric|Cayenne E-Hybrid|Cayenne Electric|Cayenne E-Hybrid Coupé|Taycan Cross Turismo|Panamera 4 E-Hybrid|Boxster|Cayenne Coupé",
  Renault:
    "Arkana|Austral|Captur|Clio|Duster|Express|Fluence|Kadjar|Kangoo|Kardian|Koleos|Kwid|Laguna|Logan|Master|Megane|Sandero|Scenic|Symbol|Talisman|Trafic|Twingo|Kwid Populaire|Express Van|Express Combi|Megane Sedan|Rafale|Vel Satis",
  Seat: "Altea|Arona|Ateca|Cordoba|Ibiza|Leon|Tarraco|Toledo|Leon SC",
  Sinotruk: "Howo|Bolden",
  Skoda: "Fabia|Kamiq|Karoq|Kodiaq|Kushaq|Octavia|Rapid|Scala|Superb|Slavia",
  Smart: "Forfour|Fortwo",
  Soueast: "DX3",
  SsangYong: "Korando|Musso|Rexton|Tivoli|Torres|Actyon Sports|Kyron|Stavic|XLV",
  Subaru: "Forester|Impreza|Outback|XV",
  Suzuki:
    "Alto|Baleno|Celerio|Dzire|Ertiga|Fronx|Grand Vitara|Ignis|Jimny|S-Presso|Swift|Vitara|Celerio Populaire|Jimny 3 portes|Jimny 5 portes|Ciaz",
  Tata: "Indica|Indigo|Super Ace|Xenon|Super Ace Simple Cabine|Xenon X2 Simple Cabine|Xenon X2 Double Cabine 4x2|Xenon X2 Double Cabine 4x4|Xenon SC",
  Tesla: "Model 3|Model S|Model X|Model Y",
  Toyota:
    "Agya|Auris|Avensis|C-HR|Corolla|Corolla Cross|Fortuner|Hiace|Hilux|Land Cruiser|Land Cruiser Prado|RAV4|Starlet|Yaris|Yaris Cross|Yaris Hybride|Yaris Cross Hybride|bZ4X|RAV 4 Hybride|Land Cruiser 76|Land Cruiser 300|Hilux Simple Cabine|Land Cruiser 79|Hilux Double Cabine|Hiace 16 places|Coaster|Hiace Van|Ace 14 places|Corolla Cross Hybride",
  Volkswagen:
    "Amarok|Arteon|Caddy|Golf|Jetta|Passat|Polo|T-Cross|T-Roc|Taigo|Tiguan|Touareg|Touran|Transporter|Virtus|Golf 8|Caddy Cargo|Crafter|Caddy Combi|Golf 6|Golf 7|Golf Plus|ID.4|Multivan 6.1|Passat CC|Polo Sedan|Scirocco|Tayron|up!",
  Volvo: "S60|S90|V40|XC40|XC60|XC90|EX30|EC40|ES90|EX60|EX90|S80",
  Voyah: "Dream|Free|Courage",
  Wallyscar: "216|619|Iris|Izis|Annibal|Annibal XXL|719|Wolf",
  Xpeng: "G6|G9|P7|Mona L03|P7+|X9",
};

export const OTHER = "Autre";

// New-car models stored under another spelling than the list above, so each one can be picked by its catalogue name.
const NEW_CAR_NAMES: Record<string, string> = {
  Avantier: "C",
  "Great Wall": "Haval H6 Hybride|Haval Jolion",
  Isuzu: "DMAX 2P|DMAX 4P",
  "Mercedes-Benz": "Classe G Électrique",
  MG: "3|3 Hybrid+|4 Urban|5|7",
  "Omoda & Jaecoo": "C5|E5|J5|J7|J8",
  Toyota: "Prado",
};

export const MODELS_BY_BRAND: Record<string, string[]> = Object.fromEntries(
  Object.entries(CATALOG).map(([brand, models]) => [
    brand,
    [...new Set([...models.split("|"), ...(NEW_CAR_NAMES[brand]?.split("|") ?? [])])],
  ]),
);

export const BRANDS = [...Object.keys(MODELS_BY_BRAND), OTHER];

/** The models offered for a brand; empty for "Autre" or an unknown brand. */
export function modelsForBrand(brand: string | undefined): string[] {
  return (brand && MODELS_BY_BRAND[brand]) || [];
}
