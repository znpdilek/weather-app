import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

/** `npm run dev` sırasında api/ altındaki Vercel fonksiyonlarını çalıştırır. */
function devApi(): Plugin {
  return {
    name: "dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = /^\/api\/([a-z-]+)(?:\?|$)/.exec(req.url ?? "")?.[1];
        if (!route || req.method !== "GET") return next();
        try {
          const handler = await server.ssrLoadModule(`/api/${route}.ts`);
          const response: Response = await handler.GET(new Request(`http://localhost${req.url}`));
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(await response.text());
        } catch (error) {
          next(error);
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), devApi()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@shared": path.resolve(import.meta.dirname, "./shared")
    }
  }
});
