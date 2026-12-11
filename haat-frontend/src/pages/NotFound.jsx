import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import EmptyState from "../components/ui/EmptyState.jsx";

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="This page doesn't exist"
      message="The link may be broken or the page was moved."
      action={<Link to="/" className="btn btn-primary">Go to the store</Link>}
    />
  );
}
