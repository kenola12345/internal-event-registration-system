import { defineConfig } from "@playwright/test";

// docker compose up -d で起動済みの画面(既定 :5173)に対して実行する。
// ポートを変えている場合は E2E_BASE_URL で指定する。
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  // 同じシードデータ(定員・キャンセル待ち)を触るので直列で実行する
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    locale: "ja-JP",
    trace: "retain-on-failure",
    // 既に入っているブラウザを使いたいときだけ指定する(未指定なら `npx playwright install chromium` のもの)
    launchOptions: { executablePath: process.env.E2E_CHROMIUM_PATH },
  },
});
