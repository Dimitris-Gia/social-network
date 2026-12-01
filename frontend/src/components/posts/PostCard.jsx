// Owner: B — single post
// Self-contained: it loads and adds its own comments (CommentSection), so any
// page can just render <PostCard post={post} /> (the feed, A's profile page,
// C's group page).
import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar, { displayName } from "../common/Avatar.jsx";
import CommentSection from "./CommentSection.jsx";
import { formatPostTime, privacyLabel } from "./postUtils.js";
import "./posts.css";

export default function PostCard({ post }) {
  const [showComments, setShowComments] = useState(false);
  const [count, setCount] = useState(post.comment_count ?? 0);
  const { author } = post;

  return (
    <article className="post-card">
      <header className="post-header">
        <Link to={`/users/${author.id}`} className="post-author">
          <Avatar user={author} size={40} />
          <span>{displayName(author)}</span>
        </Link>
        <span className="post-meta">
          <span className="post-privacy">{privacyLabel(post)}</span>
          {" · "}
          <time dateTime={post.created_at}>{formatPostTime(post.created_at)}</time>
        </span>
      </header>

      {/* plain text: React escapes it, so <script> in a post is harmless */}
      <p className="post-content">{post.content}</p>
      {/* image_path is a path the SERVER built from a random UUID, never user text */}
      {post.image_path && <img className="post-image" src={post.image_path} alt="Attached to the post" />}

      <button
        type="button"
        className="post-comments-toggle"
        aria-expanded={showComments}
        onClick={() => setShowComments((open) => !open)}
      >
        {count === 1 ? "1 comment" : `${count} comments`}
      </button>
      {showComments && <CommentSection postId={post.id} onAdded={() => setCount((n) => n + 1)} />}
    </article>
  );
}