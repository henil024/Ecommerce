import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, Package } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { initials } from "../../utils/format.js";

export function Avatar({ user, size = "h-9 w-9" }) {
  const [broken, setBroken] = useState(false);
  if (user?.avatar && !broken) {
    return (
      <img
        src={user.avatar}
        alt=""
        onError={() => setBroken(true)}
        className={`${size} rounded-full object-cover ring-1 ring-line`}
      />
    );
  }
  return (
    <span className={`${size} flex items-center justify-center rounded-full bg-ink text-xs font-bold text-white`}>
      {initials(user?.fullName)}
    </span>
  );
}

export default function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-paper";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1 rounded-full p-0.5 pr-1.5 hover:bg-paper"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar user={user} />
        <ChevronDown className={`h-4 w-4 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 animate-pop-in rounded-xl border border-line bg-white p-2 shadow-lg"
        >
          <div className="flex items-center gap-3 px-3 pb-3 pt-2">
            <Avatar user={user} size="h-10 w-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.fullName}</p>
              <p className="truncate text-xs text-ink-soft">{user.email}</p>
            </div>
          </div>
          <div className="border-t border-line pt-2">
            <Link to="/orders" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              <Package className="h-4 w-4 text-ink-soft" /> My orders
            </Link>
            {isAdmin && (
              <Link to="/admin" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
                <LayoutDashboard className="h-4 w-4 text-ink-soft" /> Admin dashboard
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              className={`${itemClass} text-chili`}
              onClick={() => {
                setOpen(false);
                logout();
              }}
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
