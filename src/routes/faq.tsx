import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { seoHead } from "@/lib/seo";

const QUESTIONS = [
  {
    q: "Comment déposer une annonce ?",
    a: "Créez un compte, cliquez sur « Déposer une annonce », décrivez votre véhicule et ajoutez vos photos. L’annonce est mise en ligne après validation par l’administrateur.",
  },
  {
    q: "Le dépôt d’une annonce est-il payant ?",
    a: "Non, le dépôt d’une annonce est actuellement gratuit.",
  },
  {
    q: "Pourquoi mon annonce n’apparaît-elle pas encore ?",
    a: "Chaque annonce est examinée avant publication. Tant qu’elle est « en attente », vous seul la voyez dans « Mes annonces ». Une annonce modifiée peut repasser en validation.",
  },
  {
    q: "Puis-je masquer mon numéro de téléphone ?",
    a: "Oui. Décochez l’affichage du téléphone lors du dépôt : votre numéro n’est alors pas enregistré sur l’annonce et les acheteurs vous écrivent par la messagerie du site.",
  },
  {
    q: "Comment contacter un vendeur ?",
    a: "Depuis la fiche de l’annonce : affichez son numéro pour l’appeler ou lui écrire sur WhatsApp, ou utilisez « Envoyer un message » pour une conversation privée dans Sayara.",
  },
  {
    q: "Je suis professionnel, comment vendre sur Sayara ?",
    a: "Choisissez « Professionnel » à l’inscription et complétez votre fiche. Après approbation par l’administrateur, vous pouvez déposer vos annonces et apparaître dans les Showrooms.",
  },
  {
    q: "Qu’est-ce que la rubrique Voiture Export ?",
    a: "Des vendeurs professionnels installés à l’étranger y proposent des voitures neuves ou d’occasion à envoyer en Tunisie. Le prix final, l’envoi et les formalités se règlent directement avec le vendeur.",
  },
  {
    q: "Comment enregistrer une annonce ou une recherche ?",
    a: "Cliquez sur le cœur d’une annonce pour la retrouver dans « Mes favoris ». Depuis la page des annonces, enregistrez votre recherche pour retrouver les nouvelles annonces correspondantes dans « Mes alertes ».",
  },
  {
    q: "Comment signaler une annonce suspecte ?",
    a: "Ouvrez l’annonce et cliquez sur « Signaler cette annonce ». L’administrateur examine le signalement ; le vendeur n’en est pas informé.",
  },
  {
    q: "Comment marquer ma voiture comme vendue ou modifier mon annonce ?",
    a: "Rendez-vous dans « Mes annonces » : vous pouvez modifier l’annonce ou la marquer comme vendue.",
  },
];

export const Route = createFileRoute("/faq")({
  staticData: { sitemap: true },
  head: () =>
    seoHead({
      title: "Questions fréquentes : vendre et acheter une voiture | Sayara",
      description:
        "Déposer une annonce, contacter un vendeur, comptes professionnels, voiture export, favoris et signalements : les réponses aux questions fréquentes sur Sayara.",
      path: "/faq",
      jsonLd: [
        {
          "@type": "FAQPage",
          mainEntity: QUESTIONS.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        },
      ],
    }),
  component: Faq,
});

function Faq() {
  return (
    <InfoPage title="Questions fréquentes" intro="Les réponses aux questions les plus courantes sur Sayara.">
      <Accordion type="multiple">
        {QUESTIONS.map((item) => (
          <AccordionItem key={item.q} value={item.q}>
            <AccordionTrigger className="text-left text-base font-semibold">{item.q}</AccordionTrigger>
            <AccordionContent className="text-base text-muted-foreground">{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <p>
        Vous ne trouvez pas votre réponse ? <Link to="/contact">Écrivez-nous</Link>.
      </p>
    </InfoPage>
  );
}
