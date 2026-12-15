import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...tseslint.configs.strict,
  eslintConfigPrettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/#[0-9A-Fa-f]{3,8}\\b/]",
          message:
            "Pas de couleur hexadécimale dans les composants — utilisez les tokens du design system.",
        },
        {
          selector: "TemplateElement[value.raw=/#[0-9A-Fa-f]{3,8}\\b/]",
          message:
            "Pas de couleur hexadécimale dans les composants — utilisez les tokens du design system.",
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "src/generated/**",
    "next-env.d.ts",
    "node_modules/**",
    "playwright.config.ts",
    "vitest.config.ts",
    "prisma.config.ts",
    "prisma/seed.ts",
  ]),
]);

export default eslintConfig;
