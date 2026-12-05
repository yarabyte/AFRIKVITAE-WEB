import { env } from "@/env";
import { CinetPayProvider } from "@/server/payments/cinetpay.provider";
import { MockPaymentProvider } from "@/server/payments/mock.provider";
import type {
  InitPaymentInput,
  InitPaymentResult,
  NotificationVerifyResult,
  VerifiedStatus,
} from "@/server/payments/types";

export type {
  InitPaymentInput,
  InitPaymentResult,
  NotificationVerifyResult,
  VerifiedStatus,
} from "@/server/payments/types";

export interface PaymentProvider {
  initPayment(input: InitPaymentInput): Promise<InitPaymentResult>;
  verifyPayment(transactionId: string): Promise<VerifiedStatus>;
  verifyNotification(request: Request): Promise<NotificationVerifyResult | null>;
}

let cached: PaymentProvider | null = null;

export function getPaymentProvider(): PaymentProvider {
  if (cached) return cached;
  cached = env.CINETPAY_MODE === "live" ? new CinetPayProvider() : new MockPaymentProvider();
  return cached;
}

/** Tests : réinitialiser le singleton après changement de mode. */
export function resetPaymentProviderForTests(): void {
  cached = null;
}
