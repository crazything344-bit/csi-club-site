import { defineConfig, Plugin } from "vite"; // Import Plugin type
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(async ({ mode }) => { // Made the config function async
  const plugins: (Plugin | false)[] = [react()]; // Explicitly type plugins array

  if (mode === 'development') {
    // Dynamically import the ESM plugin
    const lovableTagger = await import("lovable-tagger");
    plugins.push(lovableTagger.componentTagger() as Plugin); // Cast to Plugin type
  }

  return {
    // We might not need to exclude it anymore with dynamic import, but let's keep it for now

    server: {
      host: "::",
      port: 8080,
    },
    plugins: plugins,
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    optimizeDeps: {
      exclude: ['lovable-tagger'],
    },
  };
});
