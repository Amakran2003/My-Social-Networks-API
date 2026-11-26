import { Router } from "express";
import { Database } from "../data/Database";
import { CollectionName } from "../data/types";
import { ResourceController } from "../controllers/ResourceController";
import { ApiService } from "../services/ApiService";

const resources: Array<{ path: string; collection: CollectionName }> = [
  { path: "users", collection: "users" },
  { path: "events", collection: "events" },
  { path: "groups", collection: "groups" },
  { path: "threads", collection: "threads" },
  { path: "messages", collection: "messages" },
  { path: "message-comments", collection: "message-comments" },
  { path: "albums", collection: "albums" },
  { path: "photos", collection: "photos" },
  { path: "photo-comments", collection: "photo-comments" },
  { path: "polls", collection: "polls" },
  { path: "poll-answers", collection: "poll-answers" },
  { path: "ticket-types", collection: "ticket-types" },
  { path: "tickets", collection: "tickets" },
  { path: "shopping-items", collection: "shopping-items" },
  { path: "carpools", collection: "carpools" }
];

export function createApiRoutes(database: Database): Router {
  const router = Router();
  const service = new ApiService(database);

  router.get("/health", (_req, res) => {
    res.json({ status: "ok", message: "My Social Networks API fonctionne." });
  });

  for (const resource of resources) {
    new ResourceController(service, resource.collection).register(router, resource.path);
  }

  return router;
}
