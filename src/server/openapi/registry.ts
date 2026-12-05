import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const openApiRegistry = new OpenAPIRegistry();

export const bearerAuth = openApiRegistry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
  description: "Jeton de session Better Auth (mobile Expo).",
});

export const cookieAuth = openApiRegistry.registerComponent("securitySchemes", "cookieAuth", {
  type: "apiKey",
  in: "cookie",
  name: "better-auth.session_token",
  description: "Cookie de session Better Auth (web).",
});

export const errorBodySchema = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.record(z.string(), z.unknown()).optional(),
    }),
  })
  .openapi("ErrorBody");

export const commonErrorResponses = {
  401: {
    description: "Non authentifié",
    content: { "application/json": { schema: errorBodySchema } },
  },
  403: {
    description: "Interdit / e-mail non vérifié / compte suspendu",
    content: { "application/json": { schema: errorBodySchema } },
  },
  404: {
    description: "Introuvable",
    content: { "application/json": { schema: errorBodySchema } },
  },
  409: {
    description: "Conflit",
    content: { "application/json": { schema: errorBodySchema } },
  },
  422: {
    description: "Erreur de validation",
    content: { "application/json": { schema: errorBodySchema } },
  },
  429: {
    description: "Trop de requêtes",
    content: { "application/json": { schema: errorBodySchema } },
  },
  500: {
    description: "Erreur serveur",
    content: { "application/json": { schema: errorBodySchema } },
  },
} as const;

export type RegisteredRouteMeta = {
  method: string;
  path: string;
  operationId: string;
  tag: string;
};

const registeredRoutes: RegisteredRouteMeta[] = [];

export function trackRegisteredRoute(meta: RegisteredRouteMeta): void {
  registeredRoutes.push(meta);
}

export function listRegisteredRoutes(): RegisteredRouteMeta[] {
  return [...registeredRoutes];
}

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV31(openApiRegistry.definitions);
  return generator.generateDocument({
    openapi: "3.1.0",
    info: {
      title: "AFRIKVITAE API",
      version: "1.0.0",
      description:
        "API REST v1 consommée par le site Next.js et l'application mobile Expo. Auth : cookie (web) ou Bearer (mobile).",
    },
    servers: [{ url: "/api/v1", description: "API v1" }],
    tags: [
      { name: "common", description: "Endpoints transverses" },
      { name: "candidate", description: "Espace candidat" },
      { name: "account", description: "Gestion du compte" },
      { name: "recruiter", description: "Espace recruteur" },
      { name: "offers", description: "Offres" },
      { name: "messaging", description: "Messagerie" },
      { name: "billing", description: "Paiement et abonnements" },
      { name: "admin", description: "Back-office" },
    ],
  });
}
