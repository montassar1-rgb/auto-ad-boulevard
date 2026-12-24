import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/conditions-utilisation")({
  staticData: { sitemap: true },
  head: () =>
    seoHead({
      title: "Conditions d’utilisation | Sayara",
      description:
        "Règles d’utilisation de Sayara : comptes, dépôt et validation des annonces, messagerie, commentaires et signalements.",
      path: "/conditions-utilisation",
    }),
  component: Terms,
});

function Terms() {
  return (
    <InfoPage
      title="Conditions d’utilisation"
      intro="En utilisant Sayara, vous acceptez les règles ci-dessous."
    >
      <h2>Le service</h2>
      <p>
        Sayara est une plateforme d’annonces automobiles : voitures d’occasion, voitures proposées
        à l’export vers la Tunisie, catalogue de voitures neuves, comparateurs et articles. Sayara
        met en relation vendeurs et acheteurs ; la vente se conclut directement entre eux, sans
        intervention de Sayara dans la transaction ni dans le paiement.
      </p>
      <h2>Comptes</h2>
      <ul>
        <li>La consultation du site est libre. Un compte est nécessaire pour déposer une annonce, écrire à un vendeur, commenter, enregistrer des favoris ou des alertes.</li>
        <li>Vous choisissez à l’inscription un compte particulier, professionnel ou export. Les comptes professionnels et export doivent être approuvés par l’administrateur avant de pouvoir déposer une annonce.</li>
        <li>Vous êtes responsable de l’exactitude des informations de votre compte et de la confidentialité de votre mot de passe.</li>
      </ul>
      <h2>Annonces</h2>
      <ul>
        <li>Le dépôt d’une annonce est actuellement gratuit.</li>
        <li>Chaque annonce est examinée par l’administrateur avant sa mise en ligne. Une annonce modifiée peut repasser en validation.</li>
        <li>L’annonce doit décrire un véhicule réel que vous avez le droit de vendre, avec un prix, un kilométrage, des photos et une description exacts.</li>
        <li>Sont refusés : les annonces trompeuses ou en double, les contenus illégaux ou offensants, et les photos qui ne vous appartiennent pas.</li>
        <li>Marquez votre annonce comme vendue dès que le véhicule n’est plus disponible.</li>
      </ul>
      <h2>Messagerie et commentaires</h2>
      <p>
        La messagerie sert aux échanges entre un acheteur et le vendeur d’une annonce. Les
        commentaires sur les voitures neuves sont publics. Les propos injurieux, le démarchage et
        les tentatives de fraude sont interdits.
      </p>
      <h2>Signalements et modération</h2>
      <p>
        Vous pouvez signaler une annonce ou un commentaire. L’administrateur peut refuser, modifier,
        suspendre ou supprimer une annonce ou un commentaire, et suspendre un compte qui ne respecte
        pas ces règles. Les annonces d’un compte suspendu ne sont plus affichées.
      </p>
      <h2>Conseils de prudence</h2>
      <ul>
        <li>Voyez le véhicule et ses papiers avant tout paiement.</li>
        <li>N’envoyez pas d’argent à l’avance à un vendeur que vous n’avez pas rencontré.</li>
        <li>Pour une voiture à l’export, vérifiez avec le vendeur le prix final, les frais d’envoi et les formalités d’importation.</li>
      </ul>
      <h2>Informations du catalogue</h2>
      <p>
        Les prix et fiches techniques des voitures neuves, les coordonnées des concessionnaires, la
        liste des bornes de recharge et les résumés des comparateurs sont fournis à titre indicatif.
        Faites-les confirmer par le concessionnaire avant un achat.
      </p>
      <h2>Responsabilité</h2>
      <p>
        Sayara ne garantit ni l’état des véhicules, ni l’exactitude des annonces publiées par les
        membres, ni l’issue d’une vente.
      </p>
      <h2>Évolution des conditions</h2>
      <p>
        Ces conditions peuvent être mises à jour ; la version en vigueur est celle publiée sur cette
        page. Pour toute question, utilisez la page <Link to="/contact">Contact</Link>. Le traitement
        de vos données est décrit dans la{" "}
        <Link to="/confidentialite">politique de confidentialité</Link>.
      </p>
    </InfoPage>
  );
}
