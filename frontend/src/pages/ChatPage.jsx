// Owner: B — contacts + conversation
// The open conversation is in the URL (/chat?user=5), so a refresh keeps it
// and other pages (a profile's "Message" button) can link straight to it.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import * as chatApi from "../api/chat.js";
import ChatWindow from "../components/chat/ChatWindow.jsx";
import { previewText } from "../components/chat/chatUtils.js";
import Avatar, { displayName } from "../components/common/Avatar.jsx";
import useAuth from "../hooks/useAuth.js";
import useChat from "../hooks/useChat.js";
import useConversation from "../hooks/useConversation.js";
import useSocketEvent from "../hooks/useSocketEvent.js";
import "../components/chat/chat.css";

// Split out so the conversation hook only runs while a contact is selected.
function PrivateConversation({ contact }) {
  const { user } = useAuth();
  const { messages, hasMore, loading, error, loadOlder, sendMessage, status } = useConversation(contact.id);

  return (
    <ChatWindow
      title={displayName(contact)}
      messages={messages}
      myId={user.id}
      loading={loading}
      hasMore={hasMore}
      onLoadOlder={loadOlder}
      onSend={sendMessage}
      error={error}
      disabledReason={status === "open" ? "" : "Connecting… you can send once the connection is back."}
    />
  );
}

export default function ChatPage() {
  const { user } = useAuth();
  const { unreadCount } = useChat();
  const [params, setParams] = useSearchParams();
  const selectedId = Number(params.get("user")) || null;

  const [contacts, setContacts] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  const loadContacts = useCallback(async () => {
    try {
      const { contacts: list } = await chatApi.getContacts();
      setContacts(list);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoaded(true);
    }
  }, []);

  // Reload on arrival, when the unread total changes (a conversation was read,
  // or a message came in), on every message (the last-message preview), and
  // after a reconnect.
  useEffect(() => {
    loadContacts();
  }, [loadContacts, unreadCount]);
  useSocketEvent("private_message", loadContacts);
  useSocketEvent("ws:reconnected", loadContacts);

  const selected = contacts.find((c) => c.user.id === selectedId);

  return (
    <div className="chat-page">
      <aside className="chat-contacts" aria-label="Conversations">
        <h1>Chat</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loaded && contacts.length === 0 && !error && (
          <p className="chat-note">Follow someone, or get followed, to start a chat.</p>
        )}
        <ul>
          {contacts.map(({ user: other, last_message, unread_count }) => (
            <li key={other.id}>
              <button
                type="button"
                className="chat-contact"
                aria-pressed={other.id === selectedId}
                onClick={() => setParams({ user: other.id })}
              >
                <span className="chat-contact-top">
                  <Avatar user={other} size={28} />
                  <span className="chat-contact-name">{displayName(other)}</span>
                </span>
                <span className="chat-contact-preview">{previewText(last_message, user.id)}</span>
                {other.id !== selectedId && unread_count > 0 && <span className="chat-badge">{unread_count}</span>}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="chat-main">
        {selected ? (
          <PrivateConversation key={selected.user.id} contact={selected.user} />
        ) : (
          <p className="chat-note">
            {selectedId && loaded
              ? "You can only chat with users you follow or who follow you."
              : "Choose a conversation."}
          </p>
        )}
      </div>
    </div>
  );
}