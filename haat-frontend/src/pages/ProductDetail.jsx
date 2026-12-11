import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ImageOff, Minus, PackageX, Plus, ShoppingBag } from "lucide-react";
import { productApi } from "../api/services.js";
import { useCart } from "../context/CartContext.jsx";
import { formatINR, getErrorMessage, isCanceled, titleCase } from "../utils/format.js";
import { StockStatus } from "../components/products/ProductCard.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";

function DetailSkeleton() {
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div className="space-y-3">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-20 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-48 rounded-full" />
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { productId } = useParams();
  const { addToCart, isPending, getQuantity } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    productApi
      .get(productId, { signal: controller.signal })
      .then((res) => {
        setProduct(res.data);
        setActiveImage(res.data?.mainImage || "");
        setQuantity(1);
        setLoading(false);
      })
      .catch((err) => {
        if (isCanceled(err)) return;
        setError(err);
        setLoading(false);
      });
    return () => controller.abort();
  }, [productId]);

  const inCart = product ? getQuantity(product._id) : 0;
  const available = product ? Math.max(0, product.stock - inCart) : 0;

  useEffect(() => {
    if (available > 0 && quantity > available) setQuantity(available);
  }, [available, quantity]);

  const images = product ? [product.mainImage, ...(product.subImages || [])].filter(Boolean) : [];

  const handleAdd = async () => {
    const ok = await addToCart(product, quantity);
    if (ok) setQuantity(1);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to products
      </Link>

      {loading ? (
        <DetailSkeleton />
      ) : error || !product ? (
        <EmptyState
          icon={PackageX}
          title="This product isn't available"
          message={getErrorMessage(error, "It may have been removed from the store.")}
          action={<Link to="/" className="btn btn-primary">Browse products</Link>}
        />
      ) : (
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <div className="aspect-square overflow-hidden rounded-2xl border border-line bg-white">
              {activeImage ? (
                <img src={activeImage} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-ink-faint">
                  <ImageOff className="h-10 w-10" />
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {images.map((src, index) => (
                  <button
                    key={`${src}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(src)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-colors ${
                      activeImage === src ? "border-ink" : "border-transparent hover:border-line"
                    }`}
                    aria-label={`Show image ${index + 1}`}
                    aria-pressed={activeImage === src}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            {product.category?.name && (
              <Link
                to={`/?category=${product.category._id}`}
                className="w-fit rounded-full bg-marigold-soft px-3 py-1 text-xs font-semibold text-marigold-dark hover:bg-marigold hover:text-ink"
              >
                {titleCase(product.category.name)}
              </Link>
            )}
            <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{product.name}</h1>
            <p className="mt-4 font-display text-3xl font-bold">{formatINR(product.price)}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
              <StockStatus stock={product.stock} />
              {product.stock > 0 && <span className="text-sm text-ink-soft">{product.stock} units available</span>}
              {inCart > 0 && <span className="text-sm text-ink-soft">{inCart} in your cart</span>}
            </div>

            <div className="mt-6 border-t border-line pt-6">
              {product.stock <= 0 ? (
                <p className="rounded-xl bg-chili-soft px-4 py-3 text-sm font-medium text-chili">
                  This product is out of stock right now.
                </p>
              ) : available <= 0 ? (
                <p className="rounded-xl bg-marigold-soft px-4 py-3 text-sm font-medium text-marigold-dark">
                  You have all {product.stock} available units in your cart.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-full border border-line bg-white">
                    <button
                      type="button"
                      className="icon-btn h-11 w-11"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-semibold tabular-nums" aria-live="polite">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      className="icon-btn h-11 w-11"
                      onClick={() => setQuantity((q) => Math.min(available, q + 1))}
                      disabled={quantity >= available}
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-accent h-11 flex-1 px-6 sm:flex-none"
                    onClick={handleAdd}
                    disabled={isPending(product._id)}
                  >
                    {isPending(product._id) ? <Spinner /> : <ShoppingBag className="h-4 w-4" />}
                    Add to Cart · {formatINR(product.price * quantity)}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-8">
              <h2 className="text-lg font-bold">About this product</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-soft">{product.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
