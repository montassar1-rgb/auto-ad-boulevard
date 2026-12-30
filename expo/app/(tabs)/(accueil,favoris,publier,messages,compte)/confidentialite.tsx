import { Linking, ScrollView, Text, View } from "react-native";

import { Display } from "@/components/display";
import { Button } from "@/components/ui/Button";
import { readable } from "@/lib/layout";
import { useTabSpace } from "@/lib/tab-space";
import { SITE_URL } from "@/lib/tabs";
import { space } from "@/lib/theme";

const CONTACT_EMAIL = "contact@sayara.tn";

/** The app's own policy; the site's page at /confidentialite carries the same section for the stores. */
const SECTIONS: { title: string; lines: string[] }[] = [
  {
    title: "Données que vous nous confiez",
    lines: [
      "Compte : votre adresse e-mail et votre mot de passe, conservé sous forme chiffrée. Le même compte sert dans l’application et sur sayara.tn, avec le nom, le téléphone et la ville saisis sur le site.",
      "Annonces : le texte, les photos et le téléphone que vous publiez, visibles par tous une fois l’annonce validée.",
      "Messages : ceux que vous échangez avec un vendeur ou un acheteur, visibles uniquement par les deux participants.",
      "Recherches : les filtres choisis servent à afficher les résultats et ne sont pas enregistrés.",
    ],
  },
  {
    title: "Connexion",
    lines: [
      "Votre session est conservée dans le stockage sécurisé de votre téléphone pour vous garder connecté ; elle est effacée à la déconnexion.",
      "Avec « Continuer avec Google », Google nous transmet votre adresse e-mail et votre nom, et traite cette connexion selon ses propres règles.",
    ],
  },
  {
    title: "Publicité",
    lines: [
      "L’application affiche des bannières Google AdMob. Nous demandons des annonces non personnalisées : elles ne reposent pas sur votre profil publicitaire.",
      "Pour afficher et mesurer ces annonces, Google reçoit des informations techniques sur votre appareil, comme son modèle, son système et son adresse IP.",
      "Si votre téléphone vous demande l’autorisation de suivre votre activité et que vous acceptez, Google peut aussi utiliser l’identifiant publicitaire de l’appareil pour mesurer les annonces et limiter leur répétition. Vous pouvez refuser, ou changer d’avis dans les réglages du téléphone.",
    ],
  },
  {
    title: "Accès au téléphone",
    lines: [
      "L’application ne demande ni votre position, ni vos contacts, ni votre appareil photo.",
      "Photos : lorsque vous déposez une annonce, vous choisissez dans votre galerie les photos à publier ; seules celles que vous sélectionnez nous sont envoyées.",
      "Les boutons « Appeler » et « Itinéraire » ouvrent le téléphone ou l’application de cartes de votre appareil, uniquement lorsque vous appuyez dessus.",
    ],
  },
  {
    title: "Pourquoi nous utilisons ces données",
    lines: [
      "Pour créer et sécuriser votre compte, permettre les échanges entre acheteurs et vendeurs et afficher les annonces. Nous ne vendons pas vos données.",
    ],
  },
  {
    title: "Vos droits",
    lines: [
      "Vous pouvez supprimer votre compte vous-même depuis l’onglet Compte, avec « Supprimer mon compte ». La suppression est définitive et efface aussi vos annonces, vos photos, vos favoris et vos messages.",
      `Pour consulter ou corriger vos données, ou pour toute autre demande, écrivez à ${CONTACT_EMAIL}.`,
    ],
  },
  {
    title: "Responsable",
    lines: ["Sayara.tn — 1 rue de Paris, Berges du Lac — +216 55 725 791."],
  },
];

export default function PrivacyScreen() {
  const tabSpace = useTabSpace();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: space.inset, paddingBottom: tabSpace + space.group, gap: space.group }}
    >
      <View style={{ gap: space.stack }}>
        <Display size={28} accessibilityRole="header">
          Politique de confidentialité
        </Display>
        <Text className="text-[17px] text-muted-foreground">
          Ce que l’application Sayara collecte, et pourquoi.
        </Text>
      </View>
      {SECTIONS.map((section) => (
        <View key={section.title} style={{ gap: space.stack }}>
          <Display size={22} accessibilityRole="header">
            {section.title}
          </Display>
          {section.lines.map((line) => (
            <Text key={line} className="text-[17px] text-foreground" style={{ lineHeight: 24 }}>
              {line}
            </Text>
          ))}
        </View>
      ))}
      <View style={{ gap: space.stack }}>
        <Button variant="tinted" onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)}>
          {`Écrire à ${CONTACT_EMAIL}`}
        </Button>
        <Button variant="ghost" onPress={() => void Linking.openURL(`${SITE_URL}/confidentialite`)}>
          Lire la politique complète du site
        </Button>
      </View>
    </ScrollView>
  );
}
