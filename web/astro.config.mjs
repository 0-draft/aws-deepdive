import { defineConfig } from "astro/config";

export default defineConfig({
  site: process.env.PAGES_SITE ?? "http://localhost:4321",
  base: process.env.PAGES_BASE ?? "",
});
