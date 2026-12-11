import { Check, MapPin, XCircle } from "lucide-react";
import StatusBadge, { PaymentBadge } from "../ui/StatusBadge.jsx";
import { formatDate, formatINR, shortId } from "../../utils/format.js";

const STEPS = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED"];
const STEP_LABELS = { PENDING: "Placed", PROCESSING: "Packed", SHIPPED: "Shipped", DELIVERED: "Delivered" };

export function OrderProgress({ status }) {
  if (status === "CANCELLED") {
    return (
      <p className="flex items-center gap-2 rounded-lg bg-chili-soft px-3 py-2 text-sm font-medium text-chili">
        <XCircle className="h-4 w-4" /> This order was cancelled.
      </p>
    );
  }
  const current = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step} className="flex flex-col gap-1.5">
            <span className={`h-1.5 rounded-full ${done ? "bg-leaf" : "bg-line"}`} />
            <span className={`flex items-center gap-1 text-xs ${done ? "font-semibold text-ink" : "text-ink-faint"}`}>
              {done && <Check className="h-3 w-3 text-leaf" />}
              {STEP_LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderItemsTable({ items = [], total }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-faint">
            <th className="pb-2 font-medium">Item</th>
            <th className="pb-2 text-right font-medium">Qty</th>
            <th className="pb-2 text-right font-medium">Price</th>
            <th className="pb-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id || item.product} className="border-t border-line">
              <td className="py-2 pr-3">{item.name}</td>
              <td className="py-2 text-right tabular-nums">{item.quantity}</td>
              <td className="py-2 text-right tabular-nums text-ink-soft">{formatINR(item.price)}</td>
              <td className="py-2 text-right font-medium tabular-nums">{formatINR(item.price * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink">
            <td colSpan={3} className="pt-3 font-semibold">Order total</td>
            <td className="pt-3 text-right font-display text-lg font-bold tabular-nums">{formatINR(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function ShippingAddress({ address }) {
  if (!address) return null;
  return (
    <div className="flex gap-2 text-sm">
      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
      <address className="not-italic leading-relaxed text-ink-soft">
        {address.address}
        <br />
        {address.city}, {address.state} {address.pincode}
        <br />
        +91 {address.phone}
      </address>
    </div>
  );
}

export default function OrderCard({ order, highlight = false, onCancel, cancelling = false }) {
  const itemCount = order.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
  const canCancel = Boolean(onCancel) && ["PENDING", "PROCESSING"].includes(order.status);

  return (
    <article
      className={`panel overflow-hidden ${highlight ? "ring-2 ring-marigold ring-offset-2 ring-offset-paper" : ""}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h3 className="font-display text-lg font-bold">Order {shortId(order._id)}</h3>
          <p className="text-sm text-ink-soft">
            {formatDate(order.createdAt)} · {itemCount} item{itemCount === 1 ? "" : "s"}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </header>
      <div className="space-y-5 px-5 py-5">
        <OrderProgress status={order.status} />
        <OrderItemsTable items={order.items} total={order.orderPrice} />
        <div className="flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-end sm:justify-between">
          <ShippingAddress address={order.shippingAddress} />
          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
            <PaymentBadge isPaid={order.isPaid} method={order.paymentMethod} />
            {canCancel && (
              <button
                type="button"
                onClick={() => onCancel(order._id)}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-lg bg-chili-soft px-3 py-1.5 text-xs font-semibold text-chili transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                {cancelling ? "Cancelling..." : "Cancel order"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}