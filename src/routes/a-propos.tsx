import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/info-page";
import { Button } from "@/components/ui/button";
import { seoHead } from "@/lib/seo";

export const Route = createFileRoute("/a-propos")({
  staticData: { sitemap: true },
  head: () =>
    seoHead({
      title: "À propos de Sayara, le rendez-vous automobile en Tunisie",
      description:
        "Sayara réunit les annonces de voitures d’occasion, les voitures neuves, les voitures électriques et l’export vers la Tunisie.",
      path: "/a-propos",
    }),
  component: About,
});

function About() {
  return (
    <InfoPage
      title="À propos de Sayara"
      intro="Sayara est le rendez-vous automobile dédié à la Tunisie : acheter, vendre et s’informer au même endroit."
    >
      <h2>Ce que vous trouvez sur Sayara</h2>
      <ul>
        <li><Link to="/annonces">Voitures d’occasion</Link> proposées par des particuliers et des professionnels, validées avant leur mise en ligne.</li>
        <li><Link to="/neuf">Voitures neuves</Link> avec prix, fiches techniques par version, photos et concessionnaires.</li>
        <li><Link to="/neuf" search={{ carburant: "electrique" }}>Voitures électriques</Link>, comparateur et liste des bornes de recharge.</li>
        <li><Link to="/export">Voiture Export</Link> : des professionnels à l’étranger proposent des véhicules à envoyer en Tunisie.</li>
        <li><Link to="/professionnels" search={{}}>Showrooms</Link> : l’annuaire des vendeurs professionnels approuvés.</li>
        <li><Link to="/blog">Le magazine auto</Link> : actualités, essais et conseils.</li>
      </ul>
      <h2>Notre engagement</h2>
      <p>
        Chaque annonce est examinée avant publication, les comptes professionnels sont approuvés par
        notre équipe et toute annonce peut être signalée en un clic. Les vendeurs choisissent
        d’afficher ou non leur numéro ; une messagerie privée permet d’échanger sans le communiquer.
      </p>
      <p className="flex flex-wrap gap-3 pt-3">
        <Button asChild>
          <Link to="/deposer" className="!text-primary-foreground !no-underline">Déposer une annonce</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/contact" className="!text-foreground !no-underline">Nous contacter</Link>
        </Button>
      </p>
    </InfoPage>
  );
}
