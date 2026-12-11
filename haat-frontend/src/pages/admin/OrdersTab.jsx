import { useEffect, useMemo, useState } from "react";
import { Eye, RefreshCw, Search } from "lucide-react";
import { orderApi } from "../../api/services.js";
import { useToast } from "../../context/ToastContext.jsx";
import { formatDate, formatINR, getErrorMessage, shortId } from "../../utils/format.js";
import { ORDER_STATUSES, STATUS_LABELS, STATUS_STYLES } from "../../utils/constants.js";
import { PaymentBadge } from "../../components/ui/StatusBadge.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { TableRowsSkeleton } from "../../components/ui/Skeleton.jsx";
import OrderDetailModal from "../../components/orders/OrderDetailModal.jsx";

function StatusSelect({ order, busy, onChange }) {
  return (
    <div className="relative inline-flex items-center">
      <select
        value={order.status}
        onChange={(e) => onChange(order, e.target.value)}
        disabled={busy}
        aria-label={`Status for order ${shortId(order._id)}`}
        className={`cursor-pointer appearance-none rounded-full py-1.5 pl-3 pr-8 text-xs font-semibold ring-1 ring-inset focus:outline-none disabled:cursor-wait ${STATUS_STYLES[order.status]}`}
      >
        {ORDER_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2.5 text-current">
        {busy ? <Spinner className="h-3.5 w-3.5" /> : <span className="text-[10px]">▼</span>}
      </span>
    </div>
  );
}

export default function OrdersTab() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [updating, setUpdating] = useState({});
  const [pendingCancel, setPendingCancel] = useState(null);
  const [viewingId, setViewingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await orderApi.all();
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't load orders."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyStatus = async (order, status) => {
    setUpdating((u) => ({ ...u, [order._id]: true }));
    try {
      const res = await orderApi.updateStatus(order._id, status);
      // The response isn't populated, so keep the customer we already have.
      setOrders((list) =>
        list.map((o) => (o._id === order._id ? { ...o, ...res.data, customer: o.customer } : o))
      );
      toast.success(`${shortId(order._id)} marked as ${STATUS_LABELS[status].toLowerCase()}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't update the order status."));
    } finally {
      setUpdating((u) => {
        const next = { ...u };
        delete next[order._id];
        return next;
      });
    }
  };

  const onStatusChange = (order, status) => {
    if (status === order.status) return;
    if (status === "CANCELLED") setPendingCancel(order);
    else applyStatus(order, status);
  };

  const counts = useMemo(
    () => orders.reduce((acc, o) => ({ ...acc, [o.status]: (acc[o.status] || 0) + 1 }), {}),
    [orders]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!q) return true;
      return [order._id, order.customer?.fullName, order.customer?.email, order.shippingAddress?.phone, order.shippingAddress?.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [orders, statusFilter, query]);

  const revenue = useMemo(
    () => orders.filter((o) => o.status !== "CANCELLED").reduce((sum, o) => sum + (o.orderPrice || 0), 0),
    [orders]
  );

  return (
    <section>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <p className="text-sm text-ink-soft">Orders</p>
          <p className="font-display text-2xl font-bold">{orders.length}</p>
        </div>
        <div className="panel p-4">
          <p className="text-sm text-ink-soft">Waiting to ship</p>
          <p className="font-display text-2xl font-bold">{(counts.PENDING || 0) + (counts.PROCESSING || 0)}</p>
        </div>
        <div className="panel p-4">
          <p className="text-sm text-ink-soft">Revenue, excluding cancelled</p>
          <p className="font-display text-2xl font-bold">{formatINR(revenue)}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer, email, phone or ID"
            aria-label="Search orders"
            className="input pl-9"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {["ALL", ...ORDER_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                statusFilter === status ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink"
              }`}
            >
              {status === "ALL" ? "All" : STATUS_LABELS[status]} ({status === "ALL" ? orders.length : counts[status] || 0})
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-outline btn-sm ml-auto" onClick={load} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-paper text-left text-xs text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Items</th>
              <th className="px-4 py-3 text-right font-semibold">Total</th>
              <th className="px-4 py-3 font-semibold">Payment</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Details</span></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={6} cols={7} />
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-ink-soft">
                  {orders.length === 0 ? "No orders yet." : "No orders match these filters."}
                </td>
              </tr>
            ) : (
              visible.map((order) => {
                const itemCount = order.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;
                return (
                  <tr key={order._id} className="border-t border-line align-top">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{shortId(order._id)}</p>
                      <p className="text-xs text-ink-faint">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.customer?.fullName || "Deleted user"}</p>
                      <p className="text-xs text-ink-soft">{order.customer?.email}</p>
                    </td>
                    <td className="max-w-[220px] px-4 py-3">
                      <p className="line-clamp-2 text-ink-soft">
                        {order.items?.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                      </p>
                      <p className="text-xs text-ink-faint">{itemCount} unit{itemCount === 1 ? "" : "s"}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(order.orderPrice)}</td>
                    <td className="px-4 py-3">
                      <PaymentBadge isPaid={order.isPaid} method={order.paymentMethod} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusSelect order={order} busy={Boolean(updating[order._id])} onChange={onStatusChange} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="icon-btn" onClick={() => setViewingId(order._id)} aria-label={`View order ${shortId(order._id)}`}>
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title="Cancel this order?"
        message={`Order ${pendingCancel ? shortId(pendingCancel._id) : ""} will be cancelled and its items returned to stock.`}
        confirmLabel="Cancel order"
        onCancel={() => setPendingCancel(null)}
        onConfirm={() => {
          const order = pendingCancel;
          setPendingCancel(null);
          applyStatus(order, "CANCELLED");
        }}
      />

      <OrderDetailModal orderId={viewingId} onClose={() => setViewingId(null)} />
    </section>
  );
}
