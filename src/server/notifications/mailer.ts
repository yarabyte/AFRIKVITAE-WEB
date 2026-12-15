import type { ReactElement } from "react";
import nodemailer from "nodemailer";
import { render } from "react-email";
import { Resend } from "resend";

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

function createSmtpTransport() {
  // Port 465 = SMTPS implicite ; 587 = STARTTLS (secure: false + requireTLS).
  const secure = env.SMTP_SECURE ?? env.SMTP_PORT === 465;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure,
    requireTLS: !secure && env.SMTP_PORT === 587,
    auth:
      env.SMTP_USER.length > 0
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASSWORD,
          }
        : undefined,
    // Hébergeurs Plesk : certificat auto-signé / expiré fréquent — désactivable via env.
    tls: {
      rejectUnauthorized: env.SMTP_TLS_REJECT_UNAUTHORIZED,
    },
  });
}

const globalForMailer = globalThis as typeof globalThis & {
  __afrikvitaeSmtpTransport?: ReturnType<typeof createSmtpTransport>;
  __afrikvitaeResend?: Resend;
};

function getSmtpTransport() {
  globalForMailer.__afrikvitaeSmtpTransport ??= createSmtpTransport();
  return globalForMailer.__afrikvitaeSmtpTransport;
}

function getResendClient(): Resend {
  globalForMailer.__afrikvitaeResend ??= new Resend(env.RESEND_API_KEY);
  return globalForMailer.__afrikvitaeResend;
}

function isResendConfigured(): boolean {
  return env.RESEND_API_KEY.length > 0;
}

export async function sendMail(input: SendMailInput): Promise<void> {
  const html = await render(input.react);
  const text = await render(input.react, { plainText: true });

  if (process.env.NODE_ENV === "test") {
    captureMail({ to: input.to, subject: input.subject, html, text });
  }

  try {
    if (isResendConfigured()) {
      const { error } = await getResendClient().emails.send({
        from: env.MAIL_FROM,
        to: input.to,
        subject: input.subject,
        html,
        text,
      });
      if (error) {
        throw new Error(error.message);
      }
      return;
    }

    await getSmtpTransport().sendMail({
      from: env.MAIL_FROM,
      to: input.to,
      subject: input.subject,
      html,
      text,
    });
  } catch (error) {
    // En test, le transport réel peut être absent : la capture mémoire suffit.
    if (process.env.NODE_ENV === "test") {
      logger.warn({ err: error, to: input.to }, "Mail send failed in test (captured in memory)");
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
