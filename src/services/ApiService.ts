import { Database } from "../data/Database";
import { CollectionName, Entity } from "../data/types";
import { ApiError } from "./ApiError";

// La classe contient les règles métier de l'API.
export class ApiService {
  constructor(private database: Database) {}

  getAll(collection: CollectionName): Entity[] {
    return this.database.findAll(collection);
  }

  getOne(collection: CollectionName, id: string): Entity {
    const entity = this.database.findById(collection, id);
    if (!entity) throw new ApiError("Ressource introuvable.", 404);
    return entity;
  }

  create(collection: CollectionName, input: Record<string, any>): Entity {
    const values = this.setDefaults(collection, { ...input });
    this.validate(collection, values);
    return this.database.create(collection, values);
  }

  update(collection: CollectionName, id: string, input: Record<string, any>): Entity {
    const current = this.getOne(collection, id);
    const values: Record<string, any> = { ...current, ...input };
    delete values.id;
    delete values.createdAt;
    delete values.updatedAt;
    this.validate(collection, values, id);

    const updated = this.database.update(collection, id, values);
    if (!updated) throw new ApiError("Ressource introuvable.", 404);
    return updated;
  }

  delete(collection: CollectionName, id: string): void {
    const deleted = this.database.delete(collection, id);
    if (!deleted) throw new ApiError("Ressource introuvable.", 404);
  }

  private setDefaults(collection: CollectionName, values: Record<string, any>): Record<string, any> {
    if (collection === "events") {
      values.participants ??= [];
      values.ticketingEnabled ??= false;
      values.shoppingListEnabled ??= false;
      values.carpoolEnabled ??= false;
      if (values.groupId) {
        const group = this.database.findById("groups", values.groupId);
        if (group && Array.isArray(values.participants)) {
          values.participants = [...new Set([
            ...values.participants,
            ...(group.members ?? []),
            ...(group.admins ?? [])
          ])];
        }
      }
    }

    if (collection === "groups") {
      values.members ??= [];
      values.allowMemberPosts ??= false;
      values.allowMemberEvents ??= false;
    }

    if (collection === "polls" && Array.isArray(values.questions)) {
      values.questions = values.questions.map((question: Record<string, any>) => ({
        ...question,
        id: question.id ?? this.newId()
      }));
    }

    if (collection === "tickets") {
      values.purchaseDate ??= new Date().toISOString();
    }

    return values;
  }

