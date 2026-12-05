/**
 * Téléphone camerounais Mobile Money : +237 + 9 chiffres commençant par 6.
 */

const CM_MOBILE_RE = /^\+2376\d{8}$/;

/** Normalise espaces / tirets ; renvoie null si invalide. */
export function normalizeCameroonMobile(input: string): string | null {
  const digits = input.replace(/[\s.-]/g, "");
  let normalized = digits;
  if (normalized.startsWith("00237")) normalized = `+${normalized.slice(2)}`;
  else if (normalized.startsWith("237") && !normalized.startsWith("+")) {
    normalized = `+${normalized}`;
  } else if (normalized.startsWith("6") && normalized.length === 9) {
    normalized = `+237${normalized}`;
  } else if (!normalized.startsWith("+") && normalized.startsWith("237")) {
    normalized = `+${normalized}`;
  }
  if (!CM_MOBILE_RE.test(normalized)) return null;
  return normalized;
}

/** Masque pour logs / affichage : +2376****12 */
export function maskPhone(phone: string): string {
  const n = phone.replace(/\s/g, "");
  if (n.length < 6) return "****";
  return `${n.slice(0, 5)}****${n.slice(-2)}`;
}
