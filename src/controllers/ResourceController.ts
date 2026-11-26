import { Request, Response, NextFunction, RequestHandler, Router } from "express";
import { CollectionName } from "../data/types";
import { ApiService } from "../services/ApiService";

// Un seul contrôleur réutilisable pour les opérations CRUD de toutes les ressources.
export class ResourceController {
  constructor(private service: ApiService, private collection: CollectionName) {}

  register(router: Router, path: string): void {
    router.get(`/${path}`, this.handle((_req, res) => {
      res.json(this.service.getAll(this.collection));
    }));

    router.get(`/${path}/:id`, this.handle((req, res) => {
      res.json(this.service.getOne(this.collection, req.params.id));
    }));

    router.post(`/${path}`, this.handle((req, res) => {
      const created = this.service.create(this.collection, req.body ?? {});
      res.status(201).json(created);
    }));

    router.patch(`/${path}/:id`, this.handle((req, res) => {
      res.json(this.service.update(this.collection, req.params.id, req.body ?? {}));
    }));

    router.delete(`/${path}/:id`, this.handle((req, res) => {
      this.service.delete(this.collection, req.params.id);
      res.json({ message: "Ressource supprimée." });
    }));
  }

  private handle(action: (req: Request, res: Response) => void): RequestHandler {
    return (req: Request, res: Response, next: NextFunction) => {
      try {
        action(req, res);
      } catch (error) {
        next(error);
      }
    };
  }
}
