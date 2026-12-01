// Owner: B — run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { postProblem, privacyLabel } from "./postUtils.js";

test("privacyLabel names the three levels, and group posts", () => {
  assert.equal(privacyLabel({ privacy: "public", group_id: null }), "Public");
  assert.equal(privacyLabel({ privacy: "almost_private", group_id: null }), "Followers only");
  assert.equal(privacyLabel({ privacy: "private", group_id: null }), "Selected followers");
  assert.equal(privacyLabel({ privacy: "public", group_id: 4 }), "Group"); // the group rule wins
  assert.equal(privacyLabel({ privacy: "weird" }), "weird"); // unknown values are shown, not hidden
});

test("postProblem: empty, too long, and private without viewers", () => {
  const ok = { content: "hi", privacy: "public", viewers: [] };
  assert.equal(postProblem(ok), "");
  assert.match(postProblem({ ...ok, content: "   " }), /Write something/);
  assert.match(postProblem({ ...ok, content: "a".repeat(5001) }), /at most 5000/);
  assert.equal(postProblem({ ...ok, content: "a".repeat(5000) }), "");
  assert.match(postProblem({ ...ok, privacy: "private" }), /at least one follower/);
  assert.equal(postProblem({ ...ok, privacy: "private", viewers: [3] }), "");
  assert.equal(postProblem({ ...ok, privacy: "almost_private" }), ""); // no viewer list needed
});

test("postProblem counts characters, not bytes (5000 emoji are fine)", () => {
  assert.equal(postProblem({ content: "😀".repeat(5000), privacy: "public", viewers: [] }), "");
  assert.match(postProblem({ content: "😀".repeat(5001), privacy: "public", viewers: [] }), /at most 5000/);
});