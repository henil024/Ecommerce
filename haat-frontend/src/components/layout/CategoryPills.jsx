import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useCategories } from "../../context/CategoryContext.jsx";
import { titleCase } from "../../utils/format.js";

export default function CategoryPills() {
  const { categories, loading } = useCategories();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const onStorefront = location.pathname === "/";
  const active = onStorefront ? params.get("category") || "" : null;

  const select = (categoryId) => {
    const next = new URLSearchParams(onStorefront ? params : undefined);
    if (categoryId) next.set("category", categoryId);
    else next.delete("category");
    next.delete("page");
    const query = next.toString();
    navigate({ pathname: "/", search: query ? `?${query}` : "" });
  };

  const pill = (isActive) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      isActive ? "bg-ink text-white" : "bg-paper text-ink-soft hover:bg-line hover:text-ink"
    }`;

  return (
    <div className="border-t border-line/60">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
        <button type="button" className={pill(active === "")} onClick={() => select("")}>
          All products
        </button>
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="h-8 w-20 shrink-0 animate-pulse rounded-full bg-paper" />
            ))
          : categories.map((category) => (
              <button
                key={category._id}
                type="button"
                className={pill(active === category._id)}
                onClick={() => select(category._id)}
              >
                {titleCase(category.name)}
              </button>
            ))}
      </div>
    </div>
  );
}
