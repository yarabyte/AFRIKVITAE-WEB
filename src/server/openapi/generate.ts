import "dotenv/config";

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import "@/server/openapi/routes";
import { generateOpenApiDocument, listRegisteredRoutes } from "@/server/openapi/registry";

const doc = generateOpenApiDocument();
const outDir = path.join(process.cwd(), "public");
mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "openapi.json");
writeFileSync(outFile, `${JSON.stringify(doc, null, 2)}\n`, "utf8");

const routes = listRegisteredRoutes();
console.info(`openapi:generate — ${routes.length} routes écrites dans public/openapi.json`);
for (const route of routes) {
  console.info(`  ${route.method.toUpperCase()} ${route.path} (${route.operationId})`);
}
