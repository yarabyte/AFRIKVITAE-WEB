import { Section, Text } from "react-email";

import { EmailLayout } from "./components/email-layout";

type VerificationOtpEmailProps = {
  otp: string;
  expiresInMinutes?: number;
};

export default function VerificationOtpEmail({
  otp = "482913",
  expiresInMinutes = 10,
}: VerificationOtpEmailProps) {
  return (
    <EmailLayout
      preview={`Votre code de vérification AFRIKVITAE : ${otp}`}
      title="Vérifiez votre adresse e-mail"
    >
      <Section>
        <Text className="text-muted mt-0 text-base">
          Bienvenue sur AFRIKVITAE. Saisissez ce code pour confirmer votre inscription :
        </Text>
        <Text className="text-brand my-6 text-center text-3xl font-semibold tracking-[0.35em]">
          {otp}
        </Text>
        <Text className="text-muted mb-0 text-sm">
          Ce code expire dans {expiresInMinutes} minutes. Si vous n&apos;êtes pas à l&apos;origine
          de cette demande, ignorez cet e-mail.
        </Text>
      </Section>
    </EmailLayout>
  );
}
