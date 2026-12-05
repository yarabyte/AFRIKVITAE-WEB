import type { ReactElement } from "react";
import nodemailer from "nodemailer";
import { render } from "react-email";

import NewLoginAlertEmail from "@/emails/new-login-alert";
import ResetPasswordOtpEmail from "@/emails/reset-password-otp";
import VerificationOtpEmail from "@/emails/verification-otp";
import WelcomeCandidateEmail from "@/emails/welcome-candidate";
import WelcomeRecruiterEmail from "@/emails/welcome-recruiter";
import { env } from "@/env";
import { logger } from "@/server/logger";
import { captureMail } from "@/server/notifications/captured-mails";

type SendMailInput = {
  to: string;
  subject: string;
  react: ReactElement;
};

function createTransport() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: false,
    auth:
      env.SMTP_USER.length > 0
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASSWORD,
          }
        : undefined,
  });
}

const globalForMailer = globalThis as typeof globalThis & {
  __afrikvitaeTransport?: ReturnType<typeof createTransport>;
};

function getTransport() {
  globalForMailer.__afrikvitaeTransport ??= createTransport();
  return globalForMailer.__afrikvitaeTransport;
}

export async function sendMail(input: SendMailInput): Promise<void> {
  const html = await render(input.react);
  const text = await render(input.react, { plainText: true });

  if (process.env.NODE_ENV === "test") {
    captureMail({ to: input.to, subject: input.subject, html, text });
  }

  try {
    await getTransport().sendMail({
      from: env.MAIL_FROM,
      to: input.to,
      subject: input.subject,
      html,
      text,
    });
  } catch (error) {
    // En test, Mailpit peut être absent : la capture mémoire suffit.
    if (process.env.NODE_ENV === "test") {
      logger.warn({ err: error, to: input.to }, "SMTP send failed in test (captured in memory)");
      return;
    }
    throw error;
  }
}

export async function sendVerificationOtpEmail(email: string, otp: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "Votre code de vérification AFRIKVITAE",
    react: VerificationOtpEmail({ otp, expiresInMinutes: 10 }),
  });
}

export async function sendResetPasswordOtpEmail(email: string, otp: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "Réinitialisation de votre mot de passe AFRIKVITAE",
    react: ResetPasswordOtpEmail({ otp, expiresInMinutes: 10 }),
  });
}

export async function sendWelcomeCandidateEmail(email: string, firstName: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "Bienvenue sur AFRIKVITAE",
    react: WelcomeCandidateEmail({ firstName }),
  });
}

export async function sendWelcomeRecruiterEmail(email: string, name: string): Promise<void> {
  await sendMail({
    to: email,
    subject: "Bienvenue sur AFRIKVITAE — espace recruteur",
    react: WelcomeRecruiterEmail({ name }),
  });
}

export async function sendNewLoginAlertEmail(input: {
  email: string;
  name: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  await sendMail({
    to: input.email,
    subject: "Nouvelle connexion à votre compte AFRIKVITAE",
    react: NewLoginAlertEmail({
      name: input.name,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      occurredAt: new Date().toLocaleString("fr-FR", { timeZone: "Africa/Douala" }),
    }),
  });
}
