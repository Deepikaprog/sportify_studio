
import { useState, useRef } from "react";
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  ShieldCheck
} from "lucide-react";

export default function Checkout({
  userId,
  items,
  onBack,
  onPlaceOrder
}) {
  const [details, setDetails] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: ""
  });

  const [payment, setPayment] = useState("cod");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");

  const submittingRef = useRef(false);

  const requestRef = useRef(null);

  const storageKey = `sportify-pending-checkout-${userId}`;

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const shipping =
    subtotal === 0 || subtotal >= 2000 ? 0 : 99;

  const total = subtotal + shipping;

  function handleChange(e) {
    setDetails((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  }
  
  async function handleSubmit(e) {
    e.preventDefault();

    if (items.length === 0 || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      const payload = {
        customer: details,
        items,
        payment
      };

      const encoded = new TextEncoder().encode(
        JSON.stringify(payload)
      );

      const digest = await crypto.subtle.digest(
        "SHA-256",
        encoded
      );

      const fingerprint = Array.from(
        new Uint8Array(digest),
        byte => byte.toString(16).padStart(2, "0")
      ).join("");

      let savedRequest = null;

      try {
        savedRequest = JSON.parse(
          sessionStorage.getItem(storageKey)
        );
      } catch {
        savedRequest = null;
      }

      if (savedRequest?.fingerprint === fingerprint &&
          savedRequest?.id) {
        requestRef.current = savedRequest;
      }

      if (
        !requestRef.current ||
        requestRef.current.fingerprint !== fingerprint
      ) {
        requestRef.current = {
          id: crypto.randomUUID(),
          fingerprint
        };
      }

      try {
      sessionStorage.setItem(
          storageKey,
          JSON.stringify(requestRef.current)
        );
      } catch {
        console.warn("Session storage unavailable.");
      }

      const order = {
        ...payload,
        requestId: requestRef.current.id,
        subtotal,
        shipping,
        total
      };

      await onPlaceOrder(order);

      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        console.warn("Unable to clear session storage.");
      }

      requestRef.current = null;

    } catch (err) {
      setError(err.message || "Unable to place order.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }


  return (
    <section className="checkout-page">

      <button
        className="back-btn"
        onClick={onBack}
        disabled={isSubmitting}
      >
        <ArrowLeft size={20} />
        Back to Cart
      </button>

      <span className="section-label">
        ALMOST YOURS
      </span>

      <h1>CHECKOUT</h1>

      <form
        className="checkout-layout"
        onSubmit={handleSubmit}
      >

        <div className="checkout-details">

          <div className="checkout-panel">

            <h2>
              <MapPin size={24} />
              Delivery Details
            </h2>

            <div className="checkout-fields">

              <label>
                Full Name
                <input
                  name="fullName"
                  placeholder="Enter full name"
                  value={details.fullName}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Email Address
                <input
                  type="email"
                  name="email"
                  placeholder="Enter email"
                  value={details.email}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Phone Number
                <input
                  type="tel"
                  name="phone"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={details.phone}
                  onChange={handleChange}
                  required
                />
              </label>

              <label className="full-width">
                Delivery Address
                <textarea
                  name="address"
                  placeholder="House number, street, area"
                  value={details.address}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                City
                <input
                  name="city"
                  placeholder="Enter city"
                  value={details.city}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                State
                <input
                  name="state"
                  placeholder="Enter state"
                  value={details.state}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                PIN Code
                <input
                  name="pincode"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="6-digit PIN code"
                  value={details.pincode}
                  onChange={handleChange}
                  required
                />
              </label>

            </div>
          </div>

          <div className="checkout-panel">

            <h2>
              <CreditCard size={24} />
              Payment Method
            </h2>

            <label className="payment-option">
              <input
                type="radio"
                name="payment"
                value="cod"
                checked={payment === "cod"}
                onChange={() => setPayment("cod")}
              />

              <div>
                <strong>Cash on Delivery</strong>
                <p>Demo cash on delivery option</p>
              </div>
            </label>

            <label className="payment-option">
              <input
                type="radio"
                name="payment"
                value="demo"
                checked={payment === "demo"}
                onChange={() => setPayment("demo")}
              />

              <div>
                <strong>Demo Online Payment</strong>
                <p>Simulated payment for project testing</p>
              </div>
            </label>

            <p className="demo-notice">
              This is a demonstration website.
              No real payment will be collected.
            </p>

          </div>

        </div>

        <aside className="order-summary">

          <h2>Order Summary</h2>

          {items.map((item) => (
            <div
              className="checkout-product"
              key={item.cartId}
            >
              <div>
                <strong>{item.productName}</strong>
                <p>
                  Size: {item.size} |
                  Qty: {item.quantity}
                </p>
              </div>

              <strong>
                ₹{(item.unitPrice * item.quantity)
                  .toLocaleString("en-IN")}
              </strong>
            </div>
          ))}

          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{subtotal.toLocaleString("en-IN")}</span>
          </div>

          <div className="summary-row">
            <span>Shipping</span>
            <span>
              {shipping === 0 ? "FREE" : `₹${shipping}`}
            </span>
          </div>

          <div className="summary-row summary-total">
            <strong>Total</strong>
            <strong>₹{total.toLocaleString("en-IN")}</strong>
          </div>

          <button
            type="submit"
            className="add-cart-btn"
            disabled={items.length === 0 || isSubmitting}
          >
            <ShieldCheck size={22} />

            {isSubmitting
              ? "Placing Order..."
              : "Place Demo Order"}
          </button>

{error && (
  <p style={{ color: "#ff5555", marginTop: "10px" }}>
    {error}
  </p>
)}

          <p className="shipping-note">
            Demo checkout — no actual transaction.
          </p>

        </aside>

      </form>
    </section>
  );
}
