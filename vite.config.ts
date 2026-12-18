import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// The public address used in link previews (WhatsApp, Instagram, Telegram).
// Vercel provides the production address while building; set SITE_URL once you have your own domain.
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).replace(/\/$/, "");

// Single-file build so the app can be shared as one self-contained HTML page.
export default defineConfig({
  plugins: [
    react(),
    viteSingleFile(),
    { name: "site-url", transformIndexHtml: { order: "pre", handler: (html: string) => html.replaceAll("%SITE_URL%", site) } },
  ],
});