  private newId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private requiredText(value: any, field: string): void {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new ApiError(`Le champ '${field}' est obligatoire.`);
    }
  }

  private requiredNumber(value: any, field: string, minimum = 0): void {
    if (typeof value !== "number" || !Number.isFinite(value) || value < minimum) {
      throw new ApiError(`Le champ '${field}' doit être un nombre supérieur ou égal à ${minimum}.`);
    }
  }

  private requiredArray(value: any, field: string, minimum = 0): void {
    if (!Array.isArray(value) || value.length < minimum) {
      throw new ApiError(`Le champ '${field}' doit être une liste contenant au moins ${minimum} élément(s).`);
    }
  }

  private requireExisting(collection: CollectionName, id: any, field: string): Entity {
    if (typeof id !== "string" || !id) throw new ApiError(`Le champ '${field}' est obligatoire.`);
    const entity = this.database.findById(collection, id);
    if (!entity) throw new ApiError(`${field} ne correspond à aucune ressource existante.`, 404);
    return entity;
  }

  private ensureUsers(ids: any, field: string): void {
    this.requiredArray(ids, field);
    for (const id of ids) this.requireExisting("users", id, field);
  }

  private isEventParticipant(event: Entity, userId: string): boolean {
    return [...(event.participants ?? []), ...(event.organizers ?? [])].includes(userId);
  }

  private isEventOrganizer(event: Entity, userId: string): boolean {
    return (event.organizers ?? []).includes(userId);
  }

  private ensureEventParticipant(event: Entity, userId: any): void {
    this.requireExisting("users", userId, "userId");
    if (!this.isEventParticipant(event, userId)) {
      throw new ApiError("Cet utilisateur doit être participant ou organisateur de l'événement.", 403);
    }
  }

  private ensureGroupMember(group: Entity, userId: string): void {
    this.requireExisting("users", userId, "userId");
    if (![...(group.members ?? []), ...(group.admins ?? [])].includes(userId)) {
      throw new ApiError("Cet utilisateur ne fait pas partie du groupe.", 403);
    }
  }

  private ensureThreadMember(thread: Entity, userId: string): void {
    if (thread.groupId) {
      const group = this.requireExisting("groups", thread.groupId, "groupId");
      this.ensureGroupMember(group, userId);
      const isAdmin = (group.admins ?? []).includes(userId);
      if (!isAdmin && group.allowMemberPosts !== true) {
        throw new ApiError("Les membres ne sont pas autorisés à publier dans ce groupe.", 403);
      }
      return;
    }

    const event = this.requireExisting("events", thread.eventId, "eventId");
    this.ensureEventParticipant(event, userId);
  }

  private validate(collection: CollectionName, value: Record<string, any>, currentId?: string): void {
    switch (collection) {
      case "users": {
        this.requiredText(value.firstName, "firstName");
        this.requiredText(value.lastName, "lastName");
        this.requiredText(value.email, "email");
        const email = value.email.toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError("L'adresse email n'est pas valide.");
        const duplicate = this.database.findAll("users").some(
          (user) => user.id !== currentId && user.email.toLowerCase() === email
        );
        if (duplicate) throw new ApiError("Cette adresse email est déjà utilisée.", 409);
        break;
      }

      case "events": {
        this.requiredText(value.name, "name");
        this.requiredText(value.description, "description");
        this.requiredText(value.startDate, "startDate");
        this.requiredText(value.endDate, "endDate");
        this.requiredText(value.location, "location");
        const start = new Date(value.startDate).getTime();
        const end = new Date(value.endDate).getTime();
        if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
          throw new ApiError("Les dates sont invalides : endDate doit être après startDate.");
        }
        if (!["public", "private"].includes(value.visibility)) {
          throw new ApiError("visibility doit être 'public' ou 'private'.");
        }
        this.requiredArray(value.organizers, "organizers", 1);
        this.ensureUsers(value.organizers, "organizers");
        this.ensureUsers(value.participants ?? [], "participants");
        if (value.groupId) {
          const group = this.requireExisting("groups", value.groupId, "groupId");
          const allowedOrganizers = group.allowMemberEvents === true
            ? [...(group.admins ?? []), ...(group.members ?? [])]
            : (group.admins ?? []);
          if (!value.organizers.every((id: string) => allowedOrganizers.includes(id))) {
            throw new ApiError("Seuls les administrateurs (ou les membres autorisés) peuvent créer un événement dans ce groupe.", 403);
          }
        }
        break;
      }

      case "groups": {
        this.requiredText(value.name, "name");
        this.requiredText(value.description, "description");
        if (!["public", "private", "secret"].includes(value.type)) {
          throw new ApiError("type doit être 'public', 'private' ou 'secret'.");
        }
        this.requiredArray(value.admins, "admins", 1);
        this.ensureUsers(value.admins, "admins");
        this.ensureUsers(value.members ?? [], "members");
        break;
      }

      case "threads": {
        const hasGroup = Boolean(value.groupId);
        const hasEvent = Boolean(value.eventId);
        if (hasGroup === hasEvent) throw new ApiError("Un fil doit être lié à un groupe OU à un événement, jamais aux deux.");
        if (hasGroup) this.requireExisting("groups", value.groupId, "groupId");
        if (hasEvent) this.requireExisting("events", value.eventId, "eventId");
        break;
      }

      case "messages": {
        this.requiredText(value.content, "content");
        const thread = this.requireExisting("threads", value.threadId, "threadId");
        this.ensureThreadMember(thread, value.userId);
        break;
      }

      case "message-comments": {
        this.requiredText(value.content, "content");
        const message = this.requireExisting("messages", value.messageId, "messageId");
        const thread = this.requireExisting("threads", message.threadId, "threadId");
        this.ensureThreadMember(thread, value.userId);
        break;
      }

      case "albums": {
        this.requiredText(value.name, "name");
        this.requireExisting("events", value.eventId, "eventId");
        break;
      }

      case "photos": {
        this.requiredText(value.url, "url");
        const album = this.requireExisting("albums", value.albumId, "albumId");
        const event = this.requireExisting("events", album.eventId, "eventId");
        this.ensureEventParticipant(event, value.userId);
        break;
      }

      case "photo-comments": {
        this.requiredText(value.content, "content");
        const photo = this.requireExisting("photos", value.photoId, "photoId");
        const album = this.requireExisting("albums", photo.albumId, "albumId");
        const event = this.requireExisting("events", album.eventId, "eventId");
        this.ensureEventParticipant(event, value.userId);
        break;
      }

      case "polls": {
        const event = this.requireExisting("events", value.eventId, "eventId");
        this.requireExisting("users", value.createdBy, "createdBy");
        if (!this.isEventOrganizer(event, value.createdBy)) {
          throw new ApiError("Seul un organisateur peut créer un sondage.", 403);
        }
        this.requiredArray(value.questions, "questions", 1);
        for (const question of value.questions) {
          this.requiredText(question.text, "questions.text");
          this.requiredArray(question.options, "questions.options", 2);
        }
        break;
      }

      case "poll-answers": {
        const poll = this.requireExisting("polls", value.pollId, "pollId");
        const event = this.requireExisting("events", poll.eventId, "eventId");
        this.ensureEventParticipant(event, value.userId);
        const question = (poll.questions ?? []).find((item: any) => item.id === value.questionId);
        if (!question) throw new ApiError("Cette question n'existe pas dans le sondage.", 404);
        if (!question.options.includes(value.option)) throw new ApiError("La réponse choisie n'est pas proposée.");
        const alreadyAnswered = this.database.findAll("poll-answers").some(
          (answer) => answer.id !== currentId && answer.pollId === value.pollId &&
            answer.questionId === value.questionId && answer.userId === value.userId
        );
        if (alreadyAnswered) throw new ApiError("Une réponse existe déjà pour cette question et cet utilisateur.", 409);
        break;
      }

      case "ticket-types": {
        this.requiredText(value.name, "name");
        const event = this.requireExisting("events", value.eventId, "eventId");
        if (event.visibility !== "public" || event.ticketingEnabled !== true) {
          throw new ApiError("La billetterie doit être activée sur un événement public.");
        }
        this.requiredNumber(value.price, "price", 0);
        this.requiredNumber(value.quantity, "quantity", 1);
        break;
      }

      case "tickets": {
        this.requiredText(value.firstName, "firstName");
        this.requiredText(value.lastName, "lastName");
        this.requiredText(value.email, "email");
        this.requiredText(value.address, "address");
        const ticketType = this.requireExisting("ticket-types", value.ticketTypeId, "ticketTypeId");
        const event = this.requireExisting("events", ticketType.eventId, "eventId");
        const alreadyBought = this.database.findAll("tickets").some((ticket) => {
          if (ticket.id === currentId || ticket.email.toLowerCase() !== value.email.toLowerCase()) return false;
          const otherType = this.database.findById("ticket-types", ticket.ticketTypeId);
          return otherType?.eventId === event.id;
        });
        if (alreadyBought) throw new ApiError("Une personne ne peut obtenir qu'un seul billet pour cet événement.", 409);
        const sold = this.database.findAll("tickets").filter((ticket) => ticket.ticketTypeId === ticketType.id && ticket.id !== currentId).length;
        if (sold >= ticketType.quantity) throw new ApiError("Il n'y a plus de billet disponible pour ce type.", 409);
        break;
      }

      case "shopping-items": {
        this.requiredText(value.name, "name");
        this.requiredNumber(value.quantity, "quantity", 1);
        this.requiredText(value.arrivalTime, "arrivalTime");
        const event = this.requireExisting("events", value.eventId, "eventId");
        if (event.shoppingListEnabled !== true) throw new ApiError("La liste des courses n'est pas activée pour cet événement.");
        this.ensureEventParticipant(event, value.userId);
        const duplicate = this.database.findAll("shopping-items").some(
          (item) => item.id !== currentId && item.eventId === value.eventId && item.name.toLowerCase() === value.name.toLowerCase()
        );
        if (duplicate) throw new ApiError("Cet élément existe déjà dans la liste de cet événement.", 409);
        break;
      }

      case "carpools": {
        this.requiredText(value.departurePlace, "departurePlace");
        this.requiredText(value.departureTime, "departureTime");
        this.requiredNumber(value.price, "price", 0);
        this.requiredNumber(value.availableSeats, "availableSeats", 1);
        this.requiredNumber(value.maxTimeDifference, "maxTimeDifference", 0);
        const event = this.requireExisting("events", value.eventId, "eventId");
        if (event.carpoolEnabled !== true) throw new ApiError("Le covoiturage n'est pas activé pour cet événement.");
        this.ensureEventParticipant(event, value.userId);
        break;
      }
    }
  }
}
