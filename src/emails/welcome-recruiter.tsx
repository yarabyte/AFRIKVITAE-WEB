import { Section, Text } from "react-email";

import { EmailLayout } from "./components/email-layout";

type WelcomeRecruiterEmailProps = {
  name: string;
};

export default function WelcomeRecruiterEmail({ name = "Recruteur" }: WelcomeRecruiterEmailProps) {
  return (
    <EmailLayout
      preview="Bienvenue sur AFRIKVITAE — découvrez les talents"
      title={`Bienvenue, ${name}`}
    >
      <Section>
        <Text className="text-muted mt-0 text-base">
          Votre adresse e-mail est confirmée. Créez votre organisation pour explorer les profils
          d&apos;experts africains et publier vos opportunités.
        </Text>
        <Text className="text-muted text-base">
          La formule Découverte vous permet de commencer gratuitement. Les formules payantes
          débloquent davantage de consultations et la messagerie — sans jamais garantir un entretien
          ou un recrutement.
        </Text>
        <Text className="text-muted mb-0 text-sm">Bonne découverte avec AFRIKVITAE.</Text>
      </Section>
    </EmailLayout>
  );
}
