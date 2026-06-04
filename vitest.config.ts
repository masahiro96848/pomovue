import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // 旧スタック（Next.js / Supabase / Firebase 依存）のテストは移行完了まで対象外にする。
    // alias（@constants/@features/@lib）が新スタック tsconfig から外れ解決できないため。
    // 各ドメイン移行時に新スタックで書き直し、対応する旧 dir ごと削除していく。
    exclude: [
      ...configDefaults.exclude,
      "src/app/**",
      "src/features/**",
      "src/shared/lib/push-subscription.test.ts",
    ],
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
  },
});
