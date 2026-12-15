import { z } from "zod";

export const createContactRequestBodySchema = z
  .object({
    candidateId: z.string().min(1),
    message: z.string().trim().min(20).max(1000),
    offerId: z.string().min(1).optional(),
  })
  .strict();

export const contactRequestResponseSchema = z.object({
  id: z.string(),
  candidateId: z.string(),
  organizationId: z.string(),
  offerId: z.string().nullable(),
  status: z.enum(["PENDING", "ACCEPTED", "IGNORED", "BLOCKED", "EXPIRED"]),
  expiresAt: z.string(),
  createdAt: z.string(),
});

export const candidateContactRequestItemSchema = z.object({
  id: z.string(),
  status: z.enum(["PENDING", "ACCEPTED", "IGNORED", "BLOCKED", "EXPIRED"]),
  message: z.string(),
  messageExcerpt: z.string(),
  isConfidential: z.boolean(),
  confidentialBadgeFr: z.string().nullable(),
  organizationId: z.string(),
  organizationName: z.string(),
  organizationCityNameFr: z.string().nullable(),
  offerTitle: z.string().nullable(),
  createdAt: z.string(),
  relativeTimeFr: z.string(),
});

export const candidateContactRequestsQuerySchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "IGNORED", "BLOCKED", "EXPIRED"]).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const candidateContactRequestsListSchema = z.object({
  items: z.array(candidateContactRequestItemSchema),
  nextCursor: z.string().nullable(),
  pendingCount: z.number().int(),
});

export const contactActionResponseSchema = z.object({
  id: z.string(),
  status: z.enum(["ACCEPTED", "IGNORED", "BLOCKED"]),
  conversationId: z.string().nullable(),
});

export const conversationListItemSchema = z.object({
  id: z.string(),
  peerName: z.string(),
  peerInitials: z.string(),
  peerLogoUrl: z.string().nullable(),
  lastMessageBody: z.string().nullable(),
  lastMessageAt: z.string().nullable(),
  relativeTimeFr: z.string().nullable(),
  unreadCount: z.number().int(),
});

export const conversationsQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const conversationsListSchema = z.object({
  items: z.array(conversationListItemSchema),
  nextCursor: z.string().nullable(),
});

export const messageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  senderId: z.string(),
  body: z.string(),
  createdAt: z.string(),
  isMine: z.boolean(),
});

export const messagesListSchema = z.object({
  items: z.array(messageSchema),
  nextCursor: z.string().nullable(),
});

export const messagesQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(30),
});

export const sendMessageBodySchema = z
  .object({
    body: z.string().trim().min(1).max(4000),
  })
  .strict();

export const sendMessageResponseSchema = z.object({
  message: messageSchema,
  warnings: z.array(z.enum(["CONTACT_INFO_DETECTED"])).optional(),
});

export const markReadResponseSchema = z.object({
  conversationId: z.string(),
  read: z.literal(true),
});

export const openApplicationConversationResponseSchema = z.object({
  conversationId: z.string(),
  created: z.boolean(),
});

export const reportTargetTypeSchema = z.enum(["CANDIDATE", "ORGANIZATION", "OFFER", "MESSAGE"]);

export const reportReasonSchema = z.enum([
  "SPAM",
  "HARASSMENT",
  "FAKE_PROFILE",
  "INAPPROPRIATE_CONTENT",
  "SCAM",
  "OTHER",
]);

export const createReportBodySchema = z
  .object({
    targetType: reportTargetTypeSchema,
    targetId: z.string().min(1),
    reason: reportReasonSchema,
    details: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const createReportResponseSchema = z.object({
  id: z.string(),
  status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED"]),
  autoHidden: z.boolean(),
});
