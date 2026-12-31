import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

declare const process: { cwd(): string };

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load all env vars (not just VITE_*) for config-time use only; these are NOT bundled.
  const env = loadEnv(mode, process.cwd(), "");

  const allowedHosts = (env.DEV_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);

  return {
    plugins: [react()],
    // Strip console.* and debugger from production bundles so API responses,
    // bank details and errors are not leaked to the browser console.
    esbuild: mode === "production" ? { drop: ["console", "debugger"] } : undefined,
    build: {
      sourcemap: false,
    },
    server: {
      host: true, // allows external access
      allowedHosts,
      hmr:
        env.VITE_DISABLE_HMR === "true"
          ? false
          : {
              clientPort: env.VITE_CLIENT_PORT ? Number(env.VITE_CLIENT_PORT) : undefined,
            },
    },
  };
});
