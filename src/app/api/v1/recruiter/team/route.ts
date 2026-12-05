import {
  inviteTeamBodySchema,
  teamListResponseSchema,
  teamMemberSchema,
} from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { inviteTeamMember, listTeam } from "@/server/services/team.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/team",
    auth: true,
    roles: ["RECRUITER"],
    response: teamListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listRecruiterTeam",
      tag: "recruiter",
      summary: "Membres de l'organisation",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listTeam(viewer);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/team",
    auth: true,
    roles: ["RECRUITER"],
    body: inviteTeamBodySchema,
    response: teamMemberSchema,
    rateLimit: "default",
    successStatus: 201,
    openapi: {
      operationId: "inviteRecruiterTeamMember",
      tag: "recruiter",
      summary: "Inviter un membre (formule Pro)",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return inviteTeamMember(viewer, body);
  },
);
