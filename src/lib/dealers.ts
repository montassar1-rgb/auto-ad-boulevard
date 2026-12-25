// Fixed directory snapshot from the source chosen by the owner, checked 2026-12-20.
export const DEALERS_SOURCE = "https://www.auto-plus.tn/les-concessionnaires.html";
export const DEALER_CONTACTS_SOURCE = "https://www.automobile.tn/fr/neuf/concessionnaires";
export const DEALER_CONTACTS_CHECKED = "21 décembre 2026";
export type Dealer = {
  name: string;
  sourceUrl: string;
  brands: string[];
  address?: string;
  phones?: string[];
  contactSourceUrl?: string;
};
export const DEALERS: Dealer[] = [
  {
    name: "Syllectum Cars & Trucks",
    address: "Route express Gammarth, Immeuble Le Pôle",
    phones: ["51 059 059"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/syllectum-cars-trucks",
    sourceUrl: "https://www.automobile.tn/fr/neuf/sinotruk",
    brands: ["Sinotruk"],
  },
  {
    name: "TransVet",
    address: "11, rue de Mercure, Zone industrielle Ben Arous – 2013 Tunisie",
    phones: ["79 396 396"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/baic",
    sourceUrl: "https://www.automobile.tn/fr/neuf/baic",
    brands: ["BAIC"],
  },
  {
    name: "Automobiles Zouari",
    address: "Route de Sousse GP1 km7 2033 – Mégrine",
    phones: ["70 130 130", "73 343 233", "70 130 060"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/automobiles-zouari",
    sourceUrl: "https://www.automobile.tn/fr/neuf/maxus/edeliver-3/50-kwh",
    brands: ["Maxus"],
  },
  {
    name: "Auto Hall",
    address: "Route De La Marsa 2046\nTunis, Tunisie",
    phones: ["29 949 044", "93 107 107"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/auto-hall",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/auto-hall",
    brands: ["M-Hero", "Voyah"],
  },
  {
    name: "TLM MOTORS",
    address: "42 rue de l'artisanat ZI Charguia II 2035 Tunis Carthage",
    phones: ["70 258 732", "70 258 731"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/tlm-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/tlm-motors",
    brands: ["FAW"],
  },
  {
    name: "Universal Motors SARL",
    address: "86, Rue 8603, Zone industrielle Charguia 1, 2035 Tunis, Tunisie",
    phones: ["36 028 020"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/universal-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/universal-motors-sarl",
    brands: ["Volvo", "Lynk & Co"],
  },
  {
    name: "Hyacinth Automotive",
    address: "Avantier Club: Les Berges du Lac1, Av. principale, Tunis 1053",
    phones: ["93 10 44 72"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/hyacinth-automotive",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/hyacinth",
    brands: ["Avantier", "Cenntro"],
  },
  {
    name: "BAKO MOTORS",
    address: "6 rue de Beja - Z.I. El Mghira - Fouchana Tunis 2082",
    phones: ["+216 50 22 28 20"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/bako-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/bako",
    brands: ["Bako"],
  },
  {
    name: "Asian Auto",
    address: "Rue Platon, ZI Kheireddine – 2015 Le Kram - Tunisie",
    phones: ["31 38 43 50"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/asian-auto",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/asian-auto",
    brands: ["GAC Motor"],
  },
  {
    name: "SOMACOM",
    address:
      "GP1 Km 5, direction Sfax, El Jem - 5160\nR6W3+J38, Rue des Minéraux, Zone industrielle Charguia 1, Tunis\nSecteur Grand Tunis Tel : 56132000",
    phones: ["31 588 600"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/somacom",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/somacom",
    brands: ["Foday"],
  },
  {
    name: "Société Tunisienne de l’Automobile",
    address: "Z.I. Borej Ghorbel 2096 Ben Arous",
    phones: ["31 390 290"],
    contactSourceUrl:
      "https://www.automobile.tn/fr/neuf/concessionnaires/sta-societe-tunisienne-dautomobiles",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/STA",
    brands: ["Chery"],
  },
  {
    name: "BYD Tunisie - Helios",
    address: "Rue Al Harir, Zone Industrielle Bir El Kassâa. 2059 – Ben Arous",
    phones: ["36 038 000"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/helios-cars",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/byd-tunisie-helios",
    brands: ["BYD"],
  },
  {
    name: "Wallys Protocols",
    address: "Portail de Carthage, Ain Zaghouan Nord",
    phones: ["+216 92 483 417"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/wallys-protocols",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/wallys-protocols",
    brands: ["IM Motors"],
  },
  {
    name: "Wallys Motors",
    address: "Portail de Carthage. Ain Zaghouan Nord, Tunis",
    phones: ["98 153 080", "99 105 897"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/wallys-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/wallys-motors",
    brands: ["Jetour"],
  },
  {
    name: "Italcar",
    address:
      "Showroom Mégrine : Zone Industrielle Megrine-GP1 Km 5.5، Mégrine 2014\nTel : 31 363 250\nShowroom les Berges du Lac : Bd. principal les berges du lac - 2045 – Tunis",
    phones: ["55 799 543"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/italcar",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Italcar",
    brands: ["Jeep", "Fiat", "Changan", "Deepal", "JMC"],
  },
  {
    name: "CLH Motors",
    address: "Avenue Khadija ben Arfa Centre Urbain Nord Immeuble Etraton , Tunis",
    phones: ["50 139 529", "50 512 877"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/clh-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/clh-motors",
    brands: ["JAC"],
  },
  {
    name: "BEIJING MOTORS",
    address: "Route Boumerdes Km 1, Mahdia, Tunisie",
    phones: ["20 178 888", "20 439 999"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/beijing-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/beijing-motors",
    brands: ["JMEV"],
  },
  {
    name: "XP Cars Tunisia",
    address: "Route de la Marsa GP9, Sidi Daoud 2046, Tunisie",
    phones: ["+216 31 39 80 50"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/xp-cars-tunisia",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/xp-cars-tunisia",
    brands: ["Xpeng"],
  },
  {
    name: "Ulysse Car Trading",
    address: "70, Rue de l’Industrie – 8600 Charguia",
    phones: ["22 212 221"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/ulysse-car-trading",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/ulysse-car-trading",
    brands: ["Omoda & Jaecoo"],
  },
  {
    name: "STAFIM PEUGEOT",
    address:
      "Peugeot\nRue du Lac Leman - 1053 Les Berges du Lac\nOpel\n85 avenue louis Braille, 1003 Cité El Khadhra Tunis\nTél: 70 019 851",
    phones: ["70 019 851"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/stafim-peugeot",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/STAFIM-PEUGEOT",
    brands: ["Peugeot"],
  },
  {
    name: "City Car",
    address: "Rue des Usines ZI La Goulette - Le Kram",
    phones: ["(+216) 36 406 200"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/city-cars",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/City-Car",
    brands: ["Kia"],
  },
  {
    name: "ALPHA FORD",
    address:
      "Showroom Alpha Ford\nLimite du Boulevard B Lotissement El Khalij, Les Berges du Lac\nAprès Vente\nAutoroute A1 - Sortie Hammam-lif, Mornag - Ben Arous",
    phones: ["71 100 600"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/alpha-ford",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/ALPHA-FORD",
    brands: ["Ford"],
  },
  {
    name: "ARTES RENAULT Tunisie",
    address: "39 Avenue Kheireddine Pacha - 1002 - Tunis Belvédère",
    phones: ["71 188 700"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/artes",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/ARTES-RENAULT-Tunisie",
    brands: ["Dacia", "Renault"],
  },
  {
    name: "Alpha Hyundai Motor",
    address: "ROUTE DE LA MARSA GP 9 AIN ZAGHOUAN Cité El Mhiri, Tunis",
    phones: ["31 398 000"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/alpha-hyundai-motor",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Alpha-Hyundai-Motor",
    brands: ["Hyundai", "Genesis"],
  },
  {
    name: "Le Moteur S.A",
    address: "8 COMPLEXE INDUSTRIEL CHARGUIA 1 2035 TUNIS, TUNISIE",
    phones: ["31 300 400"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/le-moteur-sa",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Le-Moteur-S.A",
    brands: ["Mercedes-Benz", "Tata"],
  },
  {
    name: "Ennakl Automobiles",
    address:
      "Volkswagen, Volkswagen Utilitaires, Seat\nZ.I Ariana - Aéroport - BP 129 - 1080 Tunis\nAudi, Porsche, Skoda\nRoute Régionale 23 - Tunis la Goulette\nCupra\nRue El menzah, Tunis 2045",
    phones: ["36 036 036", "36 036 000"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/ennakl-automobiles",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Ennakl",
    brands: ["Volkswagen", "Seat", "Audi", "Porsche", "Skoda", "Cupra"],
  },
  {
    name: "Ben Jemâa Motors S.A.",
    address: "Avenue Sadok Mokaddem, les Berges du Lac 1",
    phones: ["70 837 355"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/ben-jemaa-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Ben-Jemaa-Motors",
    brands: ["Mini", "BMW"],
  },
  {
    name: "WallysCar",
    address: "190 Avenue du 15 Octobre 1963, El Kabaria, Tunis Sud",
    phones: ["70 164 164", "29 381 438"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/wallys-car",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/wallyscar",
    brands: ["Wallyscar"],
  },
  {
    name: "ATLAS AUTO",
    address: "Zone industrielle Megrine, 2013, Ben Arous",
    phones: ["31 31 66 66"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/atlas-auto",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/atlas-auto",
    brands: ["Great Wall", "Foton"],
  },
  {
    name: "Car Pro",
    address: "26 rue Al Khawarizmi, Zone industrielle du Kram (LAC III)",
    phones: ["70 60 35 00"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/car-pro",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/car-pro",
    brands: ["Suzuki"],
  },
  {
    name: "OIS Motors",
    address: "Rue 8612 impasse n° 5, ZI Charguia 1",
    phones: ["31 34 20 20"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/ois-motors",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/ois-motors",
    brands: ["MG"],
  },
  {
    name: "BSB Toyota",
    address: "Zone industrielle Sidi Daoud\nRoute de la Marsa Tunis",
    phones: ["36 404 600"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/bsb-toyota",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/BSB",
    brands: ["Toyota"],
  },
  {
    name: "AURES AUTO",
    address: "28, rue 8600, La Charguia 2035 Tunis",
    phones: ["(+216) 71 806 100", "(+216) 71 809 856"],
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/AURES-AUTO",
    brands: ["Citroën"],
  },
  {
    name: "Alpha International",
    address: "Boulevard B – Lotissement el khalij Les Berges du lac\nTunis",
    phones: ["70 011 370"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/alpha-international",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Alpha-International",
    brands: ["Jaguar", "Land Rover"],
  },
  {
    name: "Afrique Auto",
    address: "Z.I Charguia II TUNIS CARTHAGE ARIANA 1",
    phones: ["71 940 514"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/afrique-auto",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Afrique-Auto",
    brands: ["Chevrolet", "Opel", "Isuzu"],
  },
  {
    name: "NIMR Tunisie",
    address: "Route de La Marsa, GP9. Cité El Mhiri, Ain Zaghouan 2045",
    phones: ["31 31 36 46"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/nimr",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/nimr",
    brands: ["Dongfeng", "DFSK"],
  },
  {
    name: "ADEV",
    address: "39 Avenue Kheireddine Pacha, 1002 Tunis",
    phones: ["71 188 700"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/adev",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/ADEV",
    brands: ["Nissan"],
  },
  {
    name: "Japanese Motors Company",
    address: "Route de Gammarth\nBP 127 - 2076 Marsa Erriadh",
    phones: ["(+216) 36 407 900"],
    contactSourceUrl:
      "https://www.automobile.tn/fr/neuf/concessionnaires/jmc-japanese-motors-company",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/jmc",
    brands: ["Honda"],
  },
  {
    name: "Sam tunisie",
    address: "48 avenue Kheireddine PACHA - Montplaisir - 1002 TUNIS",
    phones: ["71.901.340"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/sam",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Sam-tunisie",
    brands: ["Mitsubishi"],
  },
  {
    name: "Sotudis",
    address:
      "Tunis : Parc Industriel Ben Arous GP1 km 5.5. / Tél : 70.131.000\nSousse : Route de Tunis KM 125.8 Parc Remila, Akouda / Tél : 70.131.040\nSfax: Route de Gabes, Boulevard de l’Environnement km 2.5 / Tél : 70.130.182",
    phones: ["70 131 000"],
    contactSourceUrl: "https://www.automobile.tn/fr/neuf/concessionnaires/sotudis",
    sourceUrl: "https://www.auto-plus.tn/concessionnaire/Sotudis",
    brands: ["Mahindra", "SsangYong", "Geely"],
  },
];

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim();
}

export function searchDealers(query: string): Dealer[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return DEALERS.filter((dealer) => {
    const text = normalize([dealer.name, ...dealer.brands].join(" "));
    return words.every((word) => text.includes(word));
  }).sort((a, b) => a.name.localeCompare(b.name, "fr"));
}
