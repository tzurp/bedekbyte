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
        name: "require-paddle-sandbox-configuration",
        configResolved() {
          if (env.VITE_PADDLE_ENVIRONMENT !== "sandbox") {
            throw new Error(
              "VITE_PADDLE_ENVIRONMENT must be set to sandbox; live mode is not enabled for this site.",
            );
          }
          if (!env.VITE_PADDLE_CLIENT_TOKEN) {
            throw new Error("VITE_PADDLE_CLIENT_TOKEN must contain a Paddle Sandbox client-side token.");
          }
          if (!env.VITE_PADDLE_CLIENT_TOKEN.startsWith("test_")) {
            throw new Error("VITE_PADDLE_CLIENT_TOKEN must be a Sandbox token beginning with test_.");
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
