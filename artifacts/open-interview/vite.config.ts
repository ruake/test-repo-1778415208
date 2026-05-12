import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(async () => {
  const port = Number(process.env.PORT || 3000);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${process.env.PORT}"`);
  }

  const base = process.env.BASE_URL || process.env.BASE_PATH || '/';

  const plugins = [
    react(),
    tailwindcss(),
  ];

  if (process.env.NODE_ENV !== "production" && process.env.REPL_ID !== undefined) {
    const [cartographerMod, devBannerMod, errorOverlayMod] = await Promise.all([
      import("@replit/vite-plugin-cartographer"),
      import("@replit/vite-plugin-dev-banner"),
      import("@replit/vite-plugin-runtime-error-modal"),
    ]);
    plugins.push(
      cartographerMod.cartographer({
        root: path.resolve(import.meta.dirname, ".."),
      }),
      devBannerMod.devBanner(),
      (errorOverlayMod.default ?? errorOverlayMod.runtimeErrorOverlay)(),
    );
  }

  return {
    base,
    plugins,
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "src"),
        "@assets": path.resolve(import.meta.dirname, "..", "..", "attached_assets"),
      },
      dedupe: ["react", "react-dom"],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, "dist/public"),
      emptyOutDir: true,
      reportCompressedSize: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            // Radix UI primitives - must not include zustand
            if (id.includes('@radix-ui')) {
              return 'vendor-radix';
            }
            // zustand - must not include radix
            if (id.includes('zustand')) {
              return 'vendor-zustand';
            }
            // recharts and its internal dependencies
            if (id.includes('recharts') || id.includes('d3-') || id.includes('internmap') || id.includes('delimiter')) {
              return 'vendor-recharts';
            }
            // framer-motion
            if (id.includes('framer-motion')) {
              return 'vendor-framer';
            }
            // lucide-react
            if (id.includes('lucide-react')) {
              return 'vendor-lucide';
            }
          },
        },
      },
    },
    server: {
      port,
      strictPort: true,
      host: "0.0.0.0",
      allowedHosts: true,
      fs: {
        strict: true,
      },
    },
    preview: {
      port,
      host: "0.0.0.0",
      allowedHosts: true,
    },
  };
});
