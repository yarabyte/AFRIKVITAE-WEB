import "dotenv/config";

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import "@/server/openapi/routes";
import { generateOpenApiDocument, listRegisteredRoutes } from "@/server/openapi/registry";

function listRouteFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      files.push(...listRouteFiles(full));
    } else if (entry === "route.ts") {
      files.push(full);
    }
  }
  return files;
}

describe("openapi registry", () => {
  it("génère un document OpenAPI 3.1 avec operationId uniques", async () => {
    const doc = generateOpenApiDocument();
    expect(doc.openapi.startsWith("3.1")).toBe(true);
    expect(doc.paths).toBeTruthy();

    const routes = listRegisteredRoutes();
    expect(routes.length).toBeGreaterThan(0);

    const operationIds = routes.map((r) => r.operationId);
    expect(new Set(operationIds).size).toBe(operationIds.length);

    // Validation structurelle minimale (parser optionnel si dispo)
    try {
      const { validate } = await import("@readme/openapi-parser");
      await validate(doc as never);
    } catch (error) {
      // Si le parser échoue sur une nuance 3.1, on garde au moins la structure.
      if (error instanceof Error && error.message.includes("Cannot find module")) {
        expect(doc.info.title).toBe("AFRIKVITAE API");
      } else {
        throw error;
      }
    }
  });

  it("couvre chaque fichier route sous src/app/api/v1 (hors openapi.json)", () => {
    const apiRoot = path.join(process.cwd(), "src/app/api/v1");
    const routeFiles = listRouteFiles(apiRoot).filter(
      (file) => !file.includes(`${path.sep}openapi.json${path.sep}`),
    );

    const registered = listRegisteredRoutes();
    // Au moins autant d'opération que de fichiers route (certains fichiers exportent plusieurs méthodes)
    expect(registered.length).toBeGreaterThanOrEqual(routeFiles.length);

    for (const file of routeFiles) {
      const content = readFileSync(file, "utf8");
      expect(content.includes("defineRoute") || content.includes("operationId")).toBe(true);
    }
  });
});
