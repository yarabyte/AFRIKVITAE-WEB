import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { bearer, emailOTP } from "better-auth/plugins";

import { env } from "@/env";
import { isPasswordValid, PASSWORD_POLICY_MESSAGE } from "@/server/auth/password";
import { prisma } from "@/server/db";
import { logger } from "@/server/logger";
import { notify } from "@/server/notifications/dispatch";
import {
  sendNewLoginAlertEmail,
  sendResetPasswordOtpEmail,
  sendVerificationOtpEmail,
  sendWelcomeCandidateEmail,
  sendWelcomeRecruiterEmail,
} from "@/server/notifications/mailer";

const PUBLIC_SIGNUP_ROLES = new Set(["CANDIDATE", "RECRUITER"]);
const FORBIDDEN_SIGNUP_ROLES = new Set(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);

function splitDisplayName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return { firstName: "Utilisateur", lastName: "" };
  if (parts.length === 1) return { firstName: first, lastName: "" };
  return { firstName: first, lastName: parts.slice(1).join(" ") };
}

function buildTrustedOrigins(): string[] {
  const origins = [env.APP_URL, `${env.MOBILE_APP_SCHEME}://`];
  if (env.NODE_ENV !== "production") {
    origins.push("exp://");
  }
  return origins;
}

export const auth = betterAuth({
  appName: "AFRIKVITAE",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  trustedOrigins: buildTrustedOrigins(),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  // Connexion Apple / Google : pas en V1 (CDC « option future »).
  // Les apps lisent `features.socialLogin = false` via GET /api/v1/me.
  // socialProviders: {
  //   google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
  //   apple: {
  //     clientId: env.APPLE_CLIENT_ID,
  //     clientSecret: env.APPLE_CLIENT_SECRET,
  //     appBundleIdentifier: "com.afrikvitae.app",
  //   },
  // },
  emailVerification: {
    autoSignInAfterVerification: true,
    async afterEmailVerification(user) {
      try {
        const role = (user as { role?: string | null }).role;
        const { firstName } = splitDisplayName(user.name);

        // In-app via dispatch ; e-mail via gabarits de bienvenue (skip e-mail générique).
        await notify(
          user.id,
          "SIGNUP_CONFIRMED",
          {
            title: "Inscription confirmée",
            body: "Votre adresse e-mail est vérifiée. Bienvenue sur AFRIKVITAE.",
            data: { event: "signup_confirmed" },
          },
          { skipEmail: true },
        );

        if (role === "RECRUITER") {
          await sendWelcomeRecruiterEmail(user.email, user.name);
        } else {
          await sendWelcomeCandidateEmail(user.email, firstName || user.name);
        }
        await prisma.notification.updateMany({
          where: { userId: user.id, type: "SIGNUP_CONFIRMED", emailSentAt: null },
          data: { emailSentAt: new Date() },
        });
      } catch (error) {
        logger.error({ err: error, userId: user.id }, "afterEmailVerification side-effects failed");
      }
    },
  },
  user: {
    additionalFields: {
      role: {
        type: ["CANDIDATE", "RECRUITER", "MODERATOR", "ADMIN", "SUPER_ADMIN"],
        required: false,
        input: false,
        returned: true,
      },
      status: {
        type: ["ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED"],
        required: false,
        defaultValue: "ACTIVE",
        input: false,
        returned: true,
      },
      locale: {
        type: "string",
        required: false,
        defaultValue: "fr",
        returned: true,
      },
      deletedAt: {
        type: "date",
        required: false,
        input: false,
        returned: false,
      },
      lastSeenAt: {
        type: "date",
        required: false,
        input: false,
        returned: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const body = ctx?.body as { intendedRole?: unknown } | undefined;
          const intendedRole =
            typeof body?.intendedRole === "string" ? body.intendedRole.toUpperCase() : undefined;

          if (!intendedRole || !PUBLIC_SIGNUP_ROLES.has(intendedRole)) {
            throw new APIError("BAD_REQUEST", {
              code: "VALIDATION_ERROR",
              message: "Veuillez choisir un rôle candidat ou recruteur.",
            });
          }

          return {
            data: {
              ...user,
              role: intendedRole,
              status: "ACTIVE",
              locale: user.locale ?? "fr",
            },
          };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const body = ctx.body as {
          password?: string;
          intendedRole?: string;
        };

        if (typeof body.password === "string" && !isPasswordValid(body.password)) {
          throw new APIError("BAD_REQUEST", {
            code: "VALIDATION_ERROR",
            message: PASSWORD_POLICY_MESSAGE,
          });
        }

        const intendedRole =
          typeof body.intendedRole === "string" ? body.intendedRole.toUpperCase() : undefined;

        if (intendedRole && FORBIDDEN_SIGNUP_ROLES.has(intendedRole)) {
          throw new APIError("BAD_REQUEST", {
            code: "VALIDATION_ERROR",
            message: "Ce rôle n'est pas autorisé à l'inscription publique.",
          });
        }

        if (!intendedRole || !PUBLIC_SIGNUP_ROLES.has(intendedRole)) {
          throw new APIError("BAD_REQUEST", {
            code: "VALIDATION_ERROR",
            message: "Veuillez choisir un rôle candidat ou recruteur.",
          });
        }
      }

      if (ctx.path === "/email-otp/reset-password") {
        const password = (ctx.body as { password?: string })?.password;
        if (typeof password === "string" && !isPasswordValid(password)) {
          throw new APIError("BAD_REQUEST", {
            code: "VALIDATION_ERROR",
            message: PASSWORD_POLICY_MESSAGE,
          });
        }
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email") return;
      const session = ctx.context.newSession;
      if (!session?.user) return;

      void sendNewLoginAlertEmail({
        email: session.user.email,
        name: session.user.name,
        ipAddress: session.session.ipAddress,
        userAgent: session.session.userAgent,
      }).catch((error: unknown) => {
        logger.warn({ err: error }, "Failed to send new login alert");
      });
    }),
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      // 5 essais / 15 min (clé Better Auth = IP ; le corps contient l'e-mail)
      "/sign-in/email": {
        window: 15 * 60,
        max: 5,
      },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60,
      allowedAttempts: 5,
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      // Fenêtre partagée par Better Auth sur tous les endpoints OTP (send + verify).
      // Le compte à rebours « Renvoyer (45 s) » reste appliqué côté UI web (W10).
      rateLimit: {
        window: 60,
        max: 5,
      },
      async sendVerificationOTP({ email, otp, type }) {
        // Await en test pour capturer l'OTP ; en prod le coût Resend/SMTP reste acceptable
        // (Better Auth recommande de ne pas bloquer — acceptable pour V1 / Mailpit).
        try {
          if (type === "forget-password") {
            await sendResetPasswordOtpEmail(email, otp);
            return;
          }
          await sendVerificationOtpEmail(email, otp);
        } catch (error) {
          logger.error({ err: error }, "OTP email send failed");
          throw new APIError("INTERNAL_SERVER_ERROR", {
            code: "EMAIL_SEND_FAILED",
            message:
              "Impossible d'envoyer l'e-mail de vérification. Réessayez dans quelques instants.",
          });
        }
      },
    }),
    bearer(),
    expo(),
  ],
});

export type Auth = typeof auth;
