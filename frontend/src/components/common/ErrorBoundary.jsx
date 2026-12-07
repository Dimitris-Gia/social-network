// Owner: A — catches a crash in any page so the app shows an error screen
// instead of going blank.
//
// Why a class: React only lets class components catch render errors
// (getDerivedStateFromError / componentDidCatch). There is no hook for it.
// This is the only class component in the project.
//
// What it catches: errors thrown while RENDERING a page (e.g. reading
// `post.author.first_name` when author is undefined). It does NOT catch
// errors in event handlers or in fetch().catch(): pages already show those
// themselves with their own `error` state.
//
// Used in App.jsx around <Routes>, so the Navbar (outside it) keeps working.
import { Component } from "react";
import ErrorPage from "./ErrorPage.jsx";

export default class ErrorBoundary extends Component {
  state = { error: null };

  // Called during render when a child throws: switch to the error screen.
  static getDerivedStateFromError(error) {
    return { error };
  }

  // Called after, for side effects: log it so we can debug from the console.
  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  // App.jsx passes the current path as resetKey. When the user clicks a
  // navbar link, the path changes and we clear the error, otherwise the
  // error screen would stay up on every page after one crash.
  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      // We don't show error.message: it's a developer message (stack-like
      // text about variables), useless to the user and it can reveal code
      // details. It's in the console instead.
      return (
        <ErrorPage
          title="This page crashed"
          message="Something unexpected happened while showing this page."
          onRetry={() => this.setState({ error: null })}
        />
      );
    }
    return this.props.children;
  }
}
