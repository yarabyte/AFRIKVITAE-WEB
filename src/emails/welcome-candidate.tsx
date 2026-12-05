import { Section, Text } from "react-email";

import { EmailLayout } from "./components/email-layout";

type WelcomeCandidateEmailProps = {
  firstName: string;
};

export default function WelcomeCandidateEmail({
  firstName = "Jean-Paul",
}: WelcomeCandidateEmailProps) {
  return (
    <EmailLayout
      preview="Bienvenue sur AFRIKVITAE — complétez votre profil talent"
      title={`Bienvenue, ${firstName}`}
    >
      <Section>
        <Text className="text-muted mt-0 text-base">
          Votre adresse e-mail est confirmée. Vous pouvez maintenant compléter votre profil pour
          être visible auprès des recruteurs qui cherchent des expertises africaines.
        </Text>
        <Text className="text-muted text-base">
          Conseils pour démarrer : renseignez votre domaine, vos expériences et votre CV. Plus votre
          profil est complet, plus les opportunités pertinentes vous trouvent.
        </Text>
        <Text className="text-muted mb-0 text-sm">
          L&apos;équipe AFRIKVITAE est ravie de vous accompagner.
        </Text>
      </Section>
    </EmailLayout>
  );
}
