import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { productApi } from "../../api/services.js";
import { useToast } from "../../context/ToastContext.jsx";
import useDebounce from "../../hooks/useDebounce.js";
import { formatINR, getErrorMessage, isCanceled, titleCase } from "../../utils/format.js";
import { LOW_STOCK_THRESHOLD } from "../../utils/constants.js";
import Pagination from "../../components/ui/Pagination.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { TableRowsSkeleton } from "../../components/ui/Skeleton.jsx";
import ProductFormModal from "./ProductFormModal.jsx";

const PAGE_SIZE = 10;

export default function ProductsTab() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search.trim());
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ products: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null); // null | "new" | product
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => setPage(1), [debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    productApi
      .list(
        { search: debouncedSearch, page, limit: PAGE_SIZE, sortBy: "createdAt", sortType: "desc" },
        { signal: controller.signal }
      )
      .then((res) => {
        setData({ products: res.data?.products || [], pagination: res.data?.pagination || null });
        setLoading(false);
      })
      .catch((error) => {
        if (isCanceled(error)) return;
        toast.error(getErrorMessage(error, "Couldn't load products."));
        setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, page, reloadKey, toast]);

  const reload = () => setReloadKey((k) => k + 1);

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      const res = await productApi.remove(deleting._id);
      toast.success(res.message || "Product deleted");
      setDeleting(null);
      if (data.products.length === 1 && page > 1) setPage((p) => p - 1);
      else reload();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't delete the product."));
    } finally {
      setDeleteBusy(false);
    }
  };

  const { pagination } = data;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="input pl-9"
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> New product
        </button>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-paper text-left text-xs text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 text-right font-semibold">Price</th>
              <th className="px-4 py-3 text-right font-semibold">Stock</th>
              <th className="px-4 py-3 text-right font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={6} cols={5} />
            ) : data.products.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-ink-soft">
                  {debouncedSearch ? `No products match “${debouncedSearch}”.` : "No products yet. Create your first one."}
                </td>
              </tr>
            ) : (
              data.products.map((product) => (
                <tr key={product._id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-paper">
                        {product.mainImage ? (
                          <img src={product.mainImage} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <ImageOff className="m-auto mt-3 h-4 w-4 text-ink-faint" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link to={`/product/${product._id}`} className="line-clamp-1 font-semibold hover:underline">
                          {product.name}
                        </Link>
                        <p className="text-xs text-ink-faint">
                          {1 + (product.subImages?.length || 0)} image{product.subImages?.length ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {product.category?.name ? titleCase(product.category.name) : <span className="text-chili">None</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{formatINR(product.price)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        product.stock <= 0
                          ? "bg-chili-soft text-chili"
                          : product.stock <= LOW_STOCK_THRESHOLD
                            ? "bg-marigold-soft text-marigold-dark"
                            : "bg-leaf-soft text-leaf"
                      }`}
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button type="button" className="icon-btn" onClick={() => setEditing(product)} aria-label={`Edit ${product.name}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" className="icon-btn hover:text-chili" onClick={() => setDeleting(product)} aria-label={`Delete ${product.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-ink-soft">{pagination.totalProducts} products in total</p>
          <Pagination currentPage={pagination.currentPage} totalPages={pagination.totalPages} onPageChange={setPage} disabled={loading} />
        </div>
      )}

      <ProductFormModal
        open={editing !== null}
        product={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this product?"
        message={
          <>
            <strong className="text-ink">{deleting?.name}</strong> and its images will be permanently removed. Customers who have it in their cart will lose it.
          </>
        }
        confirmLabel="Delete product"
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
