// Owner: B — small pure helpers for the chat UI (tested in chatUtils.test.js)

// Display rule from API.md: nickname if set, else "First Last".
export function displayName(user) {
  return user.nickname || `${user.first_name} ${user.last_name}`;
}

// Combine two lists of messages without duplicates, oldest first (by id).
// Used when a message arrives twice (echo + history fetch) or pages are loaded.
export function mergeMessages(current, incoming) {
  const byId = new Map();
  for (const m of current) byId.set(m.id, m);
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

// Put `insert` (an emoji) into `text` where the cursor is, replacing the
// selection. start/end come from the textarea (null/undefined = append).
// Returns the new text and where the cursor should go.
export function insertAtCursor(text, start, end, insert) {
  const from = start ?? text.length;
  const to = end ?? from;
  return { text: text.slice(0, from) + insert + text.slice(to), caret: from + insert.length };
}

// One-line preview for the contact list: "You: hello", cut at `max` characters.
// Array.from counts emoji as one character, so one is never cut in half.
export function previewText(message, myId, max = 40) {
  if (!message) return "";
  const prefix = message.sender_id === myId ? "You: " : "";
  const chars = Array.from(message.content.replace(/\s+/g, " "));
  const body = chars.length > max ? chars.slice(0, max).join("") + "…" : chars.join("");
  return prefix + body;
}

export function formatTime(iso) {
  return new Date(iso).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}