/**
 * Matrice événement → canaux (docs/regles-metier.md §10).
 * `email: "digest"` = e-mail différé (non envoyé immédiatement ici).
 */

export type NotificationChannel = "inApp" | "push" | "email";

export type NotificationEventType =
  | "SIGNUP_CONFIRMED"
  | "PROFILE_INCOMPLETE"
  | "PROFILE_STATUS_CHANGED"
  | "PROFILE_VIEWED"
  | "NEW_CONTACT_REQUEST"
  | "CONTACT_REQUEST_RESPONSE"
  | "NEW_MESSAGE"
  | "NEW_APPLICATION"
  | "APPLICATION_STATUS_CHANGED"
  | "COMPATIBLE_OFFER"
  | "SUBSCRIPTION_EXPIRING"
  | "SUBSCRIPTION_EXPIRED"
  | "SUBSCRIPTION_RENEWED"
  | "PAYMENT_FAILED"
  | "SECURITY_ALERT";

export type NotificationCategory =
  | "account"
  | "profile"
  | "contact"
  | "messaging"
  | "applications"
  | "offers"
  | "billing"
  | "security";

type ChannelConfig = {
  inApp: boolean;
  push: boolean;
  email: boolean | "digest";
  category: NotificationCategory;
  /** Sécurité / facturation : préférences utilisateur non applicables. */
  locked?: boolean;
};

export const NOTIFICATION_MATRIX: Record<NotificationEventType, ChannelConfig> = {
  SIGNUP_CONFIRMED: { inApp: true, push: false, email: true, category: "account" },
  PROFILE_INCOMPLETE: { inApp: true, push: true, email: true, category: "profile" },
  PROFILE_STATUS_CHANGED: { inApp: true, push: true, email: true, category: "profile" },
  /** Agrégé : une notification in-app par jour max (pas une par vue). */
  PROFILE_VIEWED: { inApp: true, push: false, email: "digest", category: "profile" },
  NEW_CONTACT_REQUEST: { inApp: true, push: true, email: true, category: "contact" },
  CONTACT_REQUEST_RESPONSE: { inApp: true, push: true, email: false, category: "contact" },
  NEW_MESSAGE: { inApp: true, push: true, email: "digest", category: "messaging" },
  NEW_APPLICATION: { inApp: true, push: true, email: "digest", category: "applications" },
  APPLICATION_STATUS_CHANGED: {
    inApp: true,
    push: true,
    email: true,
    category: "applications",
  },
  COMPATIBLE_OFFER: { inApp: true, push: true, email: "digest", category: "offers" },
  SUBSCRIPTION_EXPIRING: {
    inApp: true,
    push: true,
    email: true,
    category: "billing",
    locked: true,
  },
  SUBSCRIPTION_EXPIRED: {
    inApp: true,
    push: true,
    email: true,
    category: "billing",
    locked: true,
  },
  SUBSCRIPTION_RENEWED: {
    inApp: true,
    push: true,
    email: true,
    category: "billing",
    locked: true,
  },
  PAYMENT_FAILED: { inApp: true, push: true, email: true, category: "billing", locked: true },
  SECURITY_ALERT: { inApp: true, push: false, email: true, category: "security", locked: true },
};

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  "account",
  "profile",
  "contact",
  "messaging",
  "applications",
  "offers",
  "billing",
  "security",
];

export function isLockedCategory(category: NotificationCategory): boolean {
  return category === "security" || category === "billing";
}
