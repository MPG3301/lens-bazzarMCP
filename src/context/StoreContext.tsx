import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CartItem, ParentProductDTO } from '../../packages/shared/types';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'error';
}

export interface OrderTemplate {
  id: string;
  name: string;
  items: CartItem[];
  savedAt: string;
}

interface StoreContextValue {
  cartItems: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  savedProductIds: string[];
  toggleSavedProduct: (productId: string, productName?: string) => void;
  compareProducts: ParentProductDTO[];
  toggleCompareProduct: (product: ParentProductDTO) => void;
  removeCompareProduct: (productId: string) => void;
  clearCompare: () => void;
  isCompareModalOpen: boolean;
  setIsCompareModalOpen: (open: boolean) => void;
  orderTemplates: OrderTemplate[];
  saveCurrentAsTemplate: (name: string) => void;
  loadTemplateIntoCart: (templateId: string) => void;
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'lb_cart_v1';
const SAVED_STORAGE_KEY = 'lb_saved_v1';
const TEMPLATES_STORAGE_KEY = 'lb_templates_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [savedProductIds, setSavedProductIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [orderTemplates, setOrderTemplates] = useState<OrderTemplate[]>(() => {
    try {
      const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [compareProducts, setCompareProducts] = useState<ParentProductDTO[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedProductIds));
    } catch {
      // ignore
    }
  }, [savedProductIds]);

  useEffect(() => {
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(orderTemplates));
    } catch {
      // ignore
    }
  }, [orderTemplates]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const addToCart = useCallback(
    (item: CartItem) => {
      setCartItems((prev) => {
        const existing = prev.find((p) => p.variantId === item.variantId);
        if (existing) {
          return prev.map((p) =>
            p.variantId === item.variantId
              ? { ...p, quantity: p.quantity + item.quantity, tradeUnitPrice: item.tradeUnitPrice ?? p.tradeUnitPrice }
              : p
          );
        }
        return [...prev, item];
      });
      showToast({
        title: `Added ${item.productName}`,
        description: `${item.manufacturerSku} · Qty ${item.quantity}`,
        tone: 'success',
      });
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((p) => p.variantId !== variantId));
      return;
    }
    setCartItems((prev) =>
      prev.map((p) => (p.variantId === variantId ? { ...p, quantity } : p))
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCartItems((prev) => prev.filter((p) => p.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const toggleSavedProduct = useCallback(
    (productId: string, productName?: string) => {
      setSavedProductIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast({
          title: exists ? 'Removed from saved products' : 'Saved to shortlist',
          description: productName,
          tone: 'info',
        });
        return next;
      });
    },
    [showToast]
  );

  const toggleCompareProduct = useCallback(
    (product: ParentProductDTO) => {
      setCompareProducts((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        if (exists) {
          return prev.filter((p) => p.id !== product.id);
        }
        if (prev.length >= 3) {
          showToast({
            title: 'Comparison limit reached',
            description: 'Compare up to 3 contact lens portfolios at a time.',
            tone: 'info',
          });
          return prev;
        }
        showToast({
          title: 'Added to comparison',
          description: product.name,
          tone: 'info',
        });
        return [...prev, product];
      });
    },
    [showToast]
  );

  const removeCompareProduct = useCallback((productId: string) => {
    setCompareProducts((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareProducts([]);
    setIsCompareModalOpen(false);
  }, []);

  const saveCurrentAsTemplate = useCallback(
    (name: string) => {
      if (!cartItems.length) return;
      const trimmed = name.trim() || `Template ${orderTemplates.length + 1}`;
      setOrderTemplates((prev) => [
        {
          id: `tpl-${Date.now()}`,
          name: trimmed,
          items: cartItems,
          savedAt: new Date().toISOString(),
        },
        ...prev.slice(0, 9),
      ]);
      showToast({
        title: 'Order template saved',
        description: `"${trimmed}" saved for quick reorder.`,
        tone: 'success',
      });
    },
    [cartItems, orderTemplates.length, showToast]
  );

  const loadTemplateIntoCart = useCallback(
    (templateId: string) => {
      const tpl = orderTemplates.find((t) => t.id === templateId);
      if (!tpl) return;
      setCartItems(tpl.items);
      setIsCartOpen(true);
      showToast({
        title: 'Loaded order template',
        description: tpl.name,
        tone: 'info',
      });
    },
    [orderTemplates, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        cartItems,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        savedProductIds,
        toggleSavedProduct,
        compareProducts,
        toggleCompareProduct,
        removeCompareProduct,
        clearCompare,
        isCompareModalOpen,
        setIsCompareModalOpen,
        orderTemplates,
        saveCurrentAsTemplate,
        loadTemplateIntoCart,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
