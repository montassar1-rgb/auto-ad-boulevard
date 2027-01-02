// Titles and descriptions of the signed-in pages. The sign-in layout renders in the browser only,
// so the server stops at its head(): the layout must name the page itself, from this one list.
const PAGES = {
  "/_authenticated/admin": [
    "Gestion du site — Sayara",
    "Gérez les articles, les voitures neuves, les annonces d’occasion, les comptes et les bornes de recharge.",
  ],
  "/_authenticated/admin_/annonces/$id": [
    "Modifier une annonce — Sayara",
    "Modifiez ou validez une annonce de voiture d'occasion.",
  ],
  "/_authenticated/admin_/versions/$carId": [
    "Versions d'une voiture neuve — Sayara",
    "Complétez la fiche technique de chaque version.",
  ],
  "/_authenticated/deposer": [
    "Déposer une annonce — Sayara",
    "Publiez gratuitement votre annonce de voiture, en tant que particulier ou professionnel.",
  ],
  "/_authenticated/deposer-piece": [
    "Vendre une pièce détachée — Sayara",
    "Déposez gratuitement une annonce de pièce auto neuve ou d'occasion, en tant que particulier ou professionnel.",
  ],
  "/_authenticated/deposer-service": [
    "Déposer une annonce de service auto — Sayara",
    "Publiez gratuitement votre service automobile : garage, lavage, pneus, carrosserie, pièces, import, assurance ou location.",
  ],
  "/_authenticated/mes-annonces": [
    "Mes annonces — Sayara",
    "Gérez vos annonces auto : modifiez-les, marquez-les comme vendues ou supprimez-les.",
  ],
  "/_authenticated/mes-annonces_/$id": [
    "Modifier mon annonce — Sayara",
    "Modifiez le contenu, le prix et les photos de votre annonce.",
  ],
  "/_authenticated/mes-favoris": [
    "Mes favoris — Sayara",
    "Retrouvez les voitures d'occasion que vous avez gardées en favoris.",
  ],
  "/_authenticated/mes-pieces": [
    "Mes pièces — Sayara",
    "Gérez vos annonces de pièces détachées : modifiez-les ou supprimez-les.",
  ],
  "/_authenticated/mes-pieces_/$id": [
    "Modifier ma pièce — Sayara",
    "Modifiez le contenu, le prix et les photos de votre annonce de pièce.",
  ],
  "/_authenticated/mes-recherches": [
    "Mes alertes — Sayara",
    "Consultez vos recherches enregistrées et les nouvelles annonces qui leur correspondent.",
  ],
  "/_authenticated/mes-services": [
    "Mes services — Sayara",
    "Gérez vos annonces de services auto : modifiez-les ou supprimez-les.",
  ],
  "/_authenticated/mes-services_/$id": [
    "Modifier mon service — Sayara",
    "Modifiez le contenu, le lieu et les photos de votre annonce de service.",
  ],
  "/_authenticated/messages": [
    "Mes messages — Sayara",
    "Échangez en privé avec les acheteurs et vendeurs sur Sayara.",
  ],
  "/_authenticated/mon-compte": [
    "Mon compte — Sayara",
    "Modifiez votre nom, votre téléphone, votre adresse e-mail et votre mot de passe.",
  ],
} as const satisfies Record<string, readonly [string, string]>;

export type AccountPage = keyof typeof PAGES;

const NOINDEX = { name: "robots", content: "noindex" };

export function accountHead(page: AccountPage) {
  const [title, description] = PAGES[page];
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      NOINDEX,
    ],
  };
}

/** Head of the sign-in layout: the page it wraps, or only "noindex" for an unknown one. */
export function accountLayoutHead(routeId: string | undefined) {
  return routeId && Object.hasOwn(PAGES, routeId)
    ? accountHead(routeId as AccountPage)
    : { meta: [NOINDEX] };
}

/** Short name of a signed-in page, for the navigation trail. */
export function accountPageName(routeId: string): string | null {
  return Object.hasOwn(PAGES, routeId)
    ? PAGES[routeId as AccountPage][0].replace(/ — Sayara$/, "")
    : null;
}
