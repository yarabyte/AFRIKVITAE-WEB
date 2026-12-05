import { Section, Text } from "react-email";

import { EmailLayout } from "./components/email-layout";

type NewLoginAlertEmailProps = {
  name: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  occurredAt?: string;
};

export default function NewLoginAlertEmail({
  name = "Utilisateur",
  ipAddress = "—",
  userAgent = "—",
  occurredAt = new Date().toISOString(),
}: NewLoginAlertEmailProps) {
  return (
    <EmailLayout
      preview="Nouvelle connexion à votre compte AFRIKVITAE"
      title="Nouvelle connexion détectée"
    >
      <Section>
        <Text className="text-muted mt-0 text-base">
          Bonjour {name}, une nouvelle connexion a été effectuée sur votre compte AFRIKVITAE.
        </Text>
        <Text className="text-muted text-sm">
          <strong>Date :</strong> {occurredAt}
          <br />
          <strong>Adresse IP :</strong> {ipAddress ?? "—"}
          <br />
          <strong>Appareil :</strong> {userAgent ?? "—"}
        </Text>
        <Text className="text-muted mb-0 text-sm">
          Si ce n&apos;était pas vous, changez immédiatement votre mot de passe et contactez le
          support.
        </Text>
      </Section>
    </EmailLayout>
  );
}
