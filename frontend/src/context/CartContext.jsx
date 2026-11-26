import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (product, quantity = 1, variant = null, selectedOffer = null) => {
    setItems((prev) => {
      const pId = product._id || product.id;
      const vId = variant?._id || variant?.id || null;
      const oId = selectedOffer?.id || null;

      const cartItemId = oId 
        ? `${pId}-${vId || 'default'}-${oId}` 
        : (vId ? `${pId}-${vId}` : pId);

      const itemPrice = selectedOffer ? Number(selectedOffer.basePrice) : (variant ? Number(variant.price) : Number(product.price));
      const sellerName = selectedOffer?.sellerName || product.merchant?.businessName || 'LUXE Official';
      const fulfillmentType = selectedOffer?.fulfillmentType || (selectedOffer?.isBuyBoxWinner ? 'WAREHOUSE' : 'DIRECT');

      const existing = prev.find((i) => (i.cartItemId || i._id) === cartItemId);
      if (existing) {
        return prev.map((i) =>
          (i.cartItemId || i._id) === cartItemId ? { ...i, quantity: i.quantity + quantity } : i
        );
      }

      return [
        ...prev,
        {
          ...product,
          _id: pId,
          cartItemId,
          productId: pId,
          variantId: vId,
          variantTitle: variant?.title || null,
          sellerOfferId: oId,
          sellerName,
          fulfillmentType,
          price: itemPrice,
          quantity,
        },
      ];
    });
  };

  const removeFromCart = (cartItemId) => {
    setItems((prev) => prev.filter((i) => (i.cartItemId || i._id) !== cartItemId));
  };

  const updateQuantity = (cartItemId, quantity) => {
    if (quantity <= 0) return removeFromCart(cartItemId);
    setItems((prev) =>
      prev.map((i) => ((i.cartItemId || i._id) === cartItemId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => setItems([]);

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, total, itemCount }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
