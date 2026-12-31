export type WaFilter = "all" | "unread" | "favourites" | "groups";

export type WaView = "chats" | "templates" | "log";

export type WaEndpoints = {
  conversations: string;
  messages: string;
  templates: string;
};

export type WaLocalNote = {
  id: string;
  body: string;
  at: string;
};
