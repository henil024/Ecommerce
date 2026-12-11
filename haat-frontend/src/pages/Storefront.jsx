import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PackageSearch, SlidersHorizontal, X } from "lucide-react";
import { productApi } from "../api/services.js";
import { useCategories } from "../context/CategoryContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage, isCanceled, titleCase } from "../utils/format.js";
import { PRODUCTS_PER_PAGE, SORT_OPTIONS } from "../utils/constants.js";
import ProductCard from "../components/products/ProductCard.jsx";
import FilterPanel from "../components/products/FilterPanel.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import { ProductCardSkeleton } from "../components/ui/Skeleton.jsx";

const FILTER_KEYS = ["search", "category", "minPrice", "maxPrice", "sort"];

function Hero({ totalProducts, categoryCount }) {
  return (
    <section className="border-b border-line bg-white">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr] md:items-end md:py-14">
        <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
          The market down the road, now open all night.
        </h1>
        <div className="space-y-4 md:pb-2">
          <p className="max-w-md text-base leading-relaxed text-ink-soft">
            {totalProducts > 0
              ? `${totalProducts} products across ${categoryCount} ${categoryCount === 1 ? "category" : "categories"}, priced in rupees and delivered to your door. Pay online or in cash when it arrives.`
              : "Everyday essentials, priced in rupees and delivered to your door. Pay online or in cash when it arrives."}
          </p>
          <a href="#catalogue" className="btn btn-primary">
            Start shopping
          </a>
        </div>
      </div>
    </section>
  );
}

export default function Storefront() {
  const [params, setParams] = useSearchParams();
  const { categories } = useCategories();
  const toast = useToast();
  const [data, setData] = useState({ products: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [catalogueSize, setCatalogueSize] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const values = {
    search: params.get("search") || "",
    category: params.get("category") || "",
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    sort: params.get("sort") || "newest",
    page: Math.max(1, Number(params.get("page")) || 1),
  };
  const hasFilters = FILTER_KEYS.some((key) => key !== "sort" && values[key]) || values.sort !== "newest";
  const showHero = !hasFilters && values.page === 1;
  const queryKey = params.toString();

  useEffect(() => {
    const controller = new AbortController();
    const sort = SORT_OPTIONS.find((o) => o.value === values.sort) || SORT_OPTIONS[0];
    setLoading(true);
    setError(null);
    productApi
      .list(
        {
          search: values.search,
          category: values.category,
          minPrice: values.minPrice,
          maxPrice: values.maxPrice,
          page: values.page,
          limit: PRODUCTS_PER_PAGE,
          sortBy: sort.sortBy,
          sortType: sort.sortType,
        },
        { signal: controller.signal }
      )
      .then((res) => {
        setData({ products: res.data?.products || [], pagination: res.data?.pagination || null });
        if (!hasFilters && res.data?.pagination) setCatalogueSize(res.data.pagination.totalProducts);
        setLoading(false);
      })
      .catch((err) => {
        if (isCanceled(err)) return;
        setError(err);
        toast.error(getErrorMessage(err, "Couldn't load products."));
        setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, reloadKey]);

  const updateParams = (patch, { resetPage = true } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === "" || value === undefined || value === null) next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage) next.delete("page");
    setParams(next);
  };

  const clearFilters = () => setParams(new URLSearchParams());

  const goToPage = (page) => {
    updateParams({ page: page > 1 ? page : "" }, { resetPage: false });
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const activeCategory = useMemo(
    () => categories.find((c) => c._id === values.category),
    [categories, values.category]
  );

  const chips = [
    values.search && { key: "search", label: `“${values.search}”` },
    activeCategory && { key: "category", label: titleCase(activeCategory.name) },
    values.minPrice && { key: "minPrice", label: `From ₹${values.minPrice}` },
    values.maxPrice && { key: "maxPrice", label: `Up to ₹${values.maxPrice}` },
  ].filter(Boolean);

  const { pagination } = data;
  const heading = activeCategory
    ? titleCase(activeCategory.name)
    : values.search
      ? "Search results"
      : "All products";

  return (
    <>
      {showHero && <Hero totalProducts={catalogueSize} categoryCount={categories.length} />}

      <section id="catalogue" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">{heading}</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {loading && !pagination
                ? "Loading products"
                : `${pagination?.totalProducts ?? 0} ${pagination?.totalProducts === 1 ? "product" : "products"}`}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline lg:hidden"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {filtersOpen ? "Hide filters" : "Filters"}
          </button>
        </div>

        {chips.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateParams({ [chip.key]: "" })}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-sm hover:border-ink"
                aria-label={`Remove filter ${chip.label}`}
              >
                {chip.label}
                <X className="h-3.5 w-3.5 text-ink-faint" />
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className={`${filtersOpen ? "block" : "hidden"} lg:block`}>
            <div className="panel p-5 lg:sticky lg:top-36">
              <FilterPanel values={values} onChange={updateParams} onClear={clearFilters} hasFilters={hasFilters} />
            </div>
          </aside>

          <div>
            {loading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : error ? (
              <EmptyState
                icon={PackageSearch}
                title="Products didn't load"
                message={getErrorMessage(error)}
                action={
                  <button type="button" className="btn btn-primary" onClick={() => setReloadKey((k) => k + 1)}>
                    Try again
                  </button>
                }
              />
            ) : data.products.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="No products match"
                message={hasFilters ? "Try a different search or remove a filter." : "Products added by the store will appear here."}
                action={
                  hasFilters && (
                    <button type="button" className="btn btn-primary" onClick={clearFilters}>
                      Clear filters
                    </button>
                  )
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
                {data.products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            )}

            {pagination && pagination.totalPages > 1 && (
              <div className="mt-10 flex flex-col items-center gap-2">
                <Pagination
                  currentPage={pagination.currentPage}
                  totalPages={pagination.totalPages}
                  onPageChange={goToPage}
                  disabled={loading}
                />
                <p className="text-xs text-ink-faint">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
