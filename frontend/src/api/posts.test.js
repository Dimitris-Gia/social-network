// Owner: B — run with: node --test
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import * as postsApi from "./posts.js";

let calls;
beforeEach(() => {
  calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, ...opts });
    return { status: 200, ok: true, json: async () => ({ ok: true }) };
  };
});

test("feed and user posts: paging goes into the query string, nothing when not given", async () => {
  await postsApi.getFeed();
  await postsApi.getFeed({ before: 12, limit: 5 });
  await postsApi.getUserPosts(7, { before: 3 });
  assert.deepEqual(calls.map((c) => c.url), [
    "/api/posts/feed",
    "/api/posts/feed?before=12&limit=5",
    "/api/users/7/posts?before=3",
  ]);
  assert.ok(calls.every((c) => c.method === "GET" && c.credentials === "include"));
});

test("getPost and getComments use the post id in the path", async () => {
  await postsApi.getPost(4);
  await postsApi.getComments(4);
  assert.deepEqual(calls.map((c) => c.url), ["/api/posts/4", "/api/posts/4/comments"]);
});

test("createPost sends multipart form data with the field names the server reads", async () => {
  const file = new File(["x"], "a.png", { type: "image/png" });
  await postsApi.createPost({ content: "hi", privacy: "private", allowedViewers: [4, 9, 12], image: file });
  const [call] = calls;
  assert.equal(call.method, "POST");
  assert.equal(call.url, "/api/posts");
  assert.ok(call.body instanceof FormData);
  assert.equal(call.headers, undefined); // the browser sets the multipart boundary itself
  assert.equal(call.body.get("content"), "hi");
  assert.equal(call.body.get("privacy"), "private");
  assert.equal(call.body.get("allowed_viewers"), "4,9,12");
  assert.equal(call.body.get("image").name, "a.png");
});

test("createPost: viewers are only sent for private posts; privacy defaults to public; no image field when none", async () => {
  await postsApi.createPost({ content: "hi", allowedViewers: [1, 2] });
  const form = calls[0].body;
  assert.equal(form.get("privacy"), "public");
  assert.equal(form.get("allowed_viewers"), null);
  assert.equal(form.get("image"), null);
});

test("createComment posts the text and the optional image to the post's comments", async () => {
  const file = new File(["x"], "c.gif", { type: "image/gif" });
  await postsApi.createComment(4, { content: "nice", image: file });
  const [call] = calls;
  assert.equal(call.url, "/api/posts/4/comments");
  assert.equal(call.method, "POST");
  assert.equal(call.body.get("content"), "nice");
  assert.equal(call.body.get("image").name, "c.gif");

  await postsApi.createComment(4, { content: "plain" });
  assert.equal(calls[1].body.get("image"), null);
});

test("a failed request throws the server's message", async () => {
  globalThis.fetch = async () => ({ status: 404, ok: false, json: async () => ({ error: "post not found" }) });
  await assert.rejects(postsApi.getPost(99), { message: "post not found" });
});

test("createGroupPost posts text and optional image to the group's posts, with no privacy field", async () => {
  const file = new File(["x"], "g.jpg", { type: "image/jpeg" });
  await postsApi.createGroupPost(3, { content: "hello group", image: file });
  const [call] = calls;
  assert.equal(call.url, "/api/groups/3/posts");
  assert.equal(call.method, "POST");
  assert.equal(call.body.get("content"), "hello group");
  assert.equal(call.body.get("image").name, "g.jpg");
  assert.equal(call.body.get("privacy"), null);
});