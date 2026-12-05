import type { NextRequest } from "next/server";

import type { UserRole, UserStatus } from "@/generated/prisma/client";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/server/db";
import { AppError } from "@/server/http/errors";

export type ViewerUser = {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole | null;
  status: UserStatus;
  locale: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ViewerSession = {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type Viewer = {
  user: ViewerUser;
  session: ViewerSession;
  role: UserRole | null;
  organizationId?: string;
  candidateProfileId?: string;
};

type RequireViewerOptions = {
  roles?: UserRole[];
  allowUnverified?: boolean;
};

function headersFrom(request?: Request | NextRequest | Headers): Headers {
  if (!request) {
    return new Headers();
  }
  if (request instanceof Headers) {
    return request;
  }
  return new Headers(request.headers);
}

function mapUser(raw: Record<string, unknown>): ViewerUser {
  return {
    id: String(raw.id),
    email: String(raw.email),
    name: String(raw.name),
    emailVerified: Boolean(raw.emailVerified),
    image: (raw.image as string | null | undefined) ?? null,
    role: (raw.role as UserRole | null | undefined) ?? null,
    status: (raw.status as UserStatus | undefined) ?? "ACTIVE",
    locale: typeof raw.locale === "string" ? raw.locale : "fr",
    createdAt: new Date(raw.createdAt as string | Date),
    updatedAt: new Date(raw.updatedAt as string | Date),
  };
}

/**
 * Résout le viewer depuis cookie de session ou `Authorization: Bearer`.
 * Passe `request` depuis les Route Handlers ; sans argument, headers vides (tests).
 */
export async function getViewer(request?: Request | NextRequest | Headers): Promise<Viewer | null> {
  const headers = headersFrom(request);
  const sessionData = await auth.api.getSession({ headers });
  if (!sessionData?.user || !sessionData.session) {
    return null;
  }

  const user = mapUser(sessionData.user as unknown as Record<string, unknown>);
  const session: ViewerSession = {
    id: sessionData.session.id,
    token: sessionData.session.token,
    userId: sessionData.session.userId,
    expiresAt: new Date(sessionData.session.expiresAt),
    ipAddress: sessionData.session.ipAddress,
    userAgent: sessionData.session.userAgent,
  };

  const [candidate, membership] = await Promise.all([
    prisma.candidateProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    }),
    prisma.organizationMember.findFirst({
      where: { userId: user.id },
      select: { organizationId: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return {
    user,
    session,
    role: user.role,
    candidateProfileId: candidate?.id,
    organizationId: membership?.organizationId,
  };
}

export async function requireViewer(
  options: RequireViewerOptions & { request?: Request | NextRequest | Headers } = {},
): Promise<Viewer> {
  const viewer = await getViewer(options.request);
  if (!viewer) {
    throw new AppError("UNAUTHENTICATED");
  }

  if (viewer.user.status === "SUSPENDED" || viewer.user.status === "DELETED") {
    throw new AppError("ACCOUNT_SUSPENDED");
  }

  if (!options.allowUnverified && !viewer.user.emailVerified) {
    throw new AppError("EMAIL_NOT_VERIFIED");
  }

  if (options.roles && options.roles.length > 0) {
    if (!viewer.role || !options.roles.includes(viewer.role)) {
      throw new AppError("FORBIDDEN");
    }
  }

  return viewer;
}
