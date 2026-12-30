import { GooglePrivacySettings } from "@/components/advertising-provider";
import { CookieSettingsButton } from "@/components/cookie-settings";
import { AppStoreLogo } from "@/components/app-store-logo";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { blogCategoriesQueryOptions } from "@/lib/catalog";
import { mobileAppLinksQueryOptions } from "@/lib/mobile-app-links";
import { CONTACT_EMAIL } from "@/lib/site-info";
import logoDark from "@/assets/brand/sayara-logo-on-dark.png.asset.json";

const link =
  "text-sm text-brand-ink-foreground/65 transition-colors hover:text-brand-ink-foreground";
export function SiteFooter() {
  const { data: categories = [] } = useQuery(blogCategoriesQueryOptions);
  const { data: appLinks } = useQuery(mobileAppLinksQueryOptions);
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
          <a href={`mailto:${CONTACT_EMAIL}`} className={`${link} mt-3 inline-block underline`}>
            {CONTACT_EMAIL}
          </a>
          <div className="mt-5">
            <h2 className="text-sm font-semibold">Télécharger l’application</h2>
            <div className="mt-3 grid max-w-xs grid-cols-2 gap-2">
              {[
                { name: "Android", store: "Google Play" as const, url: appLinks?.android_url },
                { name: "iOS", store: "App Store" as const, url: appLinks?.ios_url },
              ].map((platform) => {
                const badge = (
                  <>
                    <AppStoreLogo store={platform.store} />
                    <span className="min-w-0 text-left">
                      <span className="block text-[9px] leading-tight text-brand-ink-foreground/65">
                        {platform.url ? `Télécharger pour ${platform.name}` : `${platform.name} · Bientôt disponible`}
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold">{platform.store}</span>
                    </span>
                  </>
                );
                const badgeClass = "flex min-h-12 min-w-0 items-center gap-1.5 rounded-lg border border-brand-ink-foreground/30 px-2 py-1.5 [&>svg]:size-6";
                return platform.url ? (
                  <a
                    key={platform.name}
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Télécharger pour ${platform.name} sur ${platform.store}`}
                    className={`${badgeClass} transition-colors hover:bg-brand-ink-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current`}
                  >
                    {badge}
                  </a>
                ) : (
                  <div key={platform.name} className={badgeClass}>{badge}</div>
                );
              })}
            </div>
          </div>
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
          <Link to="/deposer-piece" className={link}>
            Vendre une pièce détachée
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
        <Link to="/pieces-detachees" search={{}} className={link}>Pièces détachées</Link>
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
