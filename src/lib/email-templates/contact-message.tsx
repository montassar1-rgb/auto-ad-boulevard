import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import { CONTACT_EMAIL } from "../site-info";
import type { TemplateEntry } from "./registry";

interface Props {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const ContactMessageEmail = ({ name, email, subject, message }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>{`Nouveau message de ${name || "un visiteur"} : ${subject || "sans sujet"}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Sayara</Text>
        <Heading style={heading}>Nouveau message depuis la page Contact</Heading>
        <Section style={card}>
          <Text style={label}>Nom</Text>
          <Text style={value}>{name || "Non renseigné"}</Text>
          <Text style={label}>E-mail</Text>
          <Text style={value}>{email || "Non renseigné"}</Text>
          <Text style={label}>Sujet</Text>
          <Text style={value}>{subject || "Sans sujet"}</Text>
          <Text style={label}>Message</Text>
          <Text style={body}>{message || ""}</Text>
        </Section>
        <Text style={note}>
          Répondez directement à cet e-mail pour écrire à l’expéditeur. Le message reste aussi
          consultable dans l’administration du site.
        </Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: ContactMessageEmail,
  subject: (data: Record<string, unknown>) =>
    data["subject"] ? `Contact Sayara : ${data["subject"]}` : "Nouveau message de contact Sayara",
  displayName: "Message de contact",
  to: CONTACT_EMAIL,
  previewData: {
    name: "Amine Ben Salah",
    email: "amine@example.com",
    subject: "Question sur une annonce",
    message: "Bonjour,\nJe souhaite avoir plus d’informations sur la publication d’une annonce.",
  },
} satisfies TemplateEntry;

const main = { backgroundColor: "#ffffff", fontFamily: "Arial, Helvetica, sans-serif" };
const container = { padding: "24px 25px", maxWidth: "520px" };
const brand = { color: "#E4161A", fontSize: "22px", fontWeight: "bold" as const, margin: "0 0 20px" };
const heading = { color: "#1a1a1a", fontSize: "22px", lineHeight: "28px", margin: "0 0 16px" };
const card = { border: "1px solid #e5e5e5", borderRadius: "10px", padding: "14px 18px", margin: "0 0 18px" };
const label = { color: "#777777", fontSize: "12px", margin: "0 0 2px" };
const value = { color: "#1a1a1a", fontSize: "15px", fontWeight: "bold" as const, margin: "0 0 12px" };
const body = {
  color: "#333333",
  fontSize: "15px",
  lineHeight: "23px",
  margin: "0",
  whiteSpace: "pre-wrap" as const,
};
const note = { color: "#777777", fontSize: "13px", lineHeight: "20px", margin: "0" };
