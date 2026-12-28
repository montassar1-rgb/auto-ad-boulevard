import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
import { seoHead } from "@/lib/seo";
import { CONTACT_EMAIL, PUBLISHER } from "@/lib/site-info";

export const Route = createFileRoute("/confidentialite")({
  staticData: { sitemap: true },
  head: () =>
    seoHead({
      title: "Politique de confidentialité | Sayara",
      description:
        "Quelles données Sayara collecte, pourquoi, qui les reçoit, quels cookies sont utilisés et comment exercer vos droits.",
      path: "/confidentialite",
    }),
  component: Privacy,
});

function Privacy() {
  return (
    <InfoPage
      title="Politique de confidentialité"
      intro={`Cette page explique quelles données ${PUBLISHER.name} traite lorsque vous utilisez Sayara.`}
    >
      <h2>Données que vous nous confiez</h2>
      <ul>
        <li><strong>Compte</strong> : adresse e-mail, mot de passe (conservé sous forme chiffrée), nom, téléphone, ville ; pour les professionnels et vendeurs export : nom commercial, adresse, logo et pays.</li>
        <li><strong>Annonces</strong> : description du véhicule, prix, photos, ville et, si vous l’avez choisi, votre numéro de téléphone. Si vous masquez votre numéro, il n’est pas conservé sur l’annonce.</li>
        <li><strong>Messages</strong> échangés avec un vendeur ou un acheteur, visibles uniquement par les deux participants.</li>
        <li><strong>Commentaires</strong> sur les voitures neuves, publiés avec votre nom.</li>
        <li><strong>Favoris, recherches enregistrées et alertes</strong>, visibles par vous seul.</li>
        <li><strong>Signalements</strong> et <strong>messages envoyés depuis la page Contact</strong>, lus par l’administrateur.</li>
      </ul>
      <h2>Ce qui est public</h2>
      <p>
        Une annonce en ligne est visible par tous, avec le nom du vendeur, sa ville et son téléphone
        s’il est affiché. Les professionnels approuvés apparaissent dans l’annuaire des showrooms
        avec leur nom, leur adresse, leur téléphone et leur logo. Les comptes particuliers ne sont
        pas listés publiquement.
      </p>
      <h2>Pourquoi nous utilisons ces données</h2>
      <p>
        Pour créer et sécuriser votre compte, publier et modérer les annonces, permettre les
        échanges entre acheteurs et vendeurs, vous montrer les annonces correspondant à vos alertes
        et répondre à vos demandes. Nous ne vendons pas vos données.
      </p>
      <h2>Connexion</h2>
      <p>
        Lorsque vous vous connectez, votre session est enregistrée dans le stockage local de votre
        navigateur pour vous garder connecté ; elle est effacée à la déconnexion. Si vous choisissez
        « Continuer avec Google », Google nous transmet votre adresse e-mail et votre nom, et traite
        cette connexion selon ses propres règles.
      </p>
      <h2>Statistiques de visite</h2>
      <p>
        Nous utilisons l’outil de statistiques de Lovable. Il n’utilise aucun cookie, n’enregistre
        rien sur votre appareil, ne conserve pas les adresses IP et ne permet pas de vous
        identifier. Lovable collecte ces données pour nous.{" "}
        <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">
          La politique de confidentialité de Lovable
        </a>{" "}
        explique comment elles sont traitées.
      </p>
      <p>
        Il enregistre : les pages visitées, le site d’où vous venez, votre pays, votre navigateur,
        votre système d’exploitation et votre type d’appareil, le temps passé, la vitesse de
        chargement des pages, les erreurs, ainsi que les boutons et liens sur lesquels vous cliquez.
        Les données détaillées sont conservées 90 jours et les résumés quotidiens un an.
      </p>
      <p>
        Nous enregistrons les clics pour chaque visiteur, sauf si votre navigateur envoie un signal
        Global Privacy Control. Nous comptons les statistiques de visite de base pour chaque
        visiteur : pages visitées, temps passé, vitesse des pages et erreurs. Cela n’utilise aucun
        cookie et ne vous identifie pas.
      </p>
      <h2>Cookies</h2>
      <p>
        Avec votre accord, Google Analytics mesure les visites, les pages consultées et les
        informations générales de navigateur et d’appareil. Il utilise notamment le cookie
        « _ga » pour distinguer les visites. Le suivi Google Analytics est désactivé avant
        votre accord, dans l’aperçu et sur les pages privées du site. Vous pouvez retirer
        votre accord avec « Paramètres des cookies » en bas de page ; le signal Global
        Privacy Control vaut refus. Les réglages publicitaires restent séparés.
        Voir la <a href="https://support.google.com/analytics/answer/11593727?hl=fr" target="_blank" rel="noopener noreferrer">documentation de Google Analytics</a>.
      </p>
      <p>
        Notre hébergeur dépose un seul cookie strictement nécessaire. Il garantit que toutes les
        pages que vous chargez proviennent de la même version du site. Il ne contient aucune
        information sur vous et expire dans un délai de 7 jours.
      </p>
      <h2>Publicité</h2>
      <p>
        Le site peut afficher des bannières de partenaires et des annonces Google AdSense. Lorsque
        les annonces Google sont actives, Google affiche d’abord son message de consentement : selon
        votre choix, Google et ses partenaires peuvent déposer des cookies et utiliser des données
        de navigation pour mesurer et personnaliser les annonces. Vous pouvez modifier ce choix à
        tout moment avec le lien « Paramètres de confidentialité publicitaire » en bas de page. Les
        annonces Google ne sont pas chargées si votre navigateur envoie un signal Global Privacy
        Control.
      </p>
      <h2>Autres services techniques</h2>
      <ul>
        <li>Les polices d’écriture sont chargées depuis Google Fonts : votre navigateur contacte donc les serveurs de Google, qui reçoivent votre adresse IP.</li>
        <li>Les résumés des comparateurs sont rédigés par un service d’intelligence artificielle à partir des fiches techniques du site ; aucune donnée de votre compte ne lui est transmise.</li>
        <li>Les boutons de partage WhatsApp et Facebook ouvrent ces services uniquement lorsque vous cliquez dessus.</li>
      </ul>
      <h2 id="applications">Applications Android et iOS</h2>
      <p>
        Les applications Sayara pour Android et iOS utilisent le même compte que le site et
        affichent les mêmes annonces. Ce qui suit s’ajoute au reste de cette page.
      </p>
      <ul>
        <li><strong>Compte et messages</strong> : l’application traite votre adresse e-mail, votre mot de passe (conservé sous forme chiffrée) et les messages que vous échangez, visibles uniquement par les deux participants. Les filtres de recherche ne sont pas enregistrés.</li>
        <li><strong>Connexion</strong> : votre session est conservée dans le stockage sécurisé de votre téléphone et effacée à la déconnexion. Avec « Continuer avec Google », Google nous transmet votre adresse e-mail et votre nom.</li>
        <li><strong>Publicité</strong> : l’application affiche des bannières Google AdMob. Nous demandons des annonces non personnalisées ; pour les afficher et les mesurer, Google reçoit des informations techniques sur votre appareil, comme son modèle, son système et son adresse IP.</li>
        <li><strong>Accès au téléphone</strong> : l’application ne demande ni votre position, ni vos contacts, ni votre appareil photo, ni vos photos. Les boutons « Appeler » et « Itinéraire » ouvrent le téléphone ou l’application de cartes uniquement lorsque vous appuyez dessus.</li>
        <li><strong>Suppression du compte</strong> : écrivez à <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> ; la suppression efface aussi vos annonces et vos messages.</li>
      </ul>
      <h2>Vos droits</h2>
      <p>
        Vous pouvez modifier vos informations dans « Mon compte », modifier ou retirer vos annonces
        dans « Mes annonces », et supprimer vos favoris et alertes. Pour consulter, corriger ou
        faire supprimer vos données, ou pour fermer votre compte, écrivez à{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> ou utilisez la page{" "}
        <Link to="/contact">Contact</Link>.
      </p>
      <h2>Responsable</h2>
      <p>
        {PUBLISHER.name} — {PUBLISHER.address} — {PUBLISHER.phone}. Voir aussi les{" "}
        <Link to="/mentions-legales">mentions légales</Link>.
      </p>
    </InfoPage>
  );
}
