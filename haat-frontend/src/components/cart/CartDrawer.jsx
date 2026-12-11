import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ImageOff, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "../../context/CartContext.jsx";
import { formatINR } from "../../utils/format.js";
import { Skeleton } from "../ui/Skeleton.jsx";
import Spinner from "../ui/Spinner.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";

function CartLine({ item }) {
  const { increment, decrement, removeItem, isPending, closeDrawer } = useCart();
  const { product, quantity } = item;
  const busy = isPending(product._id);
  const overStock = quantity > product.stock;

  return (
    <li className="flex gap-3 py-4">
      <Link
        to={`/product/${product._id}`}
        onClick={closeDrawer}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-paper"
      >
        {product.mainImage ? (
          <img src={product.mainImage} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-faint">
            <ImageOff className="h-5 w-5" />
          </div>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/product/${product._id}`}
            onClick={closeDrawer}
            className="line-clamp-2 text-sm font-semibold leading-snug hover:underline"
          >
            {product.name}
          </Link>
          <button
            type="button"
            className="icon-btn -mr-2 -mt-1 h-8 w-8 hover:text-chili"
            onClick={() => removeItem(item)}
            disabled={busy}
            aria-label={`Remove ${product.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-ink-soft">{formatINR(product.price)} each</p>
        {overStock && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-chili">
            <AlertTriangle className="h-3.5 w-3.5" />
            {product.stock === 0 ? "Now out of stock — remove to check out" : `Only ${product.stock} left — reduce quantity`}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center rounded-full border border-line">
            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => decrement(item)}
              disabled={busy}
              aria-label={quantity === 1 ? `Remove ${product.name}` : "Decrease quantity"}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="flex w-8 justify-center text-sm font-semibold tabular-nums">
              {busy ? <Spinner className="h-3.5 w-3.5" /> : quantity}
            </span>
            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => increment(item)}
              disabled={busy || quantity >= product.stock}
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="font-semibold tabular-nums">{formatINR(product.price * quantity)}</p>
        </div>
      </div>
    </li>
  );
}

export default function CartDrawer() {
  const { cart, itemCount, loading, drawerOpen, closeDrawer, clearCart, isPending, openCheckout } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  const panelRef = useRef(null);
  const closeRef = useRef(closeDrawer);
  const confirmRef = useRef(confirmClear);
  closeRef.current = closeDrawer;
  confirmRef.current = confirmClear;

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (event) => event.key === "Escape" && !confirmRef.current && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  if (!drawerOpen) return null;

  const hasStockProblem = cart.items.some((item) => item.quantity > item.product.stock);
  const clearing = isPending("__clear__");

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade-in bg-ink/50" onClick={closeDrawer} aria-hidden="true" />
      <aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-in-right flex-col bg-white shadow-2xl outline-none"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-xl font-bold">
            Your cart <span className="font-sans text-base font-medium text-ink-soft">({itemCount})</span>
          </h2>
          <button type="button" onClick={closeDrawer} className="icon-btn" aria-label="Close cart">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5">
          {loading && cart.items.length === 0 ? (
            <div className="space-y-4 py-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-20 w-20 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-8 w-28 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : cart.items.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              message="Add products to see them here."
              action={
                <Link to="/" onClick={closeDrawer} className="btn btn-primary">
                  Browse products
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {cart.items.map((item) => (
                <CartLine key={item.product._id} item={item} />
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <footer className="space-y-3 border-t border-line px-5 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-ink-soft">Subtotal</span>
              <span className="font-display text-2xl font-bold tabular-nums">{formatINR(cart.cartTotal)}</span>
            </div>
            <p className="text-xs text-ink-faint">Shipping details are added at checkout.</p>
            <button
              type="button"
              className="btn btn-accent w-full py-3 text-base"
              onClick={openCheckout}
              disabled={hasStockProblem || clearing}
            >
              Check out
            </button>
            {hasStockProblem && (
              <p className="text-center text-xs text-chili">Fix the highlighted quantities to check out.</p>
            )}
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => setConfirmClear(true)}
              disabled={clearing}
            >
              {clearing && <Spinner />}
              Clear cart
            </button>
          </footer>
        )}
      </aside>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        message={`This removes all ${itemCount} item${itemCount === 1 ? "" : "s"} from your cart.`}
        confirmLabel="Clear cart"
        loading={clearing}
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => {
          await clearCart();
          setConfirmClear(false);
        }}
      />
    </div>
  );
}
