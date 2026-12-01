// Owner: B — posts + comments (endpoints are described in docs/API.md, section B)
import { request } from "./client.js";

function pageQuery({ before, limit } = {}) {
  const params = new URLSearchParams();
  if (before) params.set("before", before);
  if (limit) params.set("limit", limit);
  const query = params.toString();
  return query ? `?${query}` : "";
}

// { posts: [...newest first], has_more }. `before` is a post ID: only older posts.
export const getFeed = (opts) => request(`/api/posts/feed${pageQuery(opts)}`);

// Same shape, for one user's profile. 403 if the profile is private and you do not follow it.
export const getUserPosts = (userId, opts) => request(`/api/users/${userId}/posts${pageQuery(opts)}`);

// One Post. 404 if it does not exist OR you may not see it (the server does not say which).
export const getPost = (postId) => request(`/api/posts/${postId}`);

// Posts and comments are sent as multipart/form-data because they can carry an image.
// (request() leaves the Content-Type to the browser for FormData, which adds the boundary.)
function toForm(fields, image) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) form.append(name, value);
  }
  if (image) form.append("image", image);
  return form;
}

// privacy: "public" | "almost_private" | "private"
// allowedViewers: array of user IDs, only used (and required) for "private"
// image: a File or null
export function createPost({ content, privacy = "public", allowedViewers = [], image = null }) {
  return request("/api/posts", {
    method: "POST",
    body: toForm(
      {
        content,
        privacy,
        allowed_viewers: privacy === "private" ? allowedViewers.join(",") : undefined,
      },
      image
    ),
  });
}

// { comments: [...oldest first] }. 404 if you may not see the post.
export const getComments = (postId) => request(`/api/posts/${postId}/comments`);

// Returns the new comment.
export const createComment = (postId, { content, image = null }) =>
  request(`/api/posts/${postId}/comments`, { method: "POST", body: toForm({ content }, image) });

// C's group posts (API.md, section C): same form as a post, no privacy field.
// Only confirmed members may post (403 otherwise). Returns the new Post.
export const createGroupPost = (groupId, { content, image = null }) =>
  request(`/api/groups/${groupId}/posts`, { method: "POST", body: toForm({ content }, image) });