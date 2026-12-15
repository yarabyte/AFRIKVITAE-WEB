"use client";

import { emailOTPClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [
    emailOTPClient(),
    inferAdditionalFields({
      user: {
        role: {
          type: ["CANDIDATE", "RECRUITER", "MODERATOR", "ADMIN", "SUPER_ADMIN"],
        },
        status: {
          type: ["ACTIVE", "SUSPENDED", "DEACTIVATED", "DELETED"],
        },
        locale: {
          type: "string",
        },
      },
    }),
  ],
});

export type AuthClient = typeof authClient;
