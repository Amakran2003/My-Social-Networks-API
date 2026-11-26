import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { CollectionName, DatabaseData, emptyDatabase, Entity } from "./types";

// Cette classe est notre petite base de données JSON.
// Les données restent enregistrées après le redémarrage du serveur.
export class Database {
  private data: DatabaseData;
  private filePath: string;

  constructor(filePath = join(process.cwd(), "data", "db.json")) {
    this.filePath = filePath;
    mkdirSync(dirname(this.filePath), { recursive: true });
    this.data = this.load();
  }

  private load(): DatabaseData {
    if (!existsSync(this.filePath)) {
      const empty = emptyDatabase();
      writeFileSync(this.filePath, JSON.stringify(empty, null, 2));
      return empty;
    }

    try {
      const saved = JSON.parse(readFileSync(this.filePath, "utf-8")) as Partial<DatabaseData>;
      return { ...emptyDatabase(), ...saved };
    } catch {
      throw new Error("Le fichier data/db.json est invalide. Vérifie son contenu JSON.");
    }
  }

  private save(): void {
    writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  findAll(collection: CollectionName): Entity[] {
    return this.data[collection];
  }

  findById(collection: CollectionName, id: string): Entity | undefined {
    return this.data[collection].find((item) => item.id === id);
  }

  create(collection: CollectionName, values: Record<string, any>): Entity {
    const now = new Date().toISOString();
    const entity: Entity = {
      ...values,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now
    };

    this.data[collection].push(entity);
    this.save();
    return entity;
  }

  update(collection: CollectionName, id: string, values: Record<string, any>): Entity | undefined {
    const index = this.data[collection].findIndex((item) => item.id === id);
    if (index === -1) return undefined;

    const updated: Entity = {
      ...this.data[collection][index],
      ...values,
      id,
      updatedAt: new Date().toISOString()
    };

    this.data[collection][index] = updated;
    this.save();
    return updated;
  }

  delete(collection: CollectionName, id: string): boolean {
    const index = this.data[collection].findIndex((item) => item.id === id);
    if (index === -1) return false;

    this.data[collection].splice(index, 1);
    this.save();
    return true;
  }
}
