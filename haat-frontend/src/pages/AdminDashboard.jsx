import { useSearchParams } from "react-router-dom";
import { ClipboardList, Package, Tags } from "lucide-react";
import ProductsTab from "./admin/ProductsTab.jsx";
import CategoriesTab from "./admin/CategoriesTab.jsx";
import OrdersTab from "./admin/OrdersTab.jsx";

const TABS = [
  { id: "products", label: "Products", icon: Package, component: ProductsTab },
  { id: "categories", label: "Categories", icon: Tags, component: CategoriesTab },
  { id: "orders", label: "Orders", icon: ClipboardList, component: OrdersTab },
];

export default function AdminDashboard() {
  const [params, setParams] = useSearchParams();
  const activeId = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "products";
  const Active = TABS.find((t) => t.id === activeId).component;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold">Store admin</h1>
      <p className="mt-1 text-sm text-ink-soft">Manage your catalogue and fulfil customer orders.</p>

      <div role="tablist" aria-label="Admin sections" className="mt-6 flex gap-1 border-b border-line">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={id === activeId}
            onClick={() => setParams({ tab: id })}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              id === activeId ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-6">
        <Active />
      </div>
    </div>
  );
}
