import Link from "next/link";
import { redirect } from "next/navigation";

import { deepLinkBilling } from "@/lib/deep-link";
import { formatXAF } from "@/lib/format";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ tx?: string }>;
}) {
  const { tx } = await searchParams;
  if (!tx) {
    return (
      <main className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-semibold">Retour de paiement</h1>
        <p className="mt-2 text-neutral-600">Référence de transaction manquante.</p>
      </main>
    );
  }

  const payment = await prisma.payment.findUnique({
    where: { transactionId: tx },
    include: { plan: { select: { nameFr: true } } },
  });

  const payload = payment?.providerPayload as { client?: string } | null;
  if (payload?.client === "mobile") {
    redirect(deepLinkBilling(tx));
  }

  const status = payment?.status ?? "PENDING";
  const title =
    status === "SUCCEEDED"
      ? "Paiement confirmé"
      : status === "FAILED" || status === "EXPIRED"
        ? "Paiement non abouti"
        : "Paiement en cours";

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {payment ? (
        <>
          <p className="text-neutral-700">{payment.plan.nameFr}</p>
          <p className="font-mono tabular-nums">{formatXAF(payment.amount)}</p>
          <p className="text-sm text-neutral-500">Réf. {payment.transactionId}</p>
          {payment.failureReason ? (
            <p className="text-sm text-red-700">{payment.failureReason}</p>
          ) : null}
        </>
      ) : (
        <p className="text-neutral-600">Transaction introuvable.</p>
      )}
      <p className="text-sm text-neutral-500">
        L&apos;abonnement ne garantit ni entretien ni recrutement.
      </p>
      <Link href="/" className="text-sm font-medium underline">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
