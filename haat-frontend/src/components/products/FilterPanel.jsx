import { useEffect, useState } from "react";
import { useCategories } from "../../context/CategoryContext.jsx";
import { titleCase } from "../../utils/format.js";
import { SORT_OPTIONS } from "../../utils/constants.js";

/**
 * Controlled by URL params. `values` = { category, minPrice, maxPrice, sort }.
 * `onChange(patch)` merges a patch into the URL.
 */
export default function FilterPanel({ values, onChange, onClear, hasFilters }) {
  const { categories } = useCategories();
  const [price, setPrice] = useState({ min: values.minPrice, max: values.maxPrice });
  const [priceError, setPriceError] = useState("");

  useEffect(() => {
    setPrice({ min: values.minPrice, max: values.maxPrice });
  }, [values.minPrice, values.maxPrice]);

  const applyPrice = (event) => {
    event?.preventDefault();
    const min = price.min === "" ? "" : Number(price.min);
    const max = price.max === "" ? "" : Number(price.max);
    if ((min !== "" && (Number.isNaN(min) || min < 0)) || (max !== "" && (Number.isNaN(max) || max < 0))) {
      setPriceError("Prices can't be negative.");
      return;
    }
    if (min !== "" && max !== "" && min > max) {
      setPriceError("Minimum price is higher than maximum.");
      return;
    }
    setPriceError("");
    onChange({ minPrice: min === "" ? "" : String(min), maxPrice: max === "" ? "" : String(max) });
  };

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="filter-sort" className="label">Sort by</label>
        <select
          id="filter-sort"
          className="input"
          value={values.sort}
          onChange={(e) => onChange({ sort: e.target.value === "newest" ? "" : e.target.value })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-category" className="label">Category</label>
        <select
          id="filter-category"
          className="input"
          value={values.category}
          onChange={(e) => onChange({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {titleCase(category.name)}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={applyPrice}>
        <span className="label">Price (₹)</span>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="Min"
            aria-label="Minimum price"
            value={price.min}
            onChange={(e) => setPrice({ ...price, min: e.target.value })}
            className={`input ${priceError ? "input-error" : ""}`}
          />
          <span className="text-ink-faint">–</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="Max"
            aria-label="Maximum price"
            value={price.max}
            onChange={(e) => setPrice({ ...price, max: e.target.value })}
            className={`input ${priceError ? "input-error" : ""}`}
          />
        </div>
        {priceError && <p className="field-error">{priceError}</p>}
        <button type="submit" className="btn btn-outline btn-sm mt-3 w-full">
          Apply price
        </button>
      </form>

      {hasFilters && (
        <button type="button" onClick={onClear} className="btn btn-ghost w-full">
          Clear all filters
        </button>
      )}
    </div>
  );
}
