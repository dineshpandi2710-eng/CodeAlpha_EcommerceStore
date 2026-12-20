/* ==========================================================================
   NovaMart Client State (Cart + Auth Session + Formatters)
   ========================================================================== */

(function attachState() {
  const CART_KEY = 'novamart_cart_v1';
  const USER_KEY = 'novamart_user_v1';
  const COUPON_KEY = 'novamart_coupon_v1';

  const FREE_SHIPPING_THRESHOLD = 75;
  const STANDARD_SHIPPING_FEE = 7.99;
  const TAX_RATE = 0.08;

  const CATEGORIES = [
    'Electronics',
    'Fashion',
    'Home & Kitchen',
    'Beauty & Care',
    'Sports & Fitness',
    'Accessories',
  ];

  function formatMoney(amount) {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore quota errors
    }
  }

  // Cart Operations
  function getCart() {
    const items = readJson(CART_KEY, []);
    return Array.isArray(items) ? items : [];
  }

  function saveCart(items) {
    writeJson(CART_KEY, items);
    window.dispatchEvent(new CustomEvent('novamart:cart-updated', { detail: { items } }));
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  }

  function addToCart(product, quantity = 1) {
    const items = getCart();
    const id = String(product._id || product.id || product.productId);
    const maxStock = Number(product.stock ?? 99);
    const existing = items.find((i) => String(i.productId) === id);

    if (maxStock <= 0) {
      return { ok: false, message: 'This item is currently out of stock.' };
    }

    if (existing) {
      const nextQty = existing.quantity + Number(quantity);
      if (nextQty > maxStock) {
        existing.quantity = maxStock;
        saveCart(items);
        return { ok: true, limited: true, message: `Max stock (${maxStock}) reached in cart.` };
      }
      existing.quantity = nextQty;
      existing.stock = maxStock;
      existing.price = Number(product.price);
    } else {
      items.push({
        productId: id,
        name: product.name,
        price: Number(product.price),
        originalPrice: product.originalPrice ? Number(product.originalPrice) : null,
        image: product.image,
        category: product.category || '',
        stock: maxStock,
        quantity: Math.min(maxStock, Math.max(1, Number(quantity) || 1)),
      });
    }

    saveCart(items);
    return { ok: true, message: `Added "${product.name}" to your cart.` };
  }

  function updateCartQty(productId, quantity) {
    const items = getCart();
    const idx = items.findIndex((i) => String(i.productId) === String(productId));
    if (idx === -1) return;

    const qty = Number(quantity);
    if (qty <= 0) {
      items.splice(idx, 1);
    } else {
      const maxStock = Number(items[idx].stock || 99);
      items[idx].quantity = Math.min(maxStock, qty);
    }
    saveCart(items);
  }

  function removeFromCart(productId) {
    const items = getCart().filter((i) => String(i.productId) !== String(productId));
    saveCart(items);
  }

  function clearCart() {
    saveCart([]);
    setSavedCoupon('');
  }

  function getSavedCoupon() {
    return localStorage.getItem(COUPON_KEY) || '';
  }

  function setSavedCoupon(code) {
    if (code) {
      localStorage.setItem(COUPON_KEY, code.toUpperCase());
    } else {
      localStorage.removeItem(COUPON_KEY);
    }
  }

  function computeCartSummary(items = getCart()) {
    const subtotal = items.reduce((sum, it) => sum + Number(it.price) * Number(it.quantity), 0);
    const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + shippingFee + tax;
    return { subtotal, shippingFee, tax, total, freeShippingThreshold: FREE_SHIPPING_THRESHOLD };
  }

  // Auth Operations
  function getUser() {
    return readJson(USER_KEY, null);
  }

  function setSession(user, token) {
    if (token !== undefined) {
      window.API.setToken(token);
    }
    if (user) {
      writeJson(USER_KEY, user);
    } else {
      localStorage.removeItem(USER_KEY);
    }
    window.dispatchEvent(new CustomEvent('novamart:auth-updated', { detail: { user } }));
  }

  function clearSession() {
    window.API.setToken('');
    localStorage.removeItem(USER_KEY);
    window.dispatchEvent(new CustomEvent('novamart:auth-updated', { detail: { user: null } }));
  }

  async function refreshSession() {
    try {
      const data = await window.API.get('/api/auth/me');
      if (data?.user) {
        setSession(data.user);
        return data.user;
      }
    } catch {
      if (window.API.getToken() || getUser()) {
        clearSession();
      }
    }
    return null;
  }

  window.Store = {
    CATEGORIES,
    FREE_SHIPPING_THRESHOLD,
    formatMoney,
    escapeHtml,
    getCart,
    getCartCount,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getSavedCoupon,
    setSavedCoupon,
    computeCartSummary,
    getUser,
    setSession,
    clearSession,
    refreshSession,
  };
})();
