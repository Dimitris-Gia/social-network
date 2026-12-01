// Owner: B — chat REST calls (live messages arrive over the WebSocket instead)
import { request } from "./client.js";

// { contacts: [{ user, last_message, unread_count }] }
export const getContacts = () => request("/api/chat/contacts");

// { messages: [...oldest first], has_more }. `before` is a message ID: only older ones.
export function getMessages(userId, { before, limit } = {}) {
  const params = new URLSearchParams();
  if (before) params.set("before", before);
  if (limit) params.set("limit", limit);
  const query = params.toString();
  return request(`/api/chat/${userId}/messages${query ? `?${query}` : ""}`);
}

// Marks everything this user sent me as read. Resolves to null (204).
export const markRead = (userId) => request(`/api/chat/${userId}/read`, { method: "POST" });

// { unread_count } for the chat badge (separate from notifications)
export const getUnreadCount = () => request("/api/chat/unread-count");