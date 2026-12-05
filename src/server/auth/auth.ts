/**
 * Config Better Auth minimale pour la génération de schéma (W01).
 * La config complète (plugins OTP, bearer, expo) arrive en W02.
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { Pool } from "pg";

import { PrismaClient } from "@/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: ["CANDIDATE", "RECRUITER", "MODERATOR", "ADMIN", "SUPER_ADMIN"],
        required: false,
        input: false,
      },
      status: {
        type: ["ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED"],
        required: false,
        defaultValue: "ACTIVE",
        input: false,
      },
      locale: {
        type: "string",
        required: false,
        defaultValue: "fr",
      },
      deletedAt: {
        type: "date",
        required: false,
        input: false,
      },
      lastSeenAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
});
