// Owner: B — messages + unread count, live updates from WS
// Usage: const { unreadCount, markRead, setActiveChat, refreshUnread } = useChat();
//   unreadCount          private messages I have not read (the Navbar badge)
//   markRead(userId)     tell the server I read that conversation, then refresh the count
//   setActiveChat(id)    "this conversation is open" (id) or closed (null), so messages
//                        arriving in it do not raise the badge
// The messages of one conversation live in hooks/useConversation.js.
import { useContext } from "react";
import { ChatContext } from "../context/ChatContext.jsx";

export default function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useChat must be used inside <ChatProvider>");
  }
  return ctx;
}