import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { handleBlogAgentRequest } from "./server/blogAgentHandler.js";

// Standalone build for the admin panel, served from the /admin route of the
// portfolio. Shares the same Supabase project as the public site
// (VITE_SUPABASE_* env — frontend-safe, never a secret key).
export default defineConfig(({ mode }) => {
  // Load env from the portfolio root so the admin panel inherits the same
  // Supabase URL/key (locally from .env; on Vercel from dashboard env vars).
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (key.startsWith("VITE_") && !process.env[key]) {
      process.env[key] = value;
    }
  }
  // Server-side Blog Agent keys (never exposed to the browser bundle).
  for (const key of ["LLM_API_KEY", "LLM_BASE_URL", "LLM_MODEL", "BLOG_AGENT_API_KEY", "BLOG_AGENT_BASE_URL", "BLOG_AGENT_MODEL", "OPENAI_API_KEY", "OPENAI_BASE_URL", "PIXABAY_API_KEY", "BLOG_AGENT_PIXABAY_API_KEY", "BLOG_ID"]) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  function blogAgentPlugin() {
    function attach(server) {
      server.middlewares.use("/api/blog-agent", (req, res, next) => {
        const path = (req.url || "/").split("?")[0];
        if (path !== "" && path !== "/") { next(); return; }
        handleBlogAgentRequest(req, res).catch((error) => {
          console.error("[blog-agent] dev middleware error:", error);
          if (!res.headersSent) res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Unexpected error." }));
        });
      });
    }
    return { name: "admin-blog-agent-api", configureServer: attach, configurePreviewServer: attach };
  }

  return {
    root: resolve(__dirname, "src/adminpanel"),
    base: "/admin/",
    // Load .env / .env.local from the portfolio root (not src/adminpanel).
    envDir: resolve(process.cwd()),
    plugins: [react(), tailwindcss(), blogAgentPlugin()],
    build: {
      outDir: resolve(__dirname, "dist/admin"),
      emptyOutDir: true,
    },
  };
});
