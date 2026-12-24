import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
import { seoHead } from "@/lib/seo";
import { CONTACT_EMAIL, PUBLISHER } from "@/lib/site-info";

export const Route = createFileRoute("/mentions-legales")({
  staticData: { sitemap: true },
  head: () =>
    seoHead({
      title: "Mentions légales | Sayara",
      description:
        "Éditeur, coordonnées et hébergement du site Sayara, la plateforme d’annonces automobiles en Tunisie.",
      path: "/mentions-legales",
    }),
  component: LegalNotice,
});

function LegalNotice() {
  return (
    <InfoPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>
        Le site Sayara est édité par <strong>{PUBLISHER.name}</strong>.
      </p>
      <ul>
        <li>Adresse : {PUBLISHER.address}</li>
        <li>
          Téléphone : <a href={`tel:${PUBLISHER.phone.replace(/\s/g, "")}`}>{PUBLISHER.phone}</a>
        </li>
        <li>
          E-mail : <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </li>
      </ul>
      <h2>Hébergement</h2>
      <p>Le site et ses données sont hébergés par {PUBLISHER.host}.</p>
      <h2>Contenu des annonces</h2>
      <p>
        Les annonces, photos, messages et commentaires sont publiés par les membres, qui en restent
        responsables. Sayara met les vendeurs et les acheteurs en relation et n’est pas partie aux
        ventes conclues entre eux. Toute annonce peut être signalée depuis sa page ou depuis la page{" "}
        <Link to="/contact">Contact</Link>.
      </p>
      <h2>Propriété intellectuelle</h2>
      <p>
        Le nom Sayara, son logo et la présentation du site ne peuvent pas être réutilisés sans
        accord de l’éditeur. Les marques et logos des constructeurs automobiles appartiennent à
        leurs propriétaires respectifs.
      </p>
      <h2>Voir aussi</h2>
      <p>
        <Link to="/conditions-utilisation">Conditions d’utilisation</Link> ·{" "}
        <Link to="/confidentialite">Politique de confidentialité</Link>
      </p>
    </InfoPage>
  );
}
