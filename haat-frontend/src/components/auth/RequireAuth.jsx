import { Link } from "react-router-dom";
import { Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { PageSpinner } from "../ui/Spinner.jsx";
import EmptyState from "../ui/EmptyState.jsx";

export default function RequireAuth({ adminOnly = false, children }) {
  const { user, isAdmin, initializing, openAuth } = useAuth();

  if (initializing) return <PageSpinner label="Checking your session" />;

  if (!user) {
    return (
      <EmptyState
        icon={Lock}
        title="Log in to continue"
        message="This page is only available when you're logged in."
        action={
          <button type="button" className="btn btn-primary" onClick={() => openAuth("login")}>
            Log in
          </button>
        }
      />
    );
  }

  if (adminOnly && !isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Admin access required"
        message="Your account doesn't have permission to manage the store."
        action={
          <Link to="/" className="btn btn-outline">
            Back to the store
          </Link>
        }
      />
    );
  }

  return children;
}
