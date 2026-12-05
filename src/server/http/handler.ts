import { NextResponse } from "next/server";
import type { z } from "zod";

import type { UserRole } from "@/generated/prisma/client";
import { getViewer, type Viewer } from "@/server/auth/viewer";
import {
  AccountSuspendedError,
  AppError,
  EmailNotVerifiedError,
  ForbiddenError,
  isAppError,
  toAppError,
  UnauthenticatedError,
  zodErrorToAppError,
} from "@/server/http/errors";
import { consumeRateLimit, rateLimitKey, type RateLimitProfile } from "@/server/http/rate-limit";
import { createRequestId, createRequestLogger } from "@/server/logger";
import {
  commonErrorResponses,
  openApiRegistry,
  trackRegisteredRoute,
} from "@/server/openapi/registry";

type HttpMethod = "get" | "post" | "put" | "patch" | "delete";
type AuthMode = false | true | "optional";

type OpenApiMeta = {
  operationId: string;
  tag: string;
  summary: string;
  description?: string;
};

type DefineRouteConfig<
  TQuery extends z.ZodType | undefined,
  TParams extends z.ZodType | undefined,
  TBody extends z.ZodType | undefined,
  TResponse extends z.ZodType,
> = {
  method: HttpMethod;
  /** Chemin OpenAPI relatif à `/api/v1`, ex. `/me` ou `/notifications/{id}/read`. */
  path: string;
  auth?: AuthMode;
  roles?: UserRole[];
  allowUnverified?: boolean;
  query?: TQuery;
  params?: TParams;
  body?: TBody;
  response: TResponse;
  rateLimit?: RateLimitProfile;
  openapi: OpenApiMeta;
  /** Statut HTTP de succès (défaut 200). */
  successStatus?: number;
  /** En-têtes de réponse additionnels (ex. Cache-Control). */
  responseHeaders?:
    | Record<string, string>
    | ((result: z.infer<TResponse>, request: Request) => Record<string, string> | null);
};

type RouteContext<
  TQuery extends z.ZodType | undefined,
  TParams extends z.ZodType | undefined,
  TBody extends z.ZodType | undefined,
> = {
  request: Request;
  requestId: string;
  viewer: Viewer | null;
  query: TQuery extends z.ZodType ? z.infer<TQuery> : undefined;
  params: TParams extends z.ZodType ? z.infer<TParams> : undefined;
  body: TBody extends z.ZodType ? z.infer<TBody> : undefined;
};

function openApiPathToNextPattern(path: string): RegExp {
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{([^}]+)\\\}/g, "[^/]+");
  return new RegExp(`^/api/v1${escaped}$`);
}

function extractParams(openApiPath: string, pathname: string): Record<string, string> {
  const paramNames: string[] = [];
  const pattern = openApiPath.replace(/\{([^}]+)\}/g, (_, name: string) => {
    paramNames.push(name);
    return "([^/]+)";
  });
  const match = pathname.match(new RegExp(`^/api/v1${pattern}$`));
  const result: Record<string, string> = {};
  if (!match) return result;
  paramNames.forEach((name, index) => {
    const value = match[index + 1];
    if (value !== undefined) {
      result[name] = decodeURIComponent(value);
    }
  });
  return result;
}

/**
 * Déclare une route `/api/v1` : validation, auth, rate-limit, logs, OpenAPI.
 */
export function defineRoute<
  TQuery extends z.ZodType | undefined = undefined,
  TParams extends z.ZodType | undefined = undefined,
  TBody extends z.ZodType | undefined = undefined,
  TResponse extends z.ZodType = z.ZodType,
