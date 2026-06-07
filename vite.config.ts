import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

// Vite + React 19（SPA / CSR）。型 alias は tsconfig.app.json から解決する。
// 開発時は /api を wrangler dev（Hono API）へプロキシし、Cookie 認証を同一オリジンで成立させる。
export default defineConfig({
  plugins: [react(), tailwindcss(), tsconfigPaths({ projects: ["./tsconfig.app.json"] })],
  server: {
    port: 5173,
    // 5173 が埋まっていたら 5175 等へ自動移動させない。
    // 別オリジンになると Better Auth の Origin 検証（trustedOrigins）に弾かれ
    // ログアウト等の状態変更 POST が 403 INVALID_ORIGIN になるため、固定して気付けるようにする。
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
  },
});
