import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { categoryApi } from "../api/services.js";

const CategoryContext = createContext(null);

export function CategoryProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await categoryApi.list();
      setCategories(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(
    () => ({ categories, loading, error, reload, setCategories }),
    [categories, loading, error, reload]
  );

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}

export function useCategories() {
  const context = useContext(CategoryContext);
  if (!context) throw new Error("useCategories must be used inside CategoryProvider");
  return context;
}
