import { GooglePrivacySettings } from "@/components/advertising-provider";
import { CookieSettingsButton } from "@/components/cookie-settings";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { blogCategoriesQueryOptions } from "@/lib/catalog";
import logoDark from "@/assets/brand/sayara-logo-on-dark.png.asset.json";

const link =
  "text-sm text-brand-ink-foreground/65 transition-colors hover:text-brand-ink-foreground";
export function SiteFooter() {
  const { data: categories = [] } = useQuery(blogCategoriesQueryOptions);
  return (
    <footer className="mt-16 bg-brand-ink text-brand-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="block w-fit" aria-label="Sayara, accueil">
            <img
              src={logoDark.url}
              alt=""
              width={886}
              height={160}
              className="h-auto w-64 max-w-full"
            />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-ink-foreground/65">
            Votre prochain véhicule, au même endroit. Voitures neuves, annonces d’occasion et
            conseils auto, entre particuliers et professionnels.
          </p>
        </div>
        <nav aria-label="Acheter une voiture" className="flex flex-col gap-3">
          <h2 className="font-bold">Acheter une voiture</h2>
          <Link to="/neuf" className={link}>
            Voitures neuves
          </Link>
          <Link to="/annonces" className={link}>
            Voitures d’occasion
          </Link>
          <Link to="/annonces" search={{ vendeur: "particulier" }} className={link}>
            Annonces de particuliers
          </Link>
          <Link to="/professionnels" search={{}} className={link}>
            Annuaire des professionnels
          </Link>
          <Link to="/annonces" search={{ vendeur: "garage" }} className={link}>
            Annonces de professionnels
          </Link>
        </nav>
        <nav aria-label="Le magazine auto" className="flex flex-col gap-3">
          <h2 className="font-bold">Le magazine auto</h2>
          <Link to="/blog" className={link}>
            Tous les articles
          </Link>
          {categories.map((category) => (
            <Link
              key={category.slug}
              to="/blog"
              search={{ rubrique: category.slug }}
              className={link}
            >
              {category.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Vendre sur Sayara" className="flex flex-col gap-3">
          <h2 className="font-bold">Vendre sur Sayara</h2>
          <Link to="/deposer" className={link}>
            Déposer une annonce
          </Link>
          <Link to="/mes-annonces" className={link}>
            Gérer mes annonces
          </Link>
          <Link to="/deposer-service" className={link}>
            Proposer un service auto
          </Link>
          <Link to="/auth" className={link}>
            Connexion / Inscription
          </Link>
          <Link to="/" className={link}>
            Accueil
          </Link>
        </nav>
      </div>
      <nav
        aria-label="Informations"
        className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-3 border-t border-brand-ink-foreground/15 px-4 py-5"
      >
        <Link to="/a-propos" className={link}>À propos</Link>
        <Link to="/contact" className={link}>Contact</Link>
        <Link to="/services" search={{}} className={link}>Services auto</Link>
        <Link to="/estimation" search={{}} className={link}>Estimer une voiture</Link>
        <Link to="/comparateur-occasion" search={{}} className={link}>Comparateur d’occasions</Link>
        <Link to="/guide-import" search={{}} className={link}>Guide d’importation</Link>
        <Link to="/faq" className={link}>Questions fréquentes</Link>
        <Link to="/mentions-legales" className={link}>Mentions légales</Link>
        <Link to="/conditions-utilisation" className={link}>Conditions d’utilisation</Link>
        <Link to="/confidentialite" className={link}>Confidentialité</Link>
      </nav>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-brand-ink-foreground/15 px-4 py-5 text-xs text-brand-ink-foreground/60">
        <p>© Sayara — Le rendez-vous automobile.</p>
        <GooglePrivacySettings />
        <CookieSettingsButton />
        <p>Particuliers & professionnels</p>
      </div>
    </footer>
  );
}
