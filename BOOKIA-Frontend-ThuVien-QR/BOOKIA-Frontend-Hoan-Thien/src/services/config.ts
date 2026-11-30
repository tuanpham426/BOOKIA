import type { Connection } from "../types";

export const localConnection: Connection = {
  id: "bookia-local", name: "BOOKIA · Máy của tôi", profile: "paged", access: "jwt",
  authUrl: import.meta.env.VITE_AUTH_URL || "http://localhost:8081",
  url: import.meta.env.VITE_BOOK_URL || "http://localhost:8080",
  readerUrl: import.meta.env.VITE_READER_URL || "http://localhost:8084",
  borrowUrl: import.meta.env.VITE_BORROW_URL || "http://localhost:8086",
};
