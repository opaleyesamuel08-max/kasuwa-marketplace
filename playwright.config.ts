import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 1,
  use: {
    actionTimeout: 10000,
    baseURL: "http://localhost:3197",
    channel: "msedge",
  },
  webServer: {
    command: "npm run start -- -p 3197 -H localhost",
    url: "http://localhost:3197",
    timeout: 60000,
  },
});
