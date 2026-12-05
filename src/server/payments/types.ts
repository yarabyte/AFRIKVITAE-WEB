export type PaymentInitChannel = "MOBILE_MONEY" | "CARD";

export type InitPaymentInput = {
  transactionId: string;
  amount: number;
  currency: "XAF";
  description: string;
  notifyUrl: string;
  returnUrl: string;
  channel: PaymentInitChannel;
  customer: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  metadata?: string;
};

export type InitPaymentResult = {
  paymentUrl: string;
  providerRef: string | null;
};

export type VerifiedStatus =
  | { status: "ACCEPTED"; amount?: number; currency?: string; paymentMethod?: string; raw: unknown }
  | { status: "REFUSED"; reason: string; raw: unknown }
  | { status: "PENDING"; raw: unknown };

export type NotificationVerifyResult = {
  transactionId: string;
  rawBody: Record<string, unknown>;
};
