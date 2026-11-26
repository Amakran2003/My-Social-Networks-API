export const COLLECTIONS = [
  "users",
  "events",
  "groups",
  "threads",
  "messages",
  "message-comments",
  "albums",
  "photos",
  "photo-comments",
  "polls",
  "poll-answers",
  "ticket-types",
  "tickets",
  "shopping-items",
  "carpools"
] as const;

export type CollectionName = (typeof COLLECTIONS)[number];

export type Entity = {
  id: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
};

export type DatabaseData = Record<CollectionName, Entity[]>;

export function emptyDatabase(): DatabaseData {
  return {
    users: [],
    events: [],
    groups: [],
    threads: [],
    messages: [],
    "message-comments": [],
    albums: [],
    photos: [],
    "photo-comments": [],
    polls: [],
    "poll-answers": [],
    "ticket-types": [],
    tickets: [],
    "shopping-items": [],
    carpools: []
  };
}
