// Owner: B — one private conversation: history, live messages, sending
//
//   const { messages, hasMore, loading, error, loadOlder, sendMessage, status } =
//     useConversation(otherUserId);
//
// Nothing is shown optimistically: a sent message appears when the server
// echoes it back over the WebSocket, so what you see is what was stored.
import { useCallback, useEffect, useState } from "react";
import * as chatApi from "../api/chat.js";
import { mergeMessages } from "../components/chat/chatUtils.js";
import useAuth from "./useAuth.js";
import useChat from "./useChat.js";
import useSocketEvent from "./useSocketEvent.js";
import useWebSocket from "./useWebSocket.js";

export default function useConversation(otherId) {
  const { user } = useAuth();
  const { markRead, setActiveChat } = useChat();
  const { send, status } = useWebSocket();
  const myId = user.id;

  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Open: load the newest page and mark the conversation as read.
  useEffect(() => {
    let cancelled = false; // the user may switch conversation before the answer arrives
    setMessages([]);
    setHasMore(false);
    setError("");
    setLoading(true);
    setActiveChat(otherId);
    send("chat_presence", { kind: "private", id: otherId });

    (async () => {
      try {
        const page = await chatApi.getMessages(otherId);
        if (cancelled) return;
        setMessages(page.messages);
        setHasMore(page.has_more);
        await markRead(otherId);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      setActiveChat(null);
      send("chat_presence", { kind: "none", id: 0 });
    };
  }, [otherId, markRead, setActiveChat, send]);

  // Live: a message in THIS conversation (theirs, or the echo of mine, also from my other tabs).
  useSocketEvent("private_message", (msg) => {
    const fromThem = msg.sender_id === otherId && msg.receiver_id === myId;
    const fromMe = msg.sender_id === myId && msg.receiver_id === otherId;
    if (!fromThem && !fromMe) return;
    setMessages((current) => mergeMessages(current, [msg]));
    if (fromThem) markRead(otherId); // I am looking at it
  });

  // Anything sent while we were offline was lost: fetch the newest page again.
  useSocketEvent("ws:reconnected", async () => {
    try {
      const page = await chatApi.getMessages(otherId);
      setMessages((current) => mergeMessages(current, page.messages));
      markRead(otherId);
    } catch {
      // the next reconnect or reload will catch up
    }
  });

  // The server refuses a frame (for example the follow relation ended): show why.
  useSocketEvent("error", (data) => setError(data?.message || "Something went wrong"));

  const loadOlder = useCallback(async () => {
    if (messages.length === 0) return;
    try {
      const page = await chatApi.getMessages(otherId, { before: messages[0].id });
      setMessages((current) => mergeMessages(current, page.messages));
      setHasMore(page.has_more);
    } catch (err) {
      setError(err.message);
    }
  }, [otherId, messages]);

  // Returns true if the message was handed to the connection. The input should
  // only be cleared then: a failed send must not lose what the user typed.
  const sendMessage = useCallback(
    (content) => {
      const text = content.trim();
      if (text === "") return false;
      if (!send("private_message", { to: otherId, content: text })) {
        setError("Not connected. Your message was not sent.");
        return false;
      }
      setError("");
      return true;
    },
    [send, otherId]
  );

  return { messages, hasMore, loading, error, loadOlder, sendMessage, status };
}