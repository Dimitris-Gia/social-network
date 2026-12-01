// Owner: B — small pure helpers for the post UI (tested in postUtils.test.js)

export const MAX_POST_LENGTH = 5000; // same limits as the server (API.md)
export const MAX_COMMENT_LENGTH = 2000;

// Text for the little label on a post.
export function privacyLabel(post) {
  if (post.group_id) return "Group";
  const labels = { public: "Public", almost_private: "Followers only", private: "Selected followers" };
  return labels[post.privacy] ?? post.privacy;
}

export function formatPostTime(iso) {
  return new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

// Why a post can not be sent yet, or "" if it can. The server checks all of
// this again; this is only for a quick, friendly message.
export function postProblem({ content, privacy, viewers }) {
  const length = Array.from(content.trim()).length; // characters, an emoji counts as one
  if (length === 0) return "Write something first.";
  if (length > MAX_POST_LENGTH) return `A post can have at most ${MAX_POST_LENGTH} characters.`;
  if (privacy === "private" && viewers.length === 0) {
    return "Choose at least one follower who can see this post.";
  }
  return "";
}