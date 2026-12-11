import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Package, RefreshCw } from "lucide-react";
import { orderApi } from "../api/services.js";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage } from "../utils/format.js";
import { ORDER_STATUSES, STATUS_LABELS } from "../utils/constants.js";
import OrderCard from "../components/orders/OrderCard.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import { OrderCardSkeleton } from "../components/ui/Skeleton.jsx";

export default function MyOrders() {
  const toast = useToast();
  const location = useLocation();
  const placedOrderId = location.state?.placedOrderId;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [filter, setFilter] = useState("ALL");

  const load = async () => {
    setLoading(true);
    try {
      const res = await orderApi.mine();
      const allOrders = Array.isArray(res.data) ? res.data : [];
      // Cancelled orders user ko show nahi karne hain
      setOrders(allOrders.filter((order) => order.status !== "CANCELLED"));
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't load your orders."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancelOrder = async (orderId) => {
    const confirmed = window.confirm("Are you sure you want to cancel this order?");
    if (!confirmed) return;

    setCancellingId(orderId);
    try {
      await orderApi.cancel(orderId);
      // List se turant remove karo aur ek baar success message dikhao
      setOrders((prev) => prev.filter((order) => order._id !== orderId));
      toast.success("Order cancelled successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't cancel this order."));
    } finally {
      setCancellingId(null);
    }
  };

  const visible = filter === "ALL" ? orders : orders.filter((order) => order.status === filter);
  const counts = orders.reduce((acc, order) => ({ ...acc, [order.status]: (acc[order.status] || 0) + 1 }), {});

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">My orders</h1>
          <p className="mt-1 text-sm text-ink-soft">Track deliveries and see what you've bought.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {placedOrderId && !loading && (
        <div className="mb-6 rounded-xl bg-leaf-soft px-4 py-3 text-sm font-medium text-leaf">
          Order placed. We'll update its status here as it moves.
        </div>
      )}

      {orders.length > 0 && (
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {["ALL", ...ORDER_STATUSES.filter((s) => s !== "CANCELLED")].map((status) => {
            const count = status === "ALL" ? orders.length : counts[status] || 0;
            if (status !== "ALL" && count === 0) return null;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${
                  filter === status ? "bg-ink text-white" : "bg-white text-ink-soft hover:text-ink"
                }`}
              >
                {status === "ALL" ? "All" : STATUS_LABELS[status]} ({count})
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          message="When you place an order, you can track it here."
          action={<Link to="/" className="btn btn-primary">Start shopping</Link>}
        />
      ) : (
        <div className="space-y-4">
          {visible.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              highlight={order._id === placedOrderId}
              onCancel={handleCancelOrder}
              cancelling={cancellingId === order._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}