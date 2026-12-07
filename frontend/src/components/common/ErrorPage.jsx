// Owner: A — one error screen reused for every "something went wrong" case:
//   - NotFoundPage (unknown URL, the "*" route in App.jsx)
//   - ProfilePage when GET /api/users/{id} answers 404
//   - ErrorBoundary when a page throws while rendering
//
// It renders INSIDE <main>, under the Navbar, so the notification bell and
// logout stay visible even on an error (audit: notifications on every page).
//
// Security: every prop is rendered as plain text, so React escapes it. Even
// if a message came from the server or the URL, it cannot inject HTML. Never
// switch this to dangerouslySetInnerHTML.
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";

export default function ErrorPage({
  status,                     // e.g. 404, 500; optional
  title = "Something went wrong",
  message = "",
  onRetry,                    // optional: shows a "Try again" button
}) {
  const { user } = useAuth();
  const navigate = useNavigate();

  // "Home" depends on who is looking: the feed is behind ProtectedRoute,
  // so a logged-out visitor would just be bounced to /login anyway.
  const home = user ? { to: "/", label: "Go to your feed" } : { to: "/login", label: "Log in" };

  // window.history.length is 1 when the error page is the first page opened
  // in this tab (someone pasted a bad link). Then there is nothing to go back
  // to, so we hide the button instead of showing one that does nothing.
  const canGoBack = window.history.length > 1;

  return (
    <section className="error-page" role="alert">
      {status && <p className="error-page-status">{status}</p>}
      <h1>{title}</h1>
      {message && <p className="error-page-message">{message}</p>}

      <div className="error-page-actions">
        {onRetry && (
          <button type="button" onClick={onRetry}>Try again</button>
        )}
        {canGoBack && (
          <button type="button" onClick={() => navigate(-1)}>Go back</button>
        )}
        <Link to={home.to} className="error-page-home">{home.label}</Link>
      </div>
    </section>
  );
}
