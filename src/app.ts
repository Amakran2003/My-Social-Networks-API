import express from "express";
import { Database } from "./data/Database";
import { createApiRoutes } from "./routes/apiRoutes";
import { errorHandler } from "./middlewares/errorHandler";

export function createApp() {
  const app = express();
  const database = new Database();

  app.use(express.json());
  app.use("/api", createApiRoutes(database));
  app.use(errorHandler);

  return app;
}
