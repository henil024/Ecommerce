import { Route, Routes } from "react-router-dom";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import AuthModal from "./components/auth/AuthModal.jsx";
import RequireAuth from "./components/auth/RequireAuth.jsx";
import CartDrawer from "./components/cart/CartDrawer.jsx";
import CheckoutModal from "./components/cart/CheckoutModal.jsx";
import Storefront from "./pages/Storefront.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import MyOrders from "./pages/MyOrders.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Storefront />} />
          <Route path="/product/:productId" element={<ProductDetail />} />
          <Route
            path="/orders"
            element={
              <RequireAuth>
                <MyOrders />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth adminOnly>
                <AdminDashboard />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <CheckoutModal />
      <AuthModal />
    </div>
  );
}
