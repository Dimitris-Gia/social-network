// Owner: B — the unread-messages count shared by the Navbar badge and the chat page
//
// Separate from notifications (A's bell): this counts private messages only.
// The server is the source of truth; live frames only nudge the number up so
// the badge reacts instantly, and markRead() / reconnecting re-read the real one.
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as chatApi from "../api/chat.js";
import useAuth from "../hooks/useAuth.js";
import useSocketEvent from "../hooks/useSocketEvent.js";

export const ChatContext = createContext(null);

// Must sit INSIDE <WebSocketProvider> (and so inside <AuthProvider>).
export function ChatProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [unreadCount, setUnreadCount] = useState(0);

  const userIdRef = useRef(userId); // to ignore an answer that arrives after a logout/login
  userIdRef.current = userId;
  const activeChatRef = useRef(null); // the user whose conversation is open right now

  const refreshUnread = useCallback(async () => {
    const askedFor = userIdRef.current;
    if (askedFor === null) return;
    try {
      const { unread_count } = await chatApi.getUnreadCount();
      if (userIdRef.current === askedFor) setUnreadCount(unread_count);
    } catch {
      // keep the number we have; the next event or reload corrects it
    }
  }, []);

  useEffect(() => {
    if (userId === null) {
      setUnreadCount(0);
      return;
    }
    refreshUnread();
  }, [userId, refreshUnread]);

  // A message for me, from someone whose conversation is not open: one more unread.
  // (My own messages come back as echoes: receiver_id is the other person, so skipped.)
  useSocketEvent("private_message", (msg) => {
    if (userId === null || msg.receiver_id !== userId) return;
    if (msg.sender_id === activeChatRef.current) return;
    setUnreadCount((n) => n + 1);
  });

  // Frames sent while we were offline were lost: ask the server.
  useSocketEvent("ws:reconnected", refreshUnread);

  const markRead = useCallback(
    async (otherId) => {
      try {
        await chatApi.markRead(otherId);
      } catch {
        // the refresh below shows what the server really has
      }
      await refreshUnread();
    },
    [refreshUnread]
  );

  const setActiveChat = useCallback((otherId) => {
    activeChatRef.current = otherId;
  }, []);

  const value = useMemo(
    () => ({ unreadCount, refreshUnread, markRead, setActiveChat }),
    [unreadCount, refreshUnread, markRead, setActiveChat]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}