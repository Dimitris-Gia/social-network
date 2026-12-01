// Owner: B — used for private chat and by C for group chat
//
// A presentational chat box: it shows the messages it is given and hands the
// text to onSend. It does not know whether the chat is private or a group, so
// C can use it with their own hook.
//
// Props:
//   title         heading text (the other user's name, or the group's)
//   messages      [{ id, sender_id, content, created_at }] oldest first
//   myId          the logged-in user's ID (my messages are marked)
//   onSend(text)  must return true if the message was sent (the box is cleared only then)
//   loading, hasMore, onLoadOlder   history state / "load older messages" button
//   error         text shown above the input (empty = nothing)
//   disabledReason  if set, sending is disabled and this text explains why
//   senderLabel(message)  optional: name shown above other people's messages (group chat)
import { useEffect, useRef, useState } from "react";
import EmojiPicker from "./EmojiPicker.jsx";
import { formatTime, insertAtCursor } from "./chatUtils.js";
import "./chat.css";

const MAX_LENGTH = 2000;

export default function ChatWindow({
  title,
  messages,
  myId,
  onSend,
  loading = false,
  hasMore = false,
  onLoadOlder,
  error = "",
  disabledReason = "",
  senderLabel,
}) {
  const [draft, setDraft] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const inputRef = useRef(null);
  const bottomRef = useRef(null);

  // Scroll down when a NEWER message arrives, not when older ones are loaded above.
  const newestId = messages.length ? messages[messages.length - 1].id : null;
  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: "end" });
  }, [newestId]);

  function submit(event) {
    event?.preventDefault();
    if (disabledReason || draft.trim() === "") return;
    if (onSend(draft)) {
      setDraft("");
      setShowEmoji(false);
    }
  }

  function handleKeyDown(event) {
    // Enter sends, Shift+Enter adds a line. Not while an IME is composing a character.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  function pickEmoji(emoji) {
    const el = inputRef.current;
    const { text, caret } = insertAtCursor(draft, el?.selectionStart, el?.selectionEnd, emoji);
    setDraft(text);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  }

  return (
    <section className="chat-window" aria-label={`Chat with ${title}`}>
      <h2 className="chat-window-title">{title}</h2>

      <ul className="chat-messages" aria-live="polite">
        {hasMore && (
          <li className="chat-load-older">
            <button type="button" onClick={onLoadOlder}>Load older messages</button>
          </li>
        )}
        {loading && <li className="chat-status">Loading…</li>}
        {!loading && messages.length === 0 && <li className="chat-status">No messages yet. Say hi!</li>}
        {messages.map((m) => {
          const mine = m.sender_id === myId;
          return (
            <li key={m.id} className={`chat-message ${mine ? "chat-message-mine" : "chat-message-theirs"}`}>
              {!mine && senderLabel && <span className="chat-message-sender">{senderLabel(m)}</span>}
              {/* plain text: React escapes it, so <script> in a message is harmless */}
              <p className="chat-message-text">{m.content}</p>
              <time className="chat-message-time" dateTime={m.created_at}>{formatTime(m.created_at)}</time>
            </li>
          );
        })}
        <li ref={bottomRef} aria-hidden="true" />
      </ul>

      {disabledReason && <p className="chat-note">{disabledReason}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {showEmoji && <EmojiPicker onPick={pickEmoji} />}
      <form className="chat-form" onSubmit={submit}>
        <button
          type="button"
          className="chat-emoji-toggle"
          aria-label="Emoji"
          aria-expanded={showEmoji}
          onClick={() => setShowEmoji((open) => !open)}
        >
          😀
        </button>
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_LENGTH}
          rows={2}
          placeholder="Write a message…"
          aria-label="Message"
        />
        <button type="submit" disabled={Boolean(disabledReason) || draft.trim() === ""}>Send</button>
      </form>
    </section>
  );
}