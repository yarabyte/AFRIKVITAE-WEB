import { notFound } from "next/navigation";

import { simulateMockPayment } from "@/app/dev/mock-checkout/[transactionId]/actions";
import { env } from "@/env";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function MockCheckoutPage({
  params,
}: {
  params: Promise<{ transactionId: string }>;
}) {
  if (env.CINETPAY_MODE === "live" || env.NODE_ENV === "production") {
    notFound();
  }

  const { transactionId } = await params;
  const payment = await prisma.payment.findUnique({
    where: { transactionId },
    include: { plan: { select: { nameFr: true } } },
  });
  if (!payment) notFound();

  async function onSuccess() {
    "use server";
    await simulateMockPayment(transactionId, "ACCEPTED");
  }

  async function onFailure() {
    "use server";
    await simulateMockPayment(transactionId, "REFUSED");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div>
        <p className="text-sm text-neutral-500">Paiement fictif (mode mock)</p>
        <h1 className="text-2xl font-semibold tracking-tight">{payment.plan.nameFr}</h1>
        <p className="mt-1 font-mono tabular-nums">
          {payment.amount.toLocaleString("fr-FR")} {payment.currency}
        </p>
        <p className="mt-2 text-xs break-all text-neutral-500">{transactionId}</p>
      </div>
      <form action={onSuccess}>
        <button
          type="submit"
          className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white"
        >
          Simuler succès
        </button>
      </form>
      <form action={onFailure}>
        <button
          type="submit"
          className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm font-medium"
        >
          Simuler échec
        </button>
      </form>
    </main>
  );
}
