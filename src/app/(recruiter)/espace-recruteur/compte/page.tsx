import { Suspense } from "react";

import { RecruiterAccountPanel } from "@/components/recruiter/account-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { getEntitlements } from "@/server/policies/entitlements";
import { listPayments } from "@/server/services/billing-payments.service";
import { getCurrentSubscription } from "@/server/services/billing-subscription.service";
import { getOrganization } from "@/server/services/organization.service";
import { listViewedTalents } from "@/server/services/talent-profile.service";
import { listTeam } from "@/server/services/team.service";

export const instant = false;

async function AccountBody() {
  const viewer = await requireSpaceViewer(["RECRUITER"]);

  const [organization, subscription, payments, team, viewed, entitlements] = await Promise.all([
    getOrganization(viewer),
    getCurrentSubscription(viewer),
    listPayments(viewer, { limit: 20 }),
    listTeam(viewer),
    listViewedTalents(viewer, { limit: 5 }),
    getEntitlements(viewer),
  ]);

  const teamQuota = entitlements.quotas.TEAM_MEMBERS_MAX;
  const canManageTeam = Boolean(teamQuota && teamQuota.limit > 1);

  return (
    <RecruiterAccountPanel
      organization={organization}
      subscription={subscription}
      payments={payments}
      team={team.items}
      viewed={viewed.items}
      canManageTeam={canManageTeam}
    />
  );
}

function AccountFallback() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Skeleton className="h-8 w-72 rounded-lg" />
      <Skeleton className="h-20 w-full rounded-lg" />
      <Skeleton className="h-36 w-full rounded-lg" />
      <Skeleton className="h-28 w-full rounded-lg" />
      <Skeleton className="h-28 w-full rounded-lg" />
    </div>
  );
}

export default function RecruiterAccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountBody />
    </Suspense>
  );
}
