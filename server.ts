import "dotenv/config";
import { createApiApp } from "./src/server/app.ts";

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

async function startServer() {
  if (isProduction) {
    throw new Error(
      "Production startup blocked: only DevelopmentFileStorageAdapter is configured. Connect and verify a production persistence adapter before setting NODE_ENV=production."
    );
  }
  const app = createApiApp();

  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`D'karyawans server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
