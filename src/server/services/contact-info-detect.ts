/**
 * Détection non bloquante d'e-mail / téléphone dans un message.
 */

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE =
  /(?:\+|00)?(?:\d[\s.-]?){8,15}\d|(?:\+237|237)?[\s.-]?6[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}/;

export function detectsContactInfo(text: string): boolean {
  return EMAIL_RE.test(text) || PHONE_RE.test(text);
}
