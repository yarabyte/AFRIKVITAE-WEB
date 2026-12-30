import { z } from "zod";

import {
  offerCompatibilityBodySchema,
  offerCompatibilityResponseSchema,
} from "@/schemas/offer-compatibility";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { analyzeOfferCompatibilityForCandidate } from "@/server/services/offer-compatibility.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/offers/{id}/compatibility",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    body: offerCompatibilityBodySchema,
    response: offerCompatibilityResponseSchema,
    rateLimit: "offerCompatibility",
    openapi: {
      operationId: "analyzeOfferCompatibility",
      tag: "offers",
      summary: "Analyser par IA la compatibilité du candidat avec une offre",
      description:
        "Avis consultatif. Ne bloque pas la candidature et ne remplace pas matchScore. `consent: true` exigé au premier appel. `CONSENT_REQUIRED` : aucun envoi au fournisseur. `UNAVAILABLE` : service d'analyse indisponible. Réponse possible jusqu'à 30 s. 20 appels / heure.",
    },
  },
  async ({ viewer, params, body, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return analyzeOfferCompatibilityForCandidate(viewer, params.id, body, { request, requestId });
  },
);
