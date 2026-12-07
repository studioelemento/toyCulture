import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { trackAddToCart } from '../lib/analytics';
import {
  estimateDeliveryFee,
  fetchShippingQuote,
  resolveFreeShippingThreshold,
  sumCartWeightKg,
} from '../lib/shipping';

const CartContext = createContext();

const CART_STORAGE_KEY = 'toyculture_cart_items';

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (e) {
      console.error('Failed to load cart from localStorage', e);
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [quotedShippingFee, setQuotedShippingFee] = useState(null);
  const [shippingMeta, setShippingMeta] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  const showToast = (message) => {
    setToastMessage(message);
    const duration = typeof message === 'string' && /log in/i.test(message) ? 5000 : 3000;
    setTimeout(() => {
      setToastMessage(null);
    }, duration);
  };

  const addToCart = (product, quantity = 1) => {
    const stockCap = Number(product?.stockQTY ?? product?.stock);
    const isOutOfStock = product?.inStock === false || stockCap === 0;
    if (isOutOfStock) {
      showToast(`Sorry, "${product?.name || 'This item'}" is currently out of stock.`);
      return;
    }

    setCart((prevCart) => {
      const pId = product?.id || product?.slug;
      const existingIndex = prevCart.findIndex((item) => {
        const existingId = item.product?.id || item.product?.slug || item.id;
        return existingId === pId;
      });

      if (existingIndex > -1) {
        const updated = [...prevCart];
        const nextQty = updated[existingIndex].quantity + quantity;
        if (Number.isFinite(stockCap) && stockCap > 0 && nextQty > stockCap) {
          showToast(`Only ${stockCap} available for "${product?.name || 'this item'}".`);
          updated[existingIndex] = { ...updated[existingIndex], quantity: stockCap };
        } else {
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: nextQty,
          };
        }
        return updated;
      }

      const firstQty =
        Number.isFinite(stockCap) && stockCap > 0 ? Math.min(quantity, stockCap) : quantity;
      return [...prevCart, { product, quantity: firstQty }];
    });

    showToast(`"${product?.name || 'Product'}" has been added to your cart.`);
    trackAddToCart({
      id: product?.id,
      name: product?.name,
      price: product?.sellingPrice ?? product?.price,
      quantity,
    });
  };

  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => {
      const id = item.product?.id || item.product?.slug || item.id;
      return id !== productId;
    }));
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => {
        const id = item.product?.id || item.product?.slug || item.id;
        return id === productId ? { ...item, quantity: newQuantity } : item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const totalItemsCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  const subtotal = cart.reduce((sum, item) => {
    const p = item.product || item;
    const price = Number(p.sellingPrice ?? p.price ?? 0);
    return sum + price * (item.quantity || 1);
  }, 0);

  const totalWeightKg = useMemo(() => sumCartWeightKg(cart), [cart]);

  useEffect(() => {
    let alive = true;
    if (cart.length === 0 || subtotal === 0) {
      setQuotedShippingFee(0);
      return undefined;
    }

    const fallback = estimateDeliveryFee(subtotal);
    setQuotedShippingFee((prev) => (prev == null ? fallback : prev));

    const timer = setTimeout(async () => {
      try {
        const quote = await fetchShippingQuote({
          subtotal,
          totalWeightKg,
          items: cart.map((item) => {
            const p = item.product || item;
            return {
              quantity: item.quantity || 1,
              weight_kg: Number(p.weight_kg ?? 0.5) || 0.5,
            };
          }),
        });
        if (!alive) return;
        setQuotedShippingFee(Number(quote.delivery_fee) || 0);
        setShippingMeta(quote);
      } catch {
        if (!alive) return;
        setQuotedShippingFee(fallback);
      }
    }, 200);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [cart, subtotal, totalWeightKg]);

  const shippingFee =
    quotedShippingFee != null ? quotedShippingFee : estimateDeliveryFee(subtotal);

  const grandTotal = subtotal + shippingFee;
  const freeShippingThreshold = resolveFreeShippingThreshold(shippingMeta);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItemsCount,
        subtotal,
        shippingFee,
        grandTotal,
        totalWeightKg,
        shippingMeta,
        freeShippingThreshold,
        isCartOpen,
        setIsCartOpen,
        toggleCart: () => setIsCartOpen(!isCartOpen),
        toastMessage,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
