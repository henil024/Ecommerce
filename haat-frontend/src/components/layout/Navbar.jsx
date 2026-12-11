import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search, ShoppingBag, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import UserMenu from "./UserMenu.jsx";
import CategoryPills from "./CategoryPills.jsx";

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-baseline gap-0.5 font-display text-2xl font-extrabold tracking-tight text-ink">
      Shopora
      <span className="inline-block h-2 w-2 rounded-full bg-marigold" aria-hidden="true" />
    </Link>
  );
}

function SearchBox({ className = "" }) {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const onStorefront = location.pathname === "/";
  const urlSearch = onStorefront ? params.get("search") || "" : "";
  const [term, setTerm] = useState(urlSearch);
  const typingRef = useRef(false);

  // Keep the input in sync when the URL changes elsewhere (e.g. "Clear filters").
  useEffect(() => {
    if (!typingRef.current) {
      setTerm((prev) => (prev.trim() === urlSearch ? prev : urlSearch));
    }
  }, [urlSearch]);

  // Live search: push the term into the storefront URL after a short pause.
  useEffect(() => {
    if (!typingRef.current) return undefined;
    const timer = setTimeout(() => {
      typingRef.current = false;
      const next = new URLSearchParams(onStorefront ? params : undefined);
      const value = term.trim();
      if (value) next.set("search", value);
      else next.delete("search");
      next.delete("page");
      const query = next.toString();
      navigate({ pathname: "/", search: query ? `?${query}` : "" }, { replace: onStorefront });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const update = (value) => {
    typingRef.current = true;
    setTerm(value);
  };

  return (
    <form
      role="search"
      className={`relative ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        update(term);
      }}
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
      <input
        type="search"
        value={term}
        onChange={(event) => update(event.target.value)}
        placeholder="Search products"
        aria-label="Search products"
        className="h-10 w-full rounded-full border border-line bg-paper pl-10 pr-9 text-sm placeholder:text-ink-faint focus:border-ink focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {term && (
        <button
          type="button"
          onClick={() => update("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-faint hover:text-ink"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}

export default function Navbar() {
  const { user, initializing, openAuth } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const location = useLocation();
  const showPills = location.pathname === "/" || location.pathname.startsWith("/product");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <SearchBox className="hidden flex-1 md:block md:max-w-xl" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => (user ? openDrawer() : openAuth("login"))}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-paper"
            aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`}
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-[11px] font-bold text-ink ring-2 ring-white">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </button>
          {initializing ? (
            <div className="h-9 w-9 animate-pulse rounded-full bg-line" aria-hidden="true" />
          ) : user ? (
            <UserMenu />
          ) : (
            <>
              <button type="button" className="btn btn-ghost hidden sm:inline-flex" onClick={() => openAuth("login")}>
                Log in
              </button>
              <button type="button" className="btn btn-primary" onClick={() => openAuth("register")}>
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 md:hidden">
        <SearchBox />
      </div>
      {showPills && <CategoryPills />}
    </header>
  );
}
