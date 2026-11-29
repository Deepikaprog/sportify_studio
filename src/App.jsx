import AdminDashboard from "./pages/AdminDashboard";
import Auth from "./pages/Auth";
import OrderSuccess from "./pages/OrderSuccess";
import OrderHistory from "./pages/OrderHistory";
import Checkout from "./pages/Checkout";
import Cart from "./pages/Cart";
import Products from "./pages/Products";
import Configurator from "./pages/Configurator";
import { useState, useEffect } from "react";
import {
  Shirt, ShoppingBag, User, Search,
  ArrowRight, Menu, Palette, Box,
  Truck, Sparkles
} from "lucide-react";
import { motion } from "framer-motion";
import "./App.css";

const sports = [
  { name: "Football", icon: "⚽" },
  { name: "Cricket", icon: "🏏" },
  { name: "Basketball", icon: "🏀" },
  { name: "Volleyball", icon: "🏐" },
  { name: "Running", icon: "🏃" },
  { name: "Cycling", icon: "🚴" }
];

function App() {
  const [colour, setColour] = useState("#b5ff00");
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [successOrder, setSuccessOrder] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/api/auth/me", {
      credentials: "include"
    })
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        }
      })
      .catch((error) => {
        console.error("Session check failed", error);
      });
  }, []);
  
  
  useEffect(() => {
    setOrders([]);

    if (!user) return;

    const controller = new AbortController();

    fetch("http://localhost:5000/api/orders", {
      credentials: "include",
      signal: controller.signal
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to fetch orders");
        }

        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setOrders(data.orders);
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error(error);
        }
      });

    return () => controller.abort();
  }, [user]);
  

  const [cartItems, setCartItems] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("sportify-cart") || "[]"
      );
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "sportify-cart",
      JSON.stringify(cartItems)
    );
  }, [cartItems]);

  const cartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  

  function addToCart(item) {
    const newItem = {
      ...item,
      productName: selectedProduct.name,
      cartId: crypto.randomUUID()
    };

    setCartItems((previous) => [
      ...previous,
      newItem
    ]);

    setSelectedProduct(null);
    setCartOpen(true);
    window.scrollTo(0, 0);
  }

  function removeFromCart(cartId) {
    setCartItems((previous) =>
      previous.filter(
        (item) => item.cartId !== cartId
      )
    );
  }

  function updateQuantity(cartId, quantity) {
    setCartItems((previous) =>
      previous.map((item) =>
        item.cartId === cartId
          ? {
              ...item,
              quantity,
              totalPrice: item.unitPrice * quantity
            }
          : item
      )
    );
  }

  
  async function placeOrder(order) {
    if (!user) {
      alert("Please login before placing an order.");

      setCheckoutOpen(false);
      setCartOpen(false);
      setAuthOpen(true);

      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify(order)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      const newOrder = data.order;

      setOrders((previous) => [
        newOrder,
        ...previous
      ]);

      setCartItems([]);
      setCheckoutOpen(false);
      setCartOpen(false);
      setSuccessOrder(newOrder);

      window.scrollTo(0, 0);

    } catch (error) {
      alert(error.message || "Unable to place order.");
    }
  }

  async function handleAuth(details) {
    const response = await fetch(
      `http://localhost:5000/api/auth/${details.mode}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(details)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message);
    }

    setUser(data.user);
    setAuthOpen(false);
    window.scrollTo(0, 0);
  } 

  async function handleLogout() {
    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/logout",
        {
          method: "POST",
          credentials: "include"
        }
      );

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      setUser(null);
      setAdminOpen(false);
      setOrders([]);
      window.scrollTo(0, 0);

    } catch (error) {
      alert("Logout failed. Please try again.");
    }
  }

  if (adminOpen && user?.role === "admin") {
    return (
      <AdminDashboard
        onBack={() => {
          setAdminOpen(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (authOpen) {
    return (
      <Auth
        onBack={() => {
          setAuthOpen(false);
          window.scrollTo(0, 0);
        }}
        onAuth={handleAuth}
      />
    );
  }

  if (successOrder) {
    return (
      <OrderSuccess
        order={successOrder}
        onContinue={() => {
          setSuccessOrder(null);
          window.scrollTo(0, 0);
        }}
        onViewOrders={() => {
          setSuccessOrder(null);
          setHistoryOpen(true);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (historyOpen) {
    return (
      <OrderHistory
        orders={orders}
        onBack={() => {
          setHistoryOpen(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  }


  if (checkoutOpen) {
    return (
      <Checkout
        items={cartItems}
        onBack={() => {
          setCheckoutOpen(false);
          setCartOpen(true);
          window.scrollTo(0, 0);
        }}
        onPlaceOrder={placeOrder}
      />
    );
  } 


  if (cartOpen) {
    return (
      <Cart
        items={cartItems}
        onBack={() => {
          setCartOpen(false);

          setTimeout(() => {
            document.getElementById("products")
              ?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }}
        onRemove={removeFromCart}
        onUpdateQuantity={updateQuantity}
        onCheckout={() => {
          if (cartItems.length === 0) return;

          if (!user) {
            alert("Please login to continue checkout.");
            setCartOpen(false);
            setAuthOpen(true);
            window.scrollTo(0, 0);
            return;
          }

          setCartOpen(false);
          setCheckoutOpen(true);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (selectedProduct) {
    return (
      <Configurator
        key={selectedProduct.id}
        product={selectedProduct}
        onBack={() => {
          setSelectedProduct(null);
          setTimeout(() => {
            document.getElementById("products")
              ?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }}
        onAddToCart={addToCart}
      />
    );
  }

  return (
    <div className="website">

      <div className="announcement">
        DESIGN YOUR GAME. DEFINE YOUR IDENTITY.
      </div>

      <nav className="navbar">
        <a className="logo" href="#">
          <Shirt size={32} />
          <span>SPORTIFY <b>STUDIO</b></span>
        </a>

        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          <a href="#">Home</a>
          <a href="#sports">Sports</a>
          <a href="#products">Products</a>
          <a href="#customise">Customise</a>
          <a href="#features">Features</a>
        </div>

        <button
          className="nav-order-btn"
          onClick={() => {
            setMenuOpen(false);
            setHistoryOpen(true);
            window.scrollTo(0, 0);
          }}
        >
          My Orders
        </button>

        {user?.role === "admin" && (
          <button
            className="nav-admin-btn"
            onClick={() => {
              setMenuOpen(false);
              setAdminOpen(true);
              window.scrollTo(0, 0);
            }}
          >
            Admin Dashboard
          </button>
        )}

        <div className="nav-icons">
          <button
            aria-label="Search"
            onClick={() =>
              document.getElementById("products")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <Search />
          </button>
          
          {user ? (
            <div className="user-account">
              <span>Hi, {user.name.split(" ")[0]}</span>

              <button
                className="logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              className="account-icon"
              aria-label="Login"
              onClick={() => {
                setAuthOpen(true);
                setMenuOpen(false);
                window.scrollTo(0, 0);
              }}
            >
              <User size={22} />
            </button>
          )}

          <button
            className="cart-icon"
            aria-label="Cart"
            onClick={() => {
              setCartOpen(true);
              window.scrollTo(0, 0);
            }}
          >
            <ShoppingBag />

            {cartCount > 0 && (
              <span className="cart-count">
                {cartCount}
              </span>
            )}
          </button>
          <button
            className="menu-button"
            aria-label="Toggle menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu />
          </button>
        </div>
      </nav>

      <section className="hero" id="customise">

        <motion.div
          className="hero-content"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="hero-label">
            <Sparkles size={16} /> THE FUTURE OF SPORTSWEAR
          </span>

          <h1>
            YOUR SPORT.<br />
            YOUR STYLE.<br />
            <span>YOUR RULES.</span>
          </h1>

          <p>
            Create sportswear that represents you.
            Customise colours, names, numbers and designs
            with Sportify Studio.
          </p>

          <div className="hero-buttons">
            <a href="#preview" className="primary-btn">
              Design Your Jersey <ArrowRight size={20} />
            </a>

            <a href="#sports" className="secondary-btn">
              Explore Sports
            </a>
          </div>
        </motion.div>

        <motion.div
          className="hero-visual"
          id="preview"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9 }}
        >
          <div className="glow" />

          <svg
            viewBox="0 0 400 420"
            className="jersey"
            aria-label="Custom jersey preview"
          >
            <defs>
              <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity=".2" />
                <stop offset="100%" stopColor="#000000" stopOpacity=".45" />
              </linearGradient>
            </defs>

            <path
              d="M135 45 L55 80 L12 160 L80 200
                 L105 155 L105 385 L295 385
                 L295 155 L320 200 L388 160
                 L345 80 L265 45
                 Q200 100 135 45 Z"
              fill={colour}
              stroke="#202020"
              strokeWidth="3"
            />

            <path
              d="M135 45 L55 80 L12 160 L80 200
                 L105 155 L105 385 L295 385
                 L295 155 L320 200 L388 160
                 L345 80 L265 45
                 Q200 100 135 45 Z"
              fill="url(#shade)"
            />

            <path
              d="M135 45 Q200 100 265 45
                 L250 65 Q200 120 150 65 Z"
              fill="#161616"
            />

            <path
              d="M105 210 L295 310 L295 345
                 L105 245 Z"
              fill="#111111"
              opacity=".8"
            />

            <path
              d="M105 260 L295 360 L295 375
                 L105 275 Z"
              fill="#111111"
              opacity=".5"
            />

            <text
              x="200" y="155"
              textAnchor="middle"
              fontSize="19"
              fontWeight="bold"
              fill="#111"
            >
              SPORTIFY
            </text>

            <text
              x="200" y="245"
              textAnchor="middle"
              fontSize="85"
              fontWeight="900"
              fill="white"
              stroke="#222"
              strokeWidth="1"
            >
              10
            </text>
          </svg>

          <div className="colour-picker">
            <p>TRY YOUR COLOUR</p>

            <div className="swatches">
              {[
                "#b5ff00", "#ff3434", "#2563eb",
                "#ffffff", "#9333ea", "#ff8c00"
              ].map((c) => (
                <button
                  key={c}
                  aria-label={`Select ${c}`}
                  className={colour === c ? "selected" : ""}
                  style={{ backgroundColor: c }}
                  onClick={() => setColour(c)}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      <section className="sports-section" id="sports">
        <span className="section-label">FIND YOUR GAME</span>
        <h2>SHOP BY SPORT</h2>

        <div className="sports-grid">
          {sports.map((sport) => (
            <motion.div
              className="sport-card"
              key={sport.name}
              whileHover={{ y: -8 }}
              role="button"
              tabIndex={0}
              onClick={() => {
                setCategory(sport.name);
                document.getElementById("products")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                    setCategory(sport.name);
                    document.getElementById("products")
                      ?.scrollIntoView({ behavior: "smooth" });
                }
              }}
            >
              <span className="sport-icon">{sport.icon}</span>
              <h3>{sport.name}</h3>
            </motion.div>
          ))}
        </div>
      </section>
      <Products
        category={category}
        onCategoryChange={setCategory}
        onCustomise={(product) => {
          setSelectedProduct(product);
          window.scrollTo(0, 0);
        }}
      />
      <section className="features-section" id="features">
        <span className="section-label">BUILT FOR ATHLETES</span>
        <h2>WHY SPORTIFY STUDIO?</h2>

        <div className="features-grid">
          <div className="feature-card">
            <Palette />
            <h3>Custom Designs</h3>
            <p>Make every jersey uniquely yours.</p>
          </div>

          <div className="feature-card">
            <Box />
            <h3>3D Configurator</h3>
            <p>Explore your design from every angle.</p>
          </div>

          <div className="feature-card">
            <Sparkles />
            <h3>AI Recommendations</h3>
            <p>Discover personalised design ideas.</p>
          </div>

          <div className="feature-card">
            <Truck />
            <h3>Easy Ordering</h3>
            <p>A simple and convenient ordering experience.</p>
          </div>
        </div>
      </section>

      <footer>
        <h3>SPORTIFY STUDIO</h3>
        <p>Your Sport. Your Style. Your Identity.</p>
        <p>© 2026 Sportify Studio | Student Project</p>
      </footer>

    </div>
  );
}

export default App;
