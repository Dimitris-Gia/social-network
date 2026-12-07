// Owner: B — text, image, PrivacySelector; takes optional groupId
//
//   <PostComposer onCreated={(post) => ...} />               a normal post (privacy choice)
//   <PostComposer groupId={3} onCreated={(post) => ...} />   a group post (C): no privacy choice,
//                                                            sent to POST /api/groups/3/posts
import { useEffect, useState } from "react";
import * as postsApi from "../../api/posts.js";
import * as usersApi from "../../api/users.js";
import useAuth from "../../hooks/useAuth.js";
import ImageInput from "../common/ImageInput.jsx";
import PrivacySelector from "./PrivacySelector.jsx";
import { MAX_POST_LENGTH, postProblem } from "./postUtils.js";

export default function PostComposer({ groupId = null, onCreated }) {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [viewers, setViewers] = useState([]); // follower IDs, only used for "private"
  const [image, setImage] = useState(null);
  const [imageKey, setImageKey] = useState(0); // changing it empties the file input
  const [followers, setFollowers] = useState(null); // loaded when "private" is first chosen
  const [followersError, setFollowersError] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // The image and privacy controls stay hidden until the user focuses the text field,
  // and hide again after a successful post.
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (groupId || privacy !== "private" || followers !== null) return undefined;
    let ignore = false;
    usersApi
      .getFollowers(user.id)
      .then((list) => !ignore && setFollowers(list))
      .catch((err) => !ignore && setFollowersError(err.message));
    return () => {
      ignore = true;
    };
  }, [groupId, privacy, followers, user.id]);

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const problem = postProblem({ content, privacy: groupId ? "public" : privacy, viewers });
    if (problem) {
      setError(problem);
      return;
    }

    setSending(true);
    setError("");
    try {
      const post = groupId
        ? await postsApi.createGroupPost(groupId, { content, image })
        : await postsApi.createPost({ content, privacy, allowedViewers: viewers, image });
      setContent("");
      setPrivacy("public");
      setViewers([]);
      setImage(null);
      setImageKey((k) => k + 1);
      setExpanded(false);
      onCreated?.(post);
    } catch (err) {
      setError(err.message); // what the user typed stays
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="post-composer" onSubmit={submit}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onFocus={() => setExpanded(true)}
        maxLength={MAX_POST_LENGTH}
        rows={3}
        placeholder="What's on your mind?"
        aria-label="Post"
      />
      {expanded && (
        <>
          <ImageInput key={imageKey} label="Image (optional)" name="image" file={image} onChange={setImage} />
          {!groupId && (
            <PrivacySelector
              privacy={privacy}
              onPrivacyChange={setPrivacy}
              viewers={viewers}
              onViewersChange={setViewers}
              followers={followers}
              followersError={followersError}
            />
          )}
        </>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" disabled={sending}>{sending ? "Posting…" : "Post"}</button>
    </form>
  );
}