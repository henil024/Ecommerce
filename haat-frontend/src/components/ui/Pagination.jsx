import { ChevronLeft, ChevronRight } from "lucide-react";

function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(`gap-${page}`);
    result.push(page);
  });
  return result;
}

export default function Pagination({ currentPage = 1, totalPages = 1, onPageChange, disabled }) {
  if (!totalPages || totalPages <= 1) return null;
  const pages = pageWindow(currentPage, totalPages);

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pagination">
      <button
        type="button"
        className="icon-btn"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={disabled || currentPage <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((page) =>
        typeof page === "string" ? (
          <span key={page} className="px-1 text-ink-faint">
            …
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            disabled={disabled}
            aria-current={page === currentPage ? "page" : undefined}
            className={`h-9 min-w-9 rounded-full px-3 text-sm font-semibold transition-colors ${
              page === currentPage ? "bg-ink text-white" : "text-ink-soft hover:bg-white hover:text-ink"
            }`}
          >
            {page}
          </button>
        )
      )}
      <button
        type="button"
        className="icon-btn"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={disabled || currentPage >= totalPages}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
