import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storageService } from "../services";
import { calculateShipping } from "../utils/formatters";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();

  return (
    <ScopedCartProvider
      key={user?.id ?? "guest"}
      accountId={user?.id ?? "guest"}
    >
      {children}
    </ScopedCartProvider>
  );
}

function ScopedCartProvider({ children, accountId }) {
  const CART_STORAGE_KEY = `sportify-cart-${accountId}`;
  const [items, setItems] = useState(() => storageService.get(CART_STORAGE_KEY, []));

  useEffect(() => {
    storageService.set(CART_STORAGE_KEY, items);
  }, [items]);

  const addItem = useCallback((item) => {
    const newItem = {
      ...item,
      cartId: item.cartId || crypto.randomUUID(),
      quantity: Math.max(1, Math.min(100, Number(item.quantity) || 1))
    };
    newItem.totalPrice =
  Math.round(newItem.unitPrice * newItem.quantity * 100) / 100;

    setItems((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

  const removeItem = useCallback((cartId) => {
    setItems((prev) => prev.filter((item) => item.cartId !== cartId));
  }, []);

  const updateQuantity = useCallback((cartId, quantity) => {
    const safeQty = Math.max(
      1,
      Math.min(100, Math.trunc(Number(quantity) || 1))
    );

    setItems((prev) =>
      prev.map((item) => {
        if (item.cartId !== cartId) return item;

        const roster =
          item.designSnapshot?.teamRoster ??
          item.teamRoster ??
          [];

        if (roster.length > 0) return item;

        return {
          ...item,
          quantity: safeQty,
          totalPrice: item.unitPrice * safeQty,
          ...(item.designSnapshot
            ? {
                designSnapshot: {
                  ...item.designSnapshot,
                  quantity: safeQty
                }
              }
            : {})
        };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = Math.round(
      items.reduce(
        (sum, item) =>
          sum + Math.round(item.unitPrice * item.quantity * 100) / 100,
        0
      ) * 100
    ) / 100;
    const shipping = calculateShipping(subtotal);
    const total = subtotal + shipping;
    return { count, subtotal, shipping, total };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...totals,
        addItem,
        removeItem,
        updateQuantity,
        clearCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}