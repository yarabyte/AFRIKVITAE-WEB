/**
 * Deep links mobile AFRIKVITAE (schéma `afrikvitae://`).
 */

export function deepLinkMessages(conversationId: string): string {
  return `afrikvitae://messages/${conversationId}`;
}

export function deepLinkOffers(offerId: string): string {
  return `afrikvitae://offers/${offerId}`;
}

export function deepLinkContactRequests(requestId?: string): string {
  return requestId ? `afrikvitae://contact-requests/${requestId}` : "afrikvitae://contact-requests";
}

export function deepLinkApplications(applicationId: string): string {
  return `afrikvitae://applications/${applicationId}`;
}

export function deepLinkTalents(candidateId: string): string {
  return `afrikvitae://talents/${candidateId}`;
}

export function deepLinkReports(reportId: string): string {
  return `afrikvitae://admin/reports/${reportId}`;
}

export function deepLinkNotifications(): string {
  return "afrikvitae://notifications";
}

export function deepLinkBilling(transactionId?: string): string {
  return transactionId
    ? `afrikvitae://billing/return?tx=${encodeURIComponent(transactionId)}`
    : "afrikvitae://billing";
}

/** Valide un deepLink afrikvitae://… (chemin + query optionnelle). */
export function isValidDeepLink(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^afrikvitae:\/\/[a-z0-9_\-./]+(?:\?[a-z0-9_\-=%&]+)?$/i.test(value)
  );
}
