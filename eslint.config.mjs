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
            { pattern: "@components/**", group: "internal", position: "before" },
            { pattern: "@constants/**", group: "internal", position: "before" },
            { pattern: "@features/**", group: "internal", position: "before" },
            { pattern: "@hooks/**", group: "internal", position: "before" },
            { pattern: "@lib/**", group: "internal", position: "before" },
            { pattern: "@providers/**", group: "internal", position: "before" },
            { pattern: "@repositories/**", group: "internal", position: "before" },
            { pattern: "@schemas/**", group: "internal", position: "before" },
            { pattern: "@services/**", group: "internal", position: "before" },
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
        { type: "services", pattern: ["src/services/**"], mode: "file" },
        { type: "repositories", pattern: ["src/repositories/**"], mode: "file" },
        { type: "schemas", pattern: ["src/schemas/**"], mode: "file" },
        { type: "components", pattern: ["src/components/**"], mode: "file" },
        { type: "hooks", pattern: ["src/hooks/**"], mode: "file" },
        { type: "providers", pattern: ["src/providers/**"], mode: "file" },
        { type: "lib", pattern: ["src/lib/**"], mode: "file" },
        { type: "types", pattern: ["src/types/**"], mode: "file" },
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
            // features/ → services/, repositories/ への直接 import を禁止
            {
              from: ["features"],
              disallow: ["services", "repositories"],
              message: "features/ から services/, repositories/ を直接 import できません。API Route 経由でアクセスしてください。",
            },
            // API Routes → repositories/ への直接 import を禁止（services 経由）
            {
              from: ["api-routes"],
              disallow: ["repositories"],
              message: "API Routes から repositories/ を直接 import できません。services/ 経由でアクセスしてください。",
            },
            // repositories/ → services/, features/ への import を禁止
            {
              from: ["repositories"],
              disallow: ["services", "features", "api-routes", "components", "hooks", "providers"],
              message: "repositories/ は Prisma と schemas/ のみ参照できます。",
            },
            // services/ → features/, components/, hooks/ への import を禁止
            {
              from: ["services"],
              disallow: ["features", "api-routes", "components", "hooks", "providers"],
              message: "services/ は repositories/, schemas/, lib/ のみ参照できます。",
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
