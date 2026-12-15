import { z } from "zod";

import { isPasswordValid, PASSWORD_POLICY_MESSAGE } from "@/lib/password";

export const passwordSchema = z
  .string()
  .min(1, "Le mot de passe est requis.")
  .refine(isPasswordValid, { message: PASSWORD_POLICY_MESSAGE });

export const emailSchema = z
  .string()
  .trim()
  .min(1, "L'adresse e-mail est requise.")
  .email("Adresse e-mail invalide.");

export const signInFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Le mot de passe est requis."),
});

export const candidateSignUpStep1Schema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().trim().min(1, "Le prénom est requis.").max(80),
  lastName: z.string().trim().min(1, "Le nom est requis.").max(80),
  primaryDomainId: z.string().min(1, "Choisissez votre domaine d'expertise principal."),
  acceptTerms: z.boolean().refine((value) => value === true, {
    message:
      "Vous devez accepter les conditions générales et la politique de protection des données.",
  }),
});

export const recruiterSignUpStep1Schema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().trim().min(1, "Le prénom est requis.").max(80),
  lastName: z.string().trim().min(1, "Le nom est requis.").max(80),
  organizationName: z.string().trim().min(2, "Le nom de l'entreprise est requis.").max(120),
  sectorDomainId: z.string().min(1, "Choisissez le secteur d'activité."),
  countryId: z.string().min(1, "Choisissez le pays."),
  cityId: z.string().min(1, "Choisissez la ville."),
  website: z
    .string()
    .trim()
    .max(200)
    .refine(
      (value) =>
        value.length === 0 || /^https?:\/\//i.test(value) || /^[\w.-]+\.[\w.-]+/.test(value),
      { message: "Indiquez une URL de site web valide." },
    ),
  acceptTerms: z.boolean().refine((value) => value === true, {
    message:
      "Vous devez accepter les conditions générales et la politique de protection des données.",
  }),
});

export const otpSchema = z.string().regex(/^\d{6}$/, "Saisissez le code à 6 chiffres.");

export const forgotPasswordEmailSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordResetSchema = z
  .object({
    email: emailSchema,
    otp: otpSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirmez le mot de passe."),
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Les mots de passe ne correspondent pas.",
      });
    }
  });

export type SignInFormValues = z.infer<typeof signInFormSchema>;
export type CandidateSignUpStep1Values = z.infer<typeof candidateSignUpStep1Schema>;
export type RecruiterSignUpStep1Values = z.infer<typeof recruiterSignUpStep1Schema>;
export type ForgotPasswordResetValues = z.infer<typeof forgotPasswordResetSchema>;
