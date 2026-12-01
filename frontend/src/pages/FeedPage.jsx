// Owner: B — feed
// Newest first. "Load more" asks for posts older than the last one we have
// (?before=<id>), so a post created meanwhile can never shift the pages.
import { useCallback, useEffect, useState } from "react";
import * as postsApi from "../api/posts.js";
import PostCard from "../components/posts/PostCard.jsx";
import PostComposer from "../components/posts/PostComposer.jsx";
import "../components/posts/posts.css";

export default function FeedPage() {
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (before) => {
    setLoading(true);
    setError("");
    try {
      const page = await postsApi.getFeed({ before });
      setPosts((current) => (before ? [...current, ...page.posts] : page.posts));
      setHasMore(page.has_more);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="feed-page">
      <h1>Feed</h1>
      <PostComposer onCreated={(post) => setPosts((current) => [post, ...current])} />

      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && posts.length === 0 && (
        <p className="post-muted">Nothing here yet. Write the first post, or follow some people.</p>
      )}

      <div className="feed-posts">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {loading && <p className="post-muted">Loading…</p>}
      {hasMore && !loading && (
        <button type="button" onClick={() => load(posts[posts.length - 1].id)}>Load more</button>
      )}
    </section>
  );
}