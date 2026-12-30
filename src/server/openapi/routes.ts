/**
 * Importe toutes les routes `/api/v1` pour peupler le registre OpenAPI.
 * Utilisé par `pnpm openapi:generate` et `GET /api/v1/openapi.json`.
 */

import "@/app/api/v1/me/route";
import "@/app/api/v1/onboarding/role/route";
import "@/app/api/v1/uploads/presign/route";
import "@/app/api/v1/referentials/route";
import "@/app/api/v1/skills/route";
import "@/app/api/v1/push-tokens/route";
import "@/app/api/v1/push-tokens/[token]/route";
import "@/app/api/v1/notification-preferences/route";
import "@/app/api/v1/notifications/route";
import "@/app/api/v1/notifications/read-all/route";
import "@/app/api/v1/notifications/[id]/read/route";

// W04 — candidat + compte
import "@/app/api/v1/candidate/home/route";
import "@/app/api/v1/candidate/profile/route";
import "@/app/api/v1/candidate/profile/photo/route";
import "@/app/api/v1/candidate/experiences/route";
import "@/app/api/v1/candidate/experiences/[id]/route";
import "@/app/api/v1/candidate/educations/route";
import "@/app/api/v1/candidate/educations/[id]/route";
import "@/app/api/v1/candidate/certifications/route";
import "@/app/api/v1/candidate/certifications/[id]/route";
import "@/app/api/v1/candidate/skills/route";
import "@/app/api/v1/candidate/languages/route";
import "@/app/api/v1/candidate/mobility/route";
import "@/app/api/v1/candidate/cv/route";
import "@/app/api/v1/candidate/cv/analyze/route";
import "@/app/api/v1/candidate/cv/download/route";
import "@/app/api/v1/candidate/visibility/route";
import "@/app/api/v1/candidate/stats/route";
import "@/app/api/v1/account/deactivate/route";
import "@/app/api/v1/account/reactivate/route";
import "@/app/api/v1/account/delete/route";

// W05 — recruteur : recherche, freemium, fiche, favoris
import "@/app/api/v1/recruiter/entitlements/route";
import "@/app/api/v1/recruiter/talents/search/route";
import "@/app/api/v1/recruiter/talents/viewed/route";
import "@/app/api/v1/recruiter/talents/[candidateId]/route";
import "@/app/api/v1/recruiter/talents/[candidateId]/cv/route";
import "@/app/api/v1/recruiter/favorites/route";
import "@/app/api/v1/recruiter/favorites/[candidateId]/route";
import "@/app/api/v1/recruiter/organization/route";
import "@/app/api/v1/recruiter/team/route";
import "@/app/api/v1/recruiter/team/[userId]/route";
import "@/app/api/v1/recruiter/saved-searches/route";
import "@/app/api/v1/recruiter/saved-searches/[id]/route";

// W06 — offres et candidatures
import "@/app/api/v1/recruiter/offers/route";
import "@/app/api/v1/recruiter/offers/[id]/route";
import "@/app/api/v1/recruiter/offers/[id]/publish/route";
import "@/app/api/v1/recruiter/offers/[id]/suspend/route";
import "@/app/api/v1/recruiter/offers/[id]/close/route";
import "@/app/api/v1/recruiter/offers/[id]/applications/route";
import "@/app/api/v1/recruiter/offers/[id]/confidential-shortlist/route";
import "@/app/api/v1/recruiter/applications/[id]/route";
import "@/app/api/v1/candidate/offers/route";
import "@/app/api/v1/candidate/applications/route";
import "@/app/api/v1/candidate/applications/[id]/route";
import "@/app/api/v1/candidate/applications/[id]/withdraw/route";
import "@/app/api/v1/offers/[id]/route";
import "@/app/api/v1/offers/[id]/apply/route";
import "@/app/api/v1/offers/[id]/compatibility/route";
import "@/app/api/v1/public/offers/route";

// W07 — mise en relation, messagerie, signalements
import "@/app/api/v1/recruiter/contact-requests/route";
import "@/app/api/v1/candidate/contact-requests/route";
import "@/app/api/v1/candidate/contact-requests/[id]/accept/route";
import "@/app/api/v1/candidate/contact-requests/[id]/ignore/route";
import "@/app/api/v1/candidate/contact-requests/[id]/block/route";
import "@/app/api/v1/conversations/route";
import "@/app/api/v1/conversations/[id]/messages/route";
import "@/app/api/v1/conversations/[id]/read/route";
import "@/app/api/v1/recruiter/applications/[id]/conversation/route";
import "@/app/api/v1/reports/route";

// W08 — billing
import "@/app/api/v1/billing/checkout/route";
import "@/app/api/v1/billing/payments/route";
import "@/app/api/v1/billing/payments/[id]/route";
import "@/app/api/v1/billing/subscription/route";
import "@/app/api/v1/billing/subscription/cancel/route";
import "@/app/api/v1/billing/invoices/[id]/pdf/route";
import "@/app/api/v1/plans/route";

// W13 — admin dashboard + users / candidates / organizations
import "@/app/api/v1/admin/stats/route";
import "@/app/api/v1/admin/users/route";
import "@/app/api/v1/admin/users/export/route";
import "@/app/api/v1/admin/users/[id]/route";
import "@/app/api/v1/admin/candidates/route";
import "@/app/api/v1/admin/candidates/export/route";
import "@/app/api/v1/admin/candidates/[id]/route";
import "@/app/api/v1/admin/candidates/[id]/cv/route";
import "@/app/api/v1/admin/organizations/route";
import "@/app/api/v1/admin/organizations/export/route";
import "@/app/api/v1/admin/organizations/[id]/route";
import "@/app/api/v1/admin/offers/route";
import "@/app/api/v1/admin/offers/export/route";
import "@/app/api/v1/admin/offers/[id]/route";
