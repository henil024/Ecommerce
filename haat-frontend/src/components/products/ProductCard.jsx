import { Link } from "react-router-dom";
import { ImageOff, Plus } from "lucide-react";
import { useCart } from "../../context/CartContext.jsx";
import { formatINR, titleCase } from "../../utils/format.js";
import { LOW_STOCK_THRESHOLD } from "../../utils/constants.js";
import Spinner from "../ui/Spinner.jsx";

export function StockStatus({ stock }) {
  if (stock <= 0) {
    return <span className="text-xs font-semibold text-chili">Out of Stock</span>;
  }
  return (
    <span className="text-xs font-semibold text-leaf">
      In Stock
      {stock <= LOW_STOCK_THRESHOLD && <span className="font-medium text-marigold-dark"> · only {stock} left</span>}
    </span>
  );
}

export default function ProductCard({ product }) {
  const { addToCart, isPending, getQuantity } = useCart();
  const outOfStock = product.stock <= 0;
  const inCart = getQuantity(product._id);
  const busy = isPending(product._id);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
      <Link to={`/product/${product._id}`} className="relative block aspect-square overflow-hidden bg-paper">
        {product.mainImage ? (
          <img
            src={product.mainImage}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${outOfStock ? "opacity-60 grayscale" : ""}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-faint">
            <ImageOff className="h-8 w-8" />
          </div>
        )}
        {product.category?.name && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
            {titleCase(product.category.name)}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <StockStatus stock={product.stock} />
        <Link to={`/product/${product._id}`} className="mt-1 line-clamp-2 font-semibold leading-snug hover:underline">
          {product.name}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <p className="font-display text-lg font-bold">{formatINR(product.price)}</p>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            disabled={outOfStock || busy}
            onClick={() => addToCart(product, 1)}
            aria-label={`Add ${product.name} to cart`}
          >
            {busy ? <Spinner className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {outOfStock ? "Sold out" : inCart > 0 ? `Add (${inCart})` : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
