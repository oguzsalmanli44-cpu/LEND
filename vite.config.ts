import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// The public address used in link previews (WhatsApp, Instagram, Telegram).
// Vercel provides the production address while building; set SITE_URL once you have your own domain.
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).replace(/\/$/, "");

const db = "uaqquibyhaufncacbaik.supabase.co";
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob: https:",
  `media-src 'self' blob: https://${db}`,
  `connect-src 'self' blob: data: https://${db} wss://${db}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// The website is built normally (small JavaScript files and separate photos, cached by the browser).
// `npm run build:single` makes one self-contained HTML file for sharing a preview.
const single = process.env.SINGLE === "1";

export default defineConfig({
  build: single ? { outDir: "dist-single" } : { chunkSizeWarningLimit: 900 },
  plugins: [
    react(),
    ...(single ? [viteSingleFile()] : []),
    { name: "site-url", transformIndexHtml: { order: "pre", handler: (html: string) => html.replaceAll("%SITE_URL%", site) } },
    // Security rules for the browser: only load code from LEND itself and talk only to our database.
    ...(single ? [] : [{ name: "csp", apply: "build" as const, transformIndexHtml: (html: string) => html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`) }]),
  ],
});
