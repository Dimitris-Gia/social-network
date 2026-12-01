// Owner: B — comments list + form
// Mounted by PostCard when "N comments" is opened, so a feed of 20 posts does
// not make 20 comment requests. A comment can carry an image (JPEG/PNG/GIF).
import { useEffect, useState } from "react";
import * as postsApi from "../../api/posts.js";
import Avatar, { displayName } from "../common/Avatar.jsx";
import ImageInput from "../common/ImageInput.jsx";
import { MAX_COMMENT_LENGTH, formatPostTime } from "./postUtils.js";
import "./posts.css";

export default function CommentSection({ postId, onAdded }) {
  const [comments, setComments] = useState(null); // null = still loading
  const [loadError, setLoadError] = useState("");
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [imageKey, setImageKey] = useState(0); // changing it empties the file input
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false; // a late answer for an old post must not show up
    postsApi
      .getComments(postId)
      .then((data) => !ignore && setComments(data.comments))
      .catch((err) => !ignore && setLoadError(err.message));
    return () => {
      ignore = true;
    };
  }, [postId]);

  async function submit(event) {
    event.preventDefault();
    if (sending || content.trim() === "") return;
    setSending(true);
    setError("");
    try {
      const comment = await postsApi.createComment(postId, { content, image });
      setComments((current) => [...(current ?? []), comment]);
      onAdded?.();
      setContent("");
      setImage(null);
      setImageKey((k) => k + 1);
    } catch (err) {
      setError(err.message); // the text and image stay, nothing is lost
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="comment-section">
      {loadError && <p className="form-error" role="alert">{loadError}</p>}
      {!loadError && comments === null && <p className="post-muted">Loading comments…</p>}
      {comments && comments.length === 0 && <p className="post-muted">No comments yet.</p>}

      <ul className="comment-list">
        {(comments ?? []).map((c) => (
          <li key={c.id} className="comment">
            <Avatar user={c.author} size={28} />
            <div className="comment-body">
              <span className="comment-author">{displayName(c.author)}</span>{" "}
              <time className="post-muted" dateTime={c.created_at}>{formatPostTime(c.created_at)}</time>
              <p className="comment-text">{c.content}</p>
              {c.image_path && <img className="comment-image" src={c.image_path} alt="Attached to the comment" />}
            </div>
          </li>
        ))}
      </ul>

      <form className="comment-form" onSubmit={submit}>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          rows={2}
          placeholder="Write a comment…"
          aria-label="Comment"
        />
        <ImageInput key={imageKey} label="Image (optional)" name="image" file={image} onChange={setImage} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" disabled={sending || content.trim() === ""}>
          {sending ? "Sending…" : "Comment"}
        </button>
      </form>
    </div>
  );
}