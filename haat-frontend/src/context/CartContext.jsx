import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { cartApi } from "../api/services.js";
import { getErrorMessage } from "../utils/format.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const CartContext = createContext(null);
const EMPTY_CART = { items: [], cartTotal: 0 };

// Drop lines whose product was deleted (populate returns null for them).
const normalize = (data) => ({
  ...(data || {}),
  items: (data?.items || []).filter((item) => item?.product),
  cartTotal: data?.cartTotal ?? 0,
});

export function CartProvider({ children }) {
  const { user, openAuth } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState({}); // productId -> true while a request runs
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const res = await cartApi.get();
      setCart(normalize(res.data));
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't load your cart."));
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const run = useCallback(
    async (key, request, successMessage) => {
      setPending((state) => ({ ...state, [key]: true }));
      try {
        const res = await request();
        setCart(normalize(res.data));
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (error) {
        toast.error(getErrorMessage(error));
        return false;
      } finally {
        setPending((state) => {
          const next = { ...state };
          delete next[key];
          return next;
        });
      }
    },
    [toast]
  );

  const getQuantity = useCallback(
    (productId) => cart.items.find((item) => item.product._id === productId)?.quantity || 0,
    [cart.items]
  );

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      if (!user) {
        toast.info("Log in to add items to your cart.");
        openAuth("login");
        return false;
      }
      const current = getQuantity(product._id);
      const next = current + quantity;
      if (typeof product.stock === "number" && next > product.stock) {
        toast.error(
          current > 0
            ? `Only ${product.stock} in stock and ${current} already in your cart.`
            : `Only ${product.stock} in stock.`
        );
        return false;
      }
      return run(product._id, () => cartApi.setItem(product._id, next), `${product.name} added to cart`);
    },
    [user, openAuth, toast, getQuantity, run]
  );

  const increment = useCallback(
    (item) => run(item.product._id, () => cartApi.setItem(item.product._id, item.quantity + 1)),
    [run]
  );

  const decrement = useCallback(
    (item) => run(item.product._id, () => cartApi.decrement(item.product._id, item.quantity)),
    [run]
  );

  const removeItem = useCallback(
    (item) => run(item.product._id, () => cartApi.removeItem(item.product._id), `Removed ${item.product.name}`),
    [run]
  );

  const clearCart = useCallback(() => run("__clear__", () => cartApi.clear(), "Cart cleared"), [run]);

  const resetCart = useCallback(() => setCart(EMPTY_CART), []);

  const itemCount = useMemo(
    () => cart.items.reduce((sum, item) => sum + item.quantity, 0),
    [cart.items]
  );

  const value = useMemo(
    () => ({
      cart,
      itemCount,
      loading,
      pending,
      isPending: (key) => Boolean(pending[key]),
      getQuantity,
      refreshCart,
      addToCart,
      increment,
      decrement,
      removeItem,
      clearCart,
      resetCart,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      checkoutOpen,
      openCheckout: () => {
        setDrawerOpen(false);
        setCheckoutOpen(true);
      },
      closeCheckout: () => setCheckoutOpen(false),
    }),
    [cart, itemCount, loading, pending, getQuantity, refreshCart, addToCart, increment, decrement, removeItem, clearCart, resetCart, drawerOpen, checkoutOpen]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
