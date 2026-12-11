import { Loader2 } from "lucide-react";

export default function Spinner({ className = "h-4 w-4", label }) {
  return (
    <>
      <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />
      {label && <span className="sr-only">{label}</span>}
    </>
  );
}

export function PageSpinner({ label = "Loading" }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-ink-soft">
      <Spinner className="h-6 w-6" label={label} />
    </div>
  );
}
