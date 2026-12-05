import {
  candidateProfileResponseSchema,
  updateCandidateProfileInputSchema,
} from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import {
  getCandidateProfile,
  updateCandidateProfile,
} from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/profile",
    auth: true,
    roles: ["CANDIDATE"],
    response: candidateProfileResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateProfile",
      tag: "candidate",
      summary: "Profil candidat complet",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCandidateProfile(viewer);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/candidate/profile",
    auth: true,
    roles: ["CANDIDATE"],
    body: updateCandidateProfileInputSchema,
    response: candidateProfileResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateCandidateProfile",
      tag: "candidate",
      summary: "Mise à jour partielle du profil candidat",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateCandidateProfile(viewer, body);
  },
);
