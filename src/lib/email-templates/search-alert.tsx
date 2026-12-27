import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  searchName?: string;
  title?: string;
  price?: string;
  city?: string;
  url?: string;
}

const SITE = "https://sayara.tn";

const SearchAlertEmail = ({ searchName, title, price, city, url }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>
      {title
        ? `${title} vient d’être publiée sur Sayara`
        : "Une nouvelle annonce correspond à votre recherche"}
    </Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Sayara</Text>
        <Heading style={heading}>Une nouvelle annonce correspond à votre recherche</Heading>
        <Text style={text}>
          {searchName
            ? `Bonjour, une annonce vient d’être publiée pour votre recherche enregistrée « ${searchName} ».`
            : "Bonjour, une annonce vient d’être publiée pour l’une de vos recherches enregistrées."}
        </Text>
        <Section style={card}>
          <Text style={cardTitle}>{title || "Nouvelle annonce"}</Text>
          {price ? <Text style={cardPrice}>{price}</Text> : null}
          {city ? <Text style={cardMeta}>{city}</Text> : null}
        </Section>
        <Button style={button} href={url || `${SITE}/annonces`}>
          Voir l’annonce
        </Button>
        <Text style={note}>
          Vous retrouvez toutes vos alertes dans Mon compte → Mes alertes, où vous pouvez aussi
          supprimer une recherche enregistrée.
        </Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: SearchAlertEmail,
  subject: (data: Record<string, unknown>) =>
    data["searchName"]
      ? `Nouvelle annonce pour votre recherche « ${data["searchName"]} »`
      : "Nouvelle annonce pour votre recherche Sayara",
  displayName: "Alerte de recherche",
  previewData: {
    searchName: "Peugeot 208 à Tunis",
    title: "Peugeot 208 Allure 2021",
    price: "54 500 DT",
    city: "Tunis",
    url: `${SITE}/annonces`,
  },
} satisfies TemplateEntry;

const main = { backgroundColor: "#ffffff", fontFamily: "Arial, Helvetica, sans-serif" };
const container = { padding: "24px 25px", maxWidth: "520px" };
const brand = {
  color: "#E4161A",
  fontSize: "22px",
  fontWeight: "bold" as const,
  margin: "0 0 20px",
};
const heading = { color: "#1a1a1a", fontSize: "22px", lineHeight: "28px", margin: "0 0 12px" };
const text = { color: "#333333", fontSize: "15px", lineHeight: "23px", margin: "0 0 18px" };
const card = {
  border: "1px solid #e5e5e5",
  borderRadius: "10px",
  padding: "14px 18px",
  margin: "0 0 22px",
};
const cardTitle = {
  color: "#1a1a1a",
  fontSize: "17px",
  fontWeight: "bold" as const,
  margin: "0 0 6px",
};
const cardPrice = {
  color: "#1E4B5F",
  fontSize: "18px",
  fontWeight: "bold" as const,
  margin: "0 0 4px",
};
const cardMeta = { color: "#666666", fontSize: "14px", margin: "0" };
const button = {
  backgroundColor: "#E4161A",
  color: "#ffffff",
  borderRadius: "8px",
  padding: "12px 22px",
  fontSize: "15px",
  fontWeight: "bold" as const,
  textDecoration: "none",
};
const note = { color: "#777777", fontSize: "13px", lineHeight: "20px", margin: "24px 0 0" };
