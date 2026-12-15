/** Domaines webmail grand public — avertissement recruteur (CDC §7.1), sans blocage. */
const WEBMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.fr",
  "ymail.com",
  "hotmail.com",
  "hotmail.fr",
  "outlook.com",
  "outlook.fr",
  "live.com",
  "live.fr",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "gmx.com",
  "gmx.fr",
  "mail.com",
  "zoho.com",
  "yandex.com",
  "yandex.ru",
]);

export function extractEmailDomain(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 0) return null;
  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase();
  return domain.length > 0 ? domain : null;
}

export function isPublicWebmail(email: string): boolean {
  const domain = extractEmailDomain(email);
  if (!domain) return false;
  return WEBMAIL_DOMAINS.has(domain);
}
