import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("@/server/auth/viewer", () => ({
  getViewer: vi.fn(async (request?: Request) => {
    const role = request?.headers.get("x-test-role");
    const status = request?.headers.get("x-test-status") ?? "ACTIVE";
    const verified = request?.headers.get("x-test-verified") !== "0";
    if (request?.headers.get("x-test-auth") === "0") return null;
    if (request?.headers.get("authorization") || request?.headers.get("x-test-auth") === "1") {
      return {
        user: {
          id: "user_1",
          email: "test@example.com",
          name: "Test",
          emailVerified: verified,
          image: null,
          role: role ?? "CANDIDATE",
          status,
          locale: "fr",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        session: {
          id: "sess_1",
          token: "tok",
          userId: "user_1",
          expiresAt: new Date(Date.now() + 60_000),
        },
        role: role ?? "CANDIDATE",
      };
    }
    return null;
  }),
}));

import { getViewer } from "@/server/auth/viewer";
import { defineRoute } from "@/server/http/handler";

describe("defineRoute", () => {
  it("renvoie 422 avec fieldErrors", async () => {
    const POST = defineRoute(
      {
        method: "post",
        path: "/test/validation",
        auth: false,
        body: z.object({ email: z.string().email() }),
        response: z.object({ ok: z.boolean() }),
        openapi: { operationId: "testValidation", tag: "common", summary: "test" },
      },
      async () => ({ ok: true }),
    );

    const res = await POST(
      new Request("http://localhost/api/v1/test/validation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "pas-un-email" }),
      }),
    );
    expect(res.status).toBe(422);
    const body = (await res.json()) as {
      error: { code: string; details?: { fieldErrors?: Record<string, string[]> } };
    };
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details?.fieldErrors?.email).toBeTruthy();
  });

  it("renvoie 401 sans session", async () => {
    const GET = defineRoute(
      {
        method: "get",
        path: "/test/auth",
        auth: true,
        response: z.object({ ok: z.boolean() }),
        openapi: { operationId: "testAuth", tag: "common", summary: "test" },
      },
      async () => ({ ok: true }),
    );

    const res = await GET(
      new Request("http://localhost/api/v1/test/auth", {
        headers: { "x-test-auth": "0" },
      }),
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });

  it("renvoie 403 pour un rôle insuffisant", async () => {
    const GET = defineRoute(
      {
        method: "get",
        path: "/test/roles",
        auth: true,
        roles: ["ADMIN"],
        response: z.object({ ok: z.boolean() }),
        openapi: { operationId: "testRoles", tag: "common", summary: "test" },
      },
      async () => ({ ok: true }),
    );

    const res = await GET(
      new Request("http://localhost/api/v1/test/roles", {
        headers: {
          "x-test-auth": "1",
          "x-test-role": "CANDIDATE",
        },
      }),
    );
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("FORBIDDEN");
  });

  it("masque les erreurs inattendues en 500 générique", async () => {
    const GET = defineRoute(
      {
        method: "get",
        path: "/test/boom",
        auth: false,
        response: z.object({ ok: z.boolean() }),
        openapi: { operationId: "testBoom", tag: "common", summary: "test" },
      },
      async () => {
        throw new Error("secret stack");
      },
    );

    const res = await GET(new Request("http://localhost/api/v1/test/boom"));
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(body.error.message).toBe("Une erreur est survenue, réessayez dans un instant.");
    expect(body.error.message).not.toContain("secret");
  });

  it("appelle getViewer pour les routes authentifiées", async () => {
    const GET = defineRoute(
      {
        method: "get",
        path: "/test/viewer",
        auth: true,
        response: z.object({ id: z.string() }),
        openapi: { operationId: "testViewer", tag: "common", summary: "test" },
      },
      async ({ viewer }) => {
        if (!viewer) throw new Error("viewer manquant");
        return { id: viewer.user.id };
      },
    );

    const res = await GET(
      new Request("http://localhost/api/v1/test/viewer", {
        headers: { "x-test-auth": "1" },
      }),
    );
    expect(res.status).toBe(200);
    expect(vi.mocked(getViewer)).toHaveBeenCalled();
  });
});