>(
  config: DefineRouteConfig<TQuery, TParams, TBody, TResponse>,
  fn: (ctx: RouteContext<TQuery, TParams, TBody>) => Promise<z.infer<TResponse>>,
): (request: Request, context?: { params?: Promise<Record<string, string>> }) => Promise<Response> {
  const authMode: AuthMode = config.auth ?? true;
  const successStatus = config.successStatus ?? 200;

  openApiRegistry.registerPath({
    method: config.method,
    path: config.path,
    operationId: config.openapi.operationId,
    tags: [config.openapi.tag],
    summary: config.openapi.summary,
    description: config.openapi.description,
    security: authMode === false ? undefined : [{ bearerAuth: [] }, { cookieAuth: [] }],
    request: {
      ...(config.query ? { query: config.query as z.ZodObject<z.ZodRawShape> } : {}),
      ...(config.params ? { params: config.params as z.ZodObject<z.ZodRawShape> } : {}),
      ...(config.body
        ? {
            body: {
              content: {
                "application/json": { schema: config.body },
              },
            },
          }
        : {}),
    },
    responses: {
      [successStatus]: {
        description: "Succès",
        content: {
          "application/json": { schema: config.response },
        },
      },
      ...commonErrorResponses,
    },
  });

  trackRegisteredRoute({
    method: config.method,
    path: config.path,
    operationId: config.openapi.operationId,
    tag: config.openapi.tag,
  });

  return async (request, routeContext) => {
    const requestId = createRequestId();
    const log = createRequestLogger(requestId);
    const started = Date.now();
    const pathname = new URL(request.url).pathname;

    try {
      if (request.method.toLowerCase() !== config.method) {
        throw new AppError("VALIDATION_ERROR", `Méthode ${request.method} non supportée.`);
      }

      let viewer: Viewer | null = null;
      if (authMode !== false) {
        viewer = await getViewer(request);
        if (authMode === true && !viewer) {
          throw new UnauthenticatedError();
        }
        if (viewer) {
          if (viewer.user.status === "SUSPENDED" || viewer.user.status === "DELETED") {
            throw new AccountSuspendedError();
          }
          if (!config.allowUnverified && !viewer.user.emailVerified) {
            throw new EmailNotVerifiedError();
          }
          if (config.roles && config.roles.length > 0) {
            if (!viewer.role || !config.roles.includes(viewer.role)) {
              throw new ForbiddenError();
            }
          }
        }
      }

      if (config.rateLimit) {
        await consumeRateLimit(config.rateLimit, rateLimitKey(request, viewer?.user.id));
      }

      let query = undefined as RouteContext<TQuery, TParams, TBody>["query"];
      if (config.query) {
        const url = new URL(request.url);
        const raw: Record<string, string> = {};
        url.searchParams.forEach((value, key) => {
          raw[key] = value;
        });
        const parsed = config.query.safeParse(raw);
        if (!parsed.success) throw zodErrorToAppError(parsed.error);
        query = parsed.data as RouteContext<TQuery, TParams, TBody>["query"];
      }

      let params = undefined as RouteContext<TQuery, TParams, TBody>["params"];
      if (config.params) {
        const fromNext = routeContext?.params ? await routeContext.params : {};
        const fromPath = extractParams(config.path, pathname);
        const merged = { ...fromPath, ...fromNext };
        const parsed = config.params.safeParse(merged);
        if (!parsed.success) throw zodErrorToAppError(parsed.error);
        params = parsed.data as RouteContext<TQuery, TParams, TBody>["params"];
      }

      let body = undefined as RouteContext<TQuery, TParams, TBody>["body"];
      if (config.body) {
        let raw: unknown = {};
        if (request.method !== "GET" && request.method !== "HEAD") {
          const contentType = request.headers.get("content-type") ?? "";
          if (contentType.includes("application/json")) {
            raw = await request.json();
          }
        }
        const parsed = config.body.safeParse(raw);
        if (!parsed.success) throw zodErrorToAppError(parsed.error);
        body = parsed.data as RouteContext<TQuery, TParams, TBody>["body"];
      }

      const result = await fn({ request, requestId, viewer, query, params, body });

      // Validation douce de la réponse en développement / test
      if (process.env.NODE_ENV !== "production") {
        const checked = config.response.safeParse(result);
        if (!checked.success) {
          log.error({ issues: checked.error.issues }, "api.response_schema_mismatch");
        }
      }

      const extraHeaders =
        typeof config.responseHeaders === "function"
          ? config.responseHeaders(result, request)
          : (config.responseHeaders ?? null);

      if (extraHeaders?.["X-Not-Modified"] === "1") {
        log.info({ status: 304, durationMs: Date.now() - started, path: pathname }, "api.ok");
        const headers = new Headers({ "X-Request-Id": requestId });
        for (const [key, value] of Object.entries(extraHeaders)) {
          if (key === "X-Not-Modified") continue;
          headers.set(key, value);
        }
        return new NextResponse(null, { status: 304, headers });
      }

      log.info(
        { status: successStatus, durationMs: Date.now() - started, path: pathname },
        "api.ok",
      );
      return NextResponse.json(result, {
        status: successStatus,
        headers: {
          "X-Request-Id": requestId,
          ...(extraHeaders ?? {}),
        },
      });
    } catch (error) {
      const known = isAppError(error);
      const appError = toAppError(error);
      if (!known && appError.code === "INTERNAL_ERROR") {
        log.error(
          { err: error, durationMs: Date.now() - started, path: pathname },
          "api.unhandled",
        );
      } else {
        log.warn(
          {
            status: appError.status,
            code: appError.code,
            durationMs: Date.now() - started,
            path: pathname,
          },
          "api.error",
        );
      }
      return NextResponse.json(appError.toJSON(), {
        status: appError.status,
        headers: {
          "X-Request-Id": requestId,
          ...(appError.code === "RATE_LIMITED" &&
          typeof appError.details?.retryAfterSeconds === "number"
            ? { "Retry-After": String(appError.details.retryAfterSeconds) }
            : {}),
        },
      });
    }
  };
}

export { openApiPathToNextPattern };
