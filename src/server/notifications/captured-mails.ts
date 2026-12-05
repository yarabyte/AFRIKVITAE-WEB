/**
 * Boîte aux lettres en mémoire pour les tests (transport de test du mailer).
 */

export type CapturedMail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  capturedAt: Date;
};

const inbox: CapturedMail[] = [];

export function captureMail(mail: Omit<CapturedMail, "capturedAt">): void {
  inbox.push({ ...mail, capturedAt: new Date() });
}

export function getCapturedMails(filter?: {
  to?: string;
  subjectIncludes?: string;
}): CapturedMail[] {
  return inbox.filter((mail) => {
    if (filter?.to && mail.to !== filter.to) return false;
    if (filter?.subjectIncludes && !mail.subject.includes(filter.subjectIncludes)) return false;
    return true;
  });
}

export function clearCapturedMails(): void {
  inbox.length = 0;
}

/** Extrait le premier code OTP à 6 chiffres trouvé dans le corps. */
export function extractOtpFromMail(mail: CapturedMail): string | null {
  const match = mail.text.match(/\b(\d{6})\b/) ?? mail.html.match(/\b(\d{6})\b/);
  return match?.[1] ?? null;
}
