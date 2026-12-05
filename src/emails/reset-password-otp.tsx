import { Section, Text } from "react-email";

import { EmailLayout } from "./components/email-layout";

type ResetPasswordOtpEmailProps = {
  otp: string;
  expiresInMinutes?: number;
};

export default function ResetPasswordOtpEmail({
  otp = "715204",
  expiresInMinutes = 10,
}: ResetPasswordOtpEmailProps) {
  return (
    <EmailLayout
      preview={`Code de réinitialisation AFRIKVITAE : ${otp}`}
      title="Réinitialisation du mot de passe"
    >
      <Section>
        <Text className="text-muted mt-0 text-base">
          Vous avez demandé à réinitialiser votre mot de passe. Utilisez le code ci-dessous :
        </Text>
        <Text className="text-brand my-6 text-center text-3xl font-semibold tracking-[0.35em]">
          {otp}
        </Text>
        <Text className="text-muted mb-0 text-sm">
          Ce code expire dans {expiresInMinutes} minutes. Si vous n&apos;êtes pas à l&apos;origine
          de cette demande, ignorez cet e-mail — votre mot de passe reste inchangé.
        </Text>
      </Section>
    </EmailLayout>
  );
}
