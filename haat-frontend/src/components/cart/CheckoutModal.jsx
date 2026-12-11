import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Banknote, CreditCard } from "lucide-react";
import Modal from "../ui/Modal.jsx";
import Spinner from "../ui/Spinner.jsx";
import { orderApi } from "../../api/services.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { formatINR, getErrorMessage } from "../../utils/format.js";
import { INDIAN_STATES } from "../../utils/constants.js";

const EMPTY_ADDRESS = { address: "", city: "", state: "", pincode: "", phone: "" };

const PAYMENT_OPTIONS = [
  {
    value: "COD",
    label: "Cash on delivery",
    hint: "Pay in cash or UPI when your order arrives.",
    icon: Banknote,
  },
  {
    value: "ONLINE",
    label: "Pay online",
    hint: "Your order shows as unpaid until the store confirms payment.",
    icon: CreditCard,
  },
];

function validate(address, paymentMethod) {
  const errors = {};
  if (address.address.trim().length < 10) errors.address = "Enter your full street address (house no., street, area).";
  if (!address.city.trim()) errors.city = "Enter your city.";
  else if (!/^[A-Za-z .'-]{2,}$/.test(address.city.trim())) errors.city = "City can only contain letters.";
  if (!address.state) errors.state = "Choose your state.";
  if (!/^[1-9][0-9]{5}$/.test(address.pincode.trim())) errors.pincode = "Enter a valid 6-digit PIN code.";
  if (!/^[6-9][0-9]{9}$/.test(address.phone.trim())) errors.phone = "Enter a 10-digit mobile number.";
  if (!["COD", "ONLINE"].includes(paymentMethod)) errors.paymentMethod = "Choose a payment method.";
  return errors;
}

export default function CheckoutModal() {
  const { user } = useAuth();
  const { cart, checkoutOpen, closeCheckout, resetCart, refreshCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (checkoutOpen) setErrors({});
  }, [checkoutOpen]);

  const set = (key) => (event) => {
    let { value } = event.target;
    if (key === "pincode") value = value.replace(/\D/g, "").slice(0, 6);
    if (key === "phone") value = value.replace(/\D/g, "").slice(0, 10);
    setAddress((a) => ({ ...a, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = validate(address, paymentMethod);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const stockIssue = cart.items.find((item) => item.quantity > item.product.stock);
    if (stockIssue) {
      toast.error(`Only ${stockIssue.product.stock} of ${stockIssue.product.name} left. Update your cart.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await orderApi.checkout({
        paymentMethod,
        shippingAddress: {
          address: address.address.trim(),
          city: address.city.trim(),
          state: address.state,
          pincode: address.pincode.trim(),
          phone: address.phone.trim(),
        },
      });
      toast.success(res.message || "Order placed");
      resetCart();
      setAddress(EMPTY_ADDRESS);
      setPaymentMethod("COD");
      closeCheckout();
      navigate("/orders", { state: { placedOrderId: res.data?._id } });
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't place your order."));
      refreshCart(); // stock may have changed
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  const field = (key) => `input ${errors[key] ? "input-error" : ""}`;

  return (
    <Modal
      open={checkoutOpen}
      onClose={closeCheckout}
      title="Checkout"
      description="Where should we deliver your order?"
      size="xl"
      dismissible={!submitting}
    >
      <form onSubmit={submit} noValidate className="grid gap-0 md:grid-cols-[1fr_320px]">
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div>
            <label htmlFor="ship-address" className="label">Street address</label>
            <textarea
              id="ship-address"
              rows={2}
              value={address.address}
              onChange={set("address")}
              autoComplete="street-address"
              placeholder="Flat / house no., building, street, area"
              className={`${field("address")} resize-none`}
            />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ship-city" className="label">City</label>
              <input id="ship-city" value={address.city} onChange={set("city")} autoComplete="address-level2" className={field("city")} />
              {errors.city && <p className="field-error">{errors.city}</p>}
            </div>
            <div>
              <label htmlFor="ship-state" className="label">State</label>
              <select id="ship-state" value={address.state} onChange={set("state")} autoComplete="address-level1" className={field("state")}>
                <option value="">Choose state</option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
              {errors.state && <p className="field-error">{errors.state}</p>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ship-pincode" className="label">PIN code</label>
              <input id="ship-pincode" inputMode="numeric" value={address.pincode} onChange={set("pincode")} autoComplete="postal-code" placeholder="6 digits" className={field("pincode")} />
              {errors.pincode && <p className="field-error">{errors.pincode}</p>}
            </div>
            <div>
              <label htmlFor="ship-phone" className="label">Mobile number</label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-line bg-paper px-3 text-sm text-ink-soft">+91</span>
                <input id="ship-phone" type="tel" inputMode="numeric" value={address.phone} onChange={set("phone")} autoComplete="tel-national" className={`${field("phone")} rounded-l-none`} />
              </div>
              {errors.phone && <p className="field-error">{errors.phone}</p>}
            </div>
          </div>

          <fieldset>
            <legend className="label">Payment method</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map(({ value, label, hint, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer gap-3 rounded-xl border-2 p-3 transition-colors ${
                    paymentMethod === value ? "border-ink bg-paper" : "border-line hover:border-ink-faint"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    checked={paymentMethod === value}
                    onChange={() => setPaymentMethod(value)}
                    className="sr-only"
                  />
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" />
                  <span>
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block text-xs text-ink-soft">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {errors.paymentMethod && <p className="field-error">{errors.paymentMethod}</p>}
          </fieldset>
        </div>

        <aside className="flex flex-col border-t border-line bg-paper px-5 py-5 sm:px-6 md:border-l md:border-t-0">
          <h3 className="text-base font-bold">Order summary</h3>
          <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto text-sm">
            {cart.items.map(({ product, quantity }) => (
              <li key={product._id} className="flex justify-between gap-3">
                <span className="min-w-0 text-ink-soft">
                  <span className="line-clamp-1 text-ink">{product.name}</span>× {quantity}
                </span>
                <span className="shrink-0 tabular-nums">{formatINR(product.price * quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-sm text-ink-soft">Total</span>
            <span className="font-display text-2xl font-bold tabular-nums">{formatINR(cart.cartTotal)}</span>
          </div>
          <button type="submit" className="btn btn-accent mt-5 w-full py-3 text-base" disabled={submitting || cart.items.length === 0}>
            {submitting && <Spinner />}
            {submitting ? "Placing order" : `Place order · ${formatINR(cart.cartTotal)}`}
          </button>
        </aside>
      </form>
    </Modal>
  );
}
