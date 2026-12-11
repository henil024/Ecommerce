import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import { Skeleton } from "../ui/Skeleton.jsx";
import StatusBadge, { PaymentBadge } from "../ui/StatusBadge.jsx";
import { OrderItemsTable, OrderProgress, ShippingAddress } from "./OrderCard.jsx";
import { orderApi } from "../../api/services.js";
import { formatDate, getErrorMessage, shortId } from "../../utils/format.js";

/** Loads a single order via GET /orders/:orderId. */
export default function OrderDetailModal({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId) return undefined;
    let active = true;
    setOrder(null);
    setError(null);
    orderApi
      .get(orderId)
      .then((res) => active && setOrder(res.data))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <Modal open={Boolean(orderId)} onClose={onClose} title={orderId ? `Order ${shortId(orderId)}` : ""} size="lg">
      <div className="space-y-5 px-5 py-5 sm:px-6">
        {error ? (
          <p className="text-sm text-chili">{getErrorMessage(error, "Couldn't load this order.")}</p>
        ) : !order ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="text-sm">
                <p className="font-semibold">{order.customer?.fullName || "Customer"}</p>
                <p className="text-ink-soft">{order.customer?.email}</p>
                <p className="mt-1 text-ink-faint">Placed {formatDate(order.createdAt)}</p>
              </div>
              <StatusBadge status={order.status} />
            </div>
            <OrderProgress status={order.status} />
            <OrderItemsTable items={order.items} total={order.orderPrice} />
            <div className="flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:justify-between">
              <ShippingAddress address={order.shippingAddress} />
              <PaymentBadge isPaid={order.isPaid} method={order.paymentMethod} />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
