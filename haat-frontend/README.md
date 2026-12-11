# Haat — Storefront & Admin (React + Vite + Tailwind)

Frontend for the Express/MongoDB API in `src/` (`http://localhost:3000/api/v1`).

## Run it

```bash
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:3000/api/v1
npm install
npm run dev                   # http://localhost:5173
```

In the **backend** `.env`, set `CORS_ORIGIN=http://localhost:5173` (cookies need an exact origin because `credentials: true`).

To make an admin: `db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })`, then log in again.

## Folder structure

```
src/
├── main.jsx                      Providers: Router → Toast → Auth → Category → Cart
├── App.jsx                       Routes + global drawer/modals
├── index.css                     Tailwind layers + shared .btn/.input/.panel classes
├── api/
│   ├── axios.js                  Axios instance, Bearer fallback, 401 → refresh → retry queue
│   └── services.js               One function per backend endpoint
├── context/
│   ├── ToastContext.jsx          success / error / info toasts
│   ├── AuthContext.jsx           user, login/register/logout, auth modal state
│   ├── CategoryContext.jsx       shared category list (navbar, filters, admin)
│   └── CartContext.jsx           cart state, per-item pending flags, drawer/checkout state
├── hooks/useDebounce.js
├── utils/
│   ├── format.js                 formatINR, dates, error messages
│   └── constants.js              order statuses, sort options, Indian states
├── components/
│   ├── ui/                       Modal, ConfirmDialog, Spinner, Skeleton, Pagination, StatusBadge, EmptyState
│   ├── layout/                   Navbar (live search), CategoryPills, UserMenu, Footer
│   ├── auth/                     AuthModal (login/register + avatar preview), RequireAuth
│   ├── products/                 ProductCard, FilterPanel
│   ├── cart/                     CartDrawer, CheckoutModal
│   └── orders/                   OrderCard (progress, items, address), OrderDetailModal
└── pages/
    ├── Storefront.jsx            Hero, filters, grid, pagination (state lives in the URL)
    ├── ProductDetail.jsx         Gallery, stock, quantity selector
    ├── MyOrders.jsx
    ├── AdminDashboard.jsx        Tabs: products / categories / orders
    ├── NotFound.jsx
    └── admin/
        ├── ProductsTab.jsx
        ├── ProductFormModal.jsx  FormData upload with progress
        ├── CategoriesTab.jsx     Create + inline edit + delete
        └── OrdersTab.jsx         Inline status dropdown, order detail view
```

## Backend changes needed

These came from reading your `src/` files.

**1. Register the refresh route** (`routes/user.route.js`). The controller exists but isn't routed, so token refresh currently 404s and users are logged out when the access token expires.

```js
import { registerUser, loginUser, logoutUser, getCurrentUser, refreshAccessToken } from "../controllers/user.controller.js";
router.route("/refresh-token").post(refreshAccessToken);
```

**2. Fix the login lookup** (`controllers/user.controller.js`). With only `email` sent, `{ username: undefined }` is stripped by Mongoose, so `$or` contains `{}` and matches the *first user in the collection*. Logging in by email then checks the password against the wrong account.

```js
const conditions = [];
if (email) conditions.push({ email: email.toLowerCase() });
if (username) conditions.push({ username: username.toLowerCase() });
const user = await User.findOne({ $or: conditions });
```

Also consider using the shared `cookieOptions` in `loginUser` instead of `{ httpOnly: true, secure: true }`; Safari won't store `Secure` cookies on `http://localhost`. The frontend's Bearer/refresh-body fallback covers this either way.

**3. Optional: decrement route.** There is no `/cart/item/:productId/decrement`. The frontend gets the same result with `POST` (quantity − 1) or `DELETE` at 1. To add the route instead, see the comment in `src/api/services.js`.

**4. Gallery images on update.** `PATCH /products/:productId` only accepts `mainImage`, so the edit form shows existing gallery images read-only.

**5. Status reversal.** Moving an order from `CANCELLED` back to another status doesn't re-deduct stock. The admin UI asks for confirmation before cancelling.
