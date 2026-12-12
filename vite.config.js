import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, "VITE_");

  return {
    base: "/",
    plugins: [
      {
        name: "require-paddle-configuration",
        configResolved() {
          if (!["sandbox", "production"].includes(env.VITE_PADDLE_ENVIRONMENT)) {
            throw new Error("VITE_PADDLE_ENVIRONMENT must be set to sandbox or production.");
          }
          if (!env.VITE_PADDLE_CLIENT_TOKEN) {
            throw new Error("VITE_PADDLE_CLIENT_TOKEN must contain a Paddle client-side token.");
          }
          const expectedPrefix = env.VITE_PADDLE_ENVIRONMENT === "sandbox" ? "test_" : "live_";
          if (!env.VITE_PADDLE_CLIENT_TOKEN.startsWith(expectedPrefix)) {
            throw new Error(`VITE_PADDLE_CLIENT_TOKEN must begin with ${expectedPrefix} for ${env.VITE_PADDLE_ENVIRONMENT}.`);
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: resolve(root, "index.html"),
          store: resolve(root, "store/index.html"),
          welcome: resolve(root, "welcome/index.html"),
          terms: resolve(root, "terms/index.html"),
          privacy: resolve(root, "privacy/index.html"),
          refund: resolve(root, "refund/index.html"),
        },
      },
    },
  };
});
