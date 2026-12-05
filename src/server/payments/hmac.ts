import { createHmac, timingSafeEqual } from "node:crypto";

/** Champs IPN CinetPay dans l'ordre de concaténation HMAC (doc officielle). */
export const CINETPAY_HMAC_FIELDS = [
  "cpm_site_id",
  "cpm_trans_id",
  "cpm_trans_date",
  "cpm_amount",
  "cpm_currency",
  "signature",
  "payment_method",
  "cel_phone_num",
  "cpm_phone_prefixe",
  "cpm_language",
  "cpm_version",
  "cpm_payment_config",
  "cpm_page_action",
  "cpm_custom",
  "cpm_designation",
  "cpm_error_message",
] as const;

export function buildCinetPayHmacPayload(body: Record<string, unknown>): string {
  return CINETPAY_HMAC_FIELDS.map((key) => String(body[key] ?? "")).join("");
}

export function computeCinetPayToken(body: Record<string, unknown>, secretKey: string): string {
  return createHmac("sha256", secretKey).update(buildCinetPayHmacPayload(body)).digest("hex");
}

export function verifyCinetPayToken(
  body: Record<string, unknown>,
  receivedToken: string | null,
  secretKey: string,
): boolean {
  if (!receivedToken) return false;
  const expected = computeCinetPayToken(body, secretKey);
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(receivedToken, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
