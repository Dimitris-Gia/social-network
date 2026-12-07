// Owner: B — 404 (built by A on the shared ErrorPage)
//
// App.jsx renders this for path="*", i.e. any URL no other route matched.
// It sits OUTSIDE ProtectedRoute on purpose: a logged-out visitor with a
// bad link gets a 404 too, not a confusing redirect to /login. It shows no
// user data, so there is nothing to protect.
//
// Why it works on refresh / pasted links: Caddy's `try_files {path}
// /index.html` (and Vite in dev) send index.html for every unknown path,
// then React Router decides it matches nothing and shows this page.
import { useLocation } from "react-router-dom";
import ErrorPage from "../components/common/ErrorPage.jsx";

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <ErrorPage
      status={404}
      title="Page not found"
      // pathname comes from the URL bar, i.e. from whoever wrote the link.
      // It's safe because React renders it as text, not HTML.
      message={`There is no page at ${pathname}.`}
    />
  );
}
