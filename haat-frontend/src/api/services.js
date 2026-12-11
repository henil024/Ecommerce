import api from "./axios.js";

// Every backend response is { statusCode, data, message, success }.
const unwrap = (response) => response.data;

/* ---------------- Auth: /users ---------------- */
export const authApi = {
  /** formData: fullName, username, email, password, avatar (File) */
  register: (formData) =>
    api
      .post("/users/register", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then(unwrap),
  /** payload: { email | username, password } → data: { user, accessToken, refreshToken } */
  login: (payload) => api.post("/users/login", payload).then(unwrap),
  currentUser: () => api.get("/users/current-user").then(unwrap),
  logout: () => api.post("/users/logout").then(unwrap),
};

/* ---------------- Categories ---------------- */
export const categoryApi = {
  list: () => api.get("/categories").then(unwrap),
  create: (payload) => api.post("/categories", payload).then(unwrap),
  update: (categoryId, payload) => api.patch(`/categories/${categoryId}`, payload).then(unwrap),
  remove: (categoryId) => api.delete(`/categories/${categoryId}`).then(unwrap),
};

/* ---------------- Products ---------------- */
const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

export const productApi = {
  /** params: search, category, minPrice, maxPrice, page, limit, sortBy, sortType */
  list: (params, config = {}) =>
    api.get("/products", { params: cleanParams(params), ...config }).then(unwrap),
  get: (productId, config = {}) => api.get(`/products/${productId}`, config).then(unwrap),
  /** formData: name, description, price, stock, category, mainImage, subImages[] (≤4) */
  create: (formData, onUploadProgress) =>
    api
      .post("/products", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress,
      })
      .then(unwrap),
  /** formData: name, description, price, stock, category, optional mainImage */
  update: (productId, formData, onUploadProgress) =>
    api
      .patch(`/products/${productId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress,
      })
      .then(unwrap),
  remove: (productId) => api.delete(`/products/${productId}`).then(unwrap),
};

/* ---------------- Cart ---------------- */
export const cartApi = {
  get: () => api.get("/cart").then(unwrap),
  /** Sets the exact quantity for a product (backend validates against stock). */
  setItem: (productId, quantity) =>
    api.post(`/cart/item/${productId}`, { quantity }).then(unwrap),
  /**
   * Decrease by one, removing the line when it reaches 0.
   * Your cart.route.js has no `/item/:productId/decrement` route, so this
   * reproduces that behaviour with the routes that exist. If you add the
   * route later, replace the body with:
   *   api.patch(`/cart/item/${productId}/decrement`).then(unwrap)
   */
  decrement: (productId, currentQuantity) =>
    currentQuantity > 1
      ? api.post(`/cart/item/${productId}`, { quantity: currentQuantity - 1 }).then(unwrap)
      : api.delete(`/cart/item/${productId}`).then(unwrap),
  removeItem: (productId) => api.delete(`/cart/item/${productId}`).then(unwrap),
  clear: () => api.delete("/cart/clear").then(unwrap),
};

/* ---------------- Orders ---------------- */
export const orderApi = {
  /** payload: { paymentMethod: "COD" | "ONLINE", shippingAddress: { address, city, state, pincode, phone } } */
  checkout: (payload) => api.post("/orders/checkout", payload).then(unwrap),
  mine: () => api.get("/orders/my-orders").then(unwrap),
  get: (orderId) => api.get(`/orders/${orderId}`).then(unwrap),
  all: () => api.get("/orders/admin/all").then(unwrap),
  updateStatus: (orderId, status) =>
    api.patch(`/orders/admin/${orderId}/status`, { status }).then(unwrap),
  // orderApi ke andar add kar:
  cancel: (orderId) => api.patch(`/orders/${orderId}/cancel`),
};
