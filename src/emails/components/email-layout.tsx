import type { ReactNode } from "react";
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
  pixelBasedPreset,
  Tailwind,
} from "react-email";

const brand = {
  primary: "#0042AD",
  primaryContainer: "#1459D9",
  onPrimary: "#FFFFFF",
  gold: "#E59F22",
  background: "#FAF8FF",
  surface: "#FFFFFF",
  onSurface: "#191B23",
  onSurfaceVariant: "#434654",
  outline: "#C3C6D7",
};

type EmailLayoutProps = {
  preview: string;
  title: string;
  children: ReactNode;
};

export function EmailLayout({ preview, title, children }: EmailLayoutProps) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>{preview}</Preview>
      <Tailwind
        config={{
          presets: [pixelBasedPreset],
          theme: {
            extend: {
              colors: {
                brand: brand.primary,
                "brand-container": brand.primaryContainer,
                gold: brand.gold,
                surface: brand.surface,
                ink: brand.onSurface,
                muted: brand.onSurfaceVariant,
                line: brand.outline,
                canvas: brand.background,
              },
            },
          },
        }}
      >
        <Body className="bg-canvas text-ink font-sans">
          <Container className="bg-surface mx-auto my-8 max-w-[560px] rounded-lg px-8 py-8">
            <Section>
              <Text className="text-brand m-0 text-sm font-semibold tracking-[0.08em] uppercase">
                AFRIKVITAE
              </Text>
              <Heading className="text-ink mt-3 mb-2 text-2xl font-semibold">{title}</Heading>
            </Section>
            <Hr className="border-line my-6" />
            {children}
            <Hr className="border-line my-6" />
            <Text className="text-muted m-0 text-xs">
              AFRIKVITAE — expertises africaines, opportunités concrètes.
              <br />
              Cet e-mail a été envoyé automatiquement, merci de ne pas y répondre.
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

export { brand };
