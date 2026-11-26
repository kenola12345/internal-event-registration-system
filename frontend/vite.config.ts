import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// ブラウザは同じオリジンにだけアクセスし、Vite が /api をバックエンドへ転送する。
// CORS が不要になり、認証 Cookie も同一サイトのまま扱える。
// 転送先は環境変数 API_PROXY_TARGET で切り替える(ローカル実行は localhost、Docker は http://backend:3000。マニフェスト 9.4)。
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:3000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": API_PROXY_TARGET },
  },
});
