import { STATUS_LABELS, STATUS_STYLES } from "../../utils/constants.js";

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        STATUS_STYLES[status] || "bg-paper text-ink-soft ring-line"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PaymentBadge({ isPaid, method }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
      <span className="font-medium text-ink">{method === "ONLINE" ? "Online" : "Cash on delivery"}</span>
      <span
        className={`rounded-full px-2 py-0.5 font-semibold ${
          isPaid ? "bg-leaf-soft text-leaf" : "bg-marigold-soft text-marigold-dark"
        }`}
      >
        {isPaid ? "Paid" : "Unpaid"}
      </span>
    </span>
  );
}
