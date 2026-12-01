// Owner: B — small emoji grid (no library). Calls onPick("😀") when one is clicked.
const EMOJIS = [
  "😀", "😁", "😂", "🤣", "😊", "😍", "😘", "😎",
  "🤔", "😅", "😢", "😭", "😡", "😴", "🙄", "😉",
  "👍", "👎", "👏", "🙏", "💪", "🎉", "🔥", "❤️",
  "💔", "✨", "👋", "🤝", "👀", "💯", "☕", "🍕",
];

export default function EmojiPicker({ onPick }) {
  return (
    <div className="emoji-picker" role="group" aria-label="Emoji">
      {EMOJIS.map((emoji) => (
        <button key={emoji} type="button" className="emoji-picker-item" onClick={() => onPick(emoji)}>
          {emoji}
        </button>
      ))}
    </div>
  );
}