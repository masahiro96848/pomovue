import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";
import importPlugin from "eslint-plugin-import";
import prettierRecommended from "eslint-plugin-prettier/recommended";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  globalIgnores([".next/**", "out/**", "build/**", "src/generated/**", "next-env.d.ts", "eslint.config.mjs"]),

  // TypeScript + Import ルール
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      import: importPlugin,
    },
    settings: {
      "import/resolver": {
        node: true,
      },
    },
    rules: {
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": [
        "warn",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      // import 並び順: 外部 → 内部(@*/) → 相対 → 型
      "import/order": [
        "warn",
        {
          groups: [["builtin", "external"], ["internal"], ["parent", "sibling", "index"], ["type"]],
          pathGroups: [
            { pattern: "@shared/**", group: "internal", position: "before" },
            { pattern: "@external/**", group: "internal", position: "before" },
            { pattern: "@constants/**", group: "internal", position: "before" },
            { pattern: "@features/**", group: "internal", position: "before" },
            { pattern: "@lib/**", group: "internal", position: "before" },
            { pattern: "@/**", group: "internal", position: "before" },
          ],
          pathGroupsExcludedImportTypes: ["type"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
    },
  },

  // レイヤー境界ルール（boundaries）
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      boundaries,
    },
    settings: {
      "boundaries/elements": [
        { type: "app-pages", pattern: ["src/app/**/page.tsx", "src/app/**/layout.tsx"], mode: "file" },
        { type: "api-routes", pattern: ["src/app/api/**"], mode: "file" },
        { type: "features", pattern: ["src/features/**"], mode: "file" },
        { type: "shared", pattern: ["src/shared/**"], mode: "file" },
        { type: "external-dto", pattern: ["src/external/dto/**"], mode: "file" },
        { type: "external", pattern: ["src/external/**"], mode: "file" },
        { type: "lib", pattern: ["src/lib/**"], mode: "file" },
        { type: "constants", pattern: ["src/constants/**"], mode: "file" },
        { type: "middleware", pattern: ["src/middleware.ts"], mode: "file" },
      ],
      "boundaries/ignore": ["src/test/**", "src/generated/**"],
    },
    rules: {
      // レイヤー間の依存方向を制御
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          rules: [
            // features/ → external/ の直接 import を禁止（API Route 経由）
            // ただし external/dto/ は許可（DTO 型は features から参照可能）
            {
              from: ["features"],
              disallow: ["external"],
              message: "features/ から external/ を直接 import できません。API Route 経由でアクセスしてください（external/dto/ は除く）。",
            },
            // shared/ → features/, api-routes/ への import を禁止
            {
              from: ["shared"],
              disallow: ["features", "api-routes"],
              message: "shared/ は features/, api-routes/ を参照できません。",
            },
            // external/ → features/, shared/, api-routes/ への import を禁止
            {
              from: ["external"],
              disallow: ["features", "shared", "api-routes"],
              message: "external/ は features/, shared/, api-routes/ を参照できません。",
            },
            // external-dto/ → features/, shared/, api-routes/ への import を禁止
            {
              from: ["external-dto"],
              disallow: ["features", "shared", "api-routes"],
              message: "external/dto/ は features/, shared/, api-routes/ を参照できません。",
            },
          ],
        },
      ],
    },
  },

  // Prettier（必ず最後に置く）
  prettierRecommended,
]);

export default eslintConfig;
