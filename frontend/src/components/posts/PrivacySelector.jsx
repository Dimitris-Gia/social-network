// Owner: B — public / almost private / private + follower checklist
// Presentational: PostComposer owns the state and loads the followers.
//   followers: null while loading, otherwise an array of user summaries
import { useId } from "react";
import Avatar, { displayName } from "../common/Avatar.jsx";
import "./posts.css";

const OPTIONS = [
  { value: "public", label: "Public", hint: "Everyone" },
  { value: "almost_private", label: "Followers only", hint: "Only people who follow you" },
  { value: "private", label: "Selected followers", hint: "Only the followers you choose" },
];

export default function PrivacySelector({
  privacy,
  onPrivacyChange,
  viewers,
  onViewersChange,
  followers,
  followersError = "",
}) {
  const groupName = useId(); // so two selectors on one page do not share their radios

  function toggleViewer(id) {
    onViewersChange(viewers.includes(id) ? viewers.filter((v) => v !== id) : [...viewers, id]);
  }

  return (
    <fieldset className="privacy-selector">
      <legend>Who can see this post?</legend>
      {OPTIONS.map((o) => (
        <label key={o.value} className="privacy-option">
          <input
            type="radio"
            name={groupName}
            value={o.value}
            checked={privacy === o.value}
            onChange={() => onPrivacyChange(o.value)}
          />{" "}
          <span>{o.label}</span> <small className="post-muted">{o.hint}</small>
        </label>
      ))}

      {privacy === "private" && (
        <div className="privacy-viewers">
          {followersError ? (
            <p className="form-error" role="alert">{followersError}</p>
          ) : followers === null ? (
            <p className="post-muted">Loading your followers…</p>
          ) : followers.length === 0 ? (
            <p className="post-muted">You have no followers yet, so nobody could see a private post.</p>
          ) : (
            <ul className="viewer-list" aria-label="Followers who can see this post">
              {followers.map((f) => (
                <li key={f.id}>
                  <label className="viewer-option">
                    <input type="checkbox" checked={viewers.includes(f.id)} onChange={() => toggleViewer(f.id)} />
                    <Avatar user={f} size={24} />
                    <span>{displayName(f)}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </fieldset>
  );
}