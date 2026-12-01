// Owner: B — unread-messages badge, separate from the bell
// Lives in the Navbar, so it is on every page. Counts private messages only.
import { Link } from "react-router-dom";
import useChat from "../../hooks/useChat.js";
import "./chat.css";

export default function ChatIcon() {
  const { unreadCount } = useChat();
  const label = unreadCount > 0 ? `Messages, ${unreadCount} unread` : "Messages";

  return (
    <Link to="/chat" className="chat-icon" aria-label={label} title="Messages">
      <span aria-hidden="true">💬</span>
      {unreadCount > 0 && (
        <span className="chat-badge" aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>
      )}
    </Link>
  );
}