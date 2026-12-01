// Owner: B — run with: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { displayName, mergeMessages, insertAtCursor, previewText } from "./chatUtils.js";

test("displayName: nickname if set, else first and last name", () => {
  assert.equal(displayName({ nickname: "ada", first_name: "Ada", last_name: "L" }), "ada");
  assert.equal(displayName({ nickname: null, first_name: "Ada", last_name: "Lovelace" }), "Ada Lovelace");
  assert.equal(displayName({ nickname: "", first_name: "Ada", last_name: "Lovelace" }), "Ada Lovelace");
});

test("mergeMessages removes duplicates and sorts oldest first", () => {
  const a = [{ id: 3, content: "c" }, { id: 1, content: "a" }];
  const b = [{ id: 2, content: "b" }, { id: 3, content: "c again" }];
  assert.deepEqual(mergeMessages(a, b).map((m) => m.id), [1, 2, 3]);
  assert.equal(mergeMessages(a, b)[2].content, "c again"); // the newer copy wins
  assert.deepEqual(mergeMessages([], []), []);
});

test("mergeMessages does not change its inputs", () => {
  const a = [{ id: 2 }];
  mergeMessages(a, [{ id: 1 }]);
  assert.deepEqual(a, [{ id: 2 }]);
});

test("insertAtCursor puts the emoji at the cursor and replaces a selection", () => {
  assert.deepEqual(insertAtCursor("hello", 2, 2, "😀"), { text: "he😀llo", caret: 4 });
  assert.deepEqual(insertAtCursor("hello", 1, 4, "😀"), { text: "h😀o", caret: 3 });
  assert.deepEqual(insertAtCursor("hi", null, null, "😀"), { text: "hi😀", caret: 4 });
  assert.deepEqual(insertAtCursor("", 0, 0, "😀"), { text: "😀", caret: 2 });
});

test("previewText: You-prefix, one line, cut by characters (not in the middle of an emoji)", () => {
  assert.equal(previewText(null, 1), "");
  assert.equal(previewText({ sender_id: 1, content: "hi" }, 1), "You: hi");
  assert.equal(previewText({ sender_id: 2, content: "hi\n\nthere" }, 1), "hi there");
  const long = "😀".repeat(50);
  assert.equal(previewText({ sender_id: 2, content: long }, 1, 10), "😀".repeat(10) + "…");
  assert.equal(previewText({ sender_id: 2, content: "😀".repeat(10) }, 1, 10), "😀".repeat(10)); // fits: no dots
});