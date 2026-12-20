(function initCartPage() {
  const { escapeHtml, formatMoney } = window.Store;
  const { initLayout, refreshIcons, showToast, confirmDialog } = window.UI;

  initLayout('cart');

  const root = document.getElementById('cart-page-root');
  let activeCoupon = window.Store.getSavedCoupon();
  let serverTotals = null;
  let couponFeedback = '';
  let couponIsError = false;

  async function syncTotalsWithServer() {
    const items = window.Store.getCart();
    if (!items.length) {
      serverTotals = null;
      return;
    }
    try {
      const data = await window.API.post('/api/orders/preview', {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        couponCode: activeCoupon,
      });
      serverTotals = data.totals;
      if (data.totals.couponInvalid && activeCoupon) {
        couponFeedback = data.totals.couponMessage;
        couponIsError = true;
      } else if (data.totals.couponCode) {
        couponFeedback = data.totals.couponMessage;
        couponIsError = false;
        window.Store.setSavedCoupon(data.totals.couponCode);
      } else {
        couponFeedback = '';
        couponIsError = false;
      }
    } catch (err) {
      couponFeedback = err.message;
      couponIsError = true;
      serverTotals = null;
    }
  }

  async function render() {
    const items = window.Store.getCart();

    if (!items.length) {
      root.innerHTML = `
        <div class="empty-state" style="margin:40px 0 72px;">
          <div class="empty-icon"><i data-lucide="shopping-cart" style="width:28px;height:28px;"></i></div>
          <h3>Your cart is currently empty</h3>
          <p>Looks like you haven't added any products yet. Explore our latest deals and featured collections!</p>
          <a href="/products.html" class="btn btn-primary btn-lg">
            <i data-lucide="shopping-bag" style="width:18px;height:18px;"></i>
            Start Shopping
          </a>
        </div>
      `;
      refreshIcons();
      return;
    }

    const fallback = window.Store.computeCartSummary(items);
    const t = serverTotals || {
      subtotal: fallback.subtotal,
      discountAmount: 0,
      shippingFee: fallback.shippingFee,
      tax: fallback.tax,
      totalAmount: fallback.total,
      freeShippingThreshold: fallback.freeShippingThreshold,
      couponCode: '',
    };

    const remainingForFree = Math.max(0, t.freeShippingThreshold - Math.max(0, t.subtotal - t.discountAmount));
    const progressPct = Math.min(100, ((t.subtotal - t.discountAmount) / t.freeShippingThreshold) * 100);

    root.innerHTML = `
      <div class="two-col-layout">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
            <h2 class="card-title" style="margin:0;">
              <i data-lucide="shopping-bag" style="width:20px;height:20px;color:var(--primary);"></i>
              Cart Items (${window.Store.getCartCount()})
            </h2>
            <button type="button" class="btn btn-ghost btn-sm text-danger" id="clear-cart-btn">
              <i data-lucide="trash-2" style="width:15px;height:15px;"></i> Clear Cart
            </button>
          </div>

          <div class="shipping-progress">
            ${
              remainingForFree > 0
                ? `Add <strong>${formatMoney(remainingForFree)}</strong> more to unlock <strong>FREE Express Shipping!</strong>`
                : `<i data-lucide="check-circle-2" style="width:14px;height:14px;vertical-align:middle;"></i> Congratulations! You unlocked <strong>FREE Express Shipping</strong>.`
            }
            <div class="progress-track">
              <div class="progress-fill" style="width:${progressPct}%"></div>
            </div>
          </div>

          <div>
            ${items
              .map(
                (item) => `
                <div class="cart-item" data-id="${escapeHtml(item.productId)}">
                  <a href="/product.html?id=${encodeURIComponent(item.productId)}">
                    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="cart-item-img" />
                  </a>
                  <div class="cart-item-info">
                    <h3><a href="/product.html?id=${encodeURIComponent(item.productId)}">${escapeHtml(item.name)}</a></h3>
                    <div class="cart-item-meta">
                      ${escapeHtml(item.category || 'Product')} &bull; Unit Price: <strong>${formatMoney(item.price)}</strong>
                    </div>
                    <div class="cart-item-controls">
                      <div class="qty-picker" style="border-width:1px;">
                        <button type="button" class="qty-btn" style="width:34px;height:34px;" data-dec="${escapeHtml(item.productId)}">−</button>
                        <span class="qty-value" style="min-width:34px;font-size:0.9rem;">${item.quantity}</span>
                        <button type="button" class="qty-btn" style="width:34px;height:34px;" data-inc="${escapeHtml(item.productId)}">+</button>
                      </div>
                      <button type="button" class="btn-ghost btn-sm text-danger" data-remove="${escapeHtml(item.productId)}" style="padding:6px 10px;">
                        <i data-lucide="trash-2" style="width:14px;height:14px;"></i> Remove
                      </button>
                    </div>
                  </div>
                  <div class="cart-item-right">
                    <span class="cart-line-total">${formatMoney(item.price * item.quantity)}</span>
                    <span style="font-size:0.75rem;color:var(--text-muted);">${item.stock ? `${item.stock} in stock` : 'Available'}</span>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>

          <div class="mt-3">
            <a href="/products.html" class="btn btn-secondary btn-sm">
              <i data-lucide="arrow-left" style="width:15px;height:15px;"></i> Continue Shopping
            </a>
          </div>
        </div>

        <aside class="card summary-card">
          <h2 class="card-title">
            <i data-lucide="receipt" style="width:20px;height:20px;color:var(--accent);"></i>
            Order Summary
          </h2>

          <div class="summary-row">
            <span>Subtotal</span>
            <strong>${formatMoney(t.subtotal)}</strong>
          </div>
          ${
            t.discountAmount > 0
              ? `
              <div class="summary-row text-success">
                <span>Discount (${escapeHtml(t.couponCode)})</span>
                <strong>−${formatMoney(t.discountAmount)}</strong>
              </div>
            `
              : ''
          }
          <div class="summary-row">
            <span>Shipping</span>
            <strong>${t.shippingFee === 0 ? '<span class="text-success">FREE</span>' : formatMoney(t.shippingFee)}</strong>
          </div>
          <div class="summary-row">
            <span>Estimated Tax (8%)</span>
            <strong>${formatMoney(t.tax)}</strong>
          </div>
          <div class="summary-row total">
            <span>Total</span>
            <span class="text-gradient">${formatMoney(t.totalAmount)}</span>
          </div>

          <form id="coupon-form" class="coupon-row">
            <input type="text" class="form-control" id="coupon-input" placeholder="Coupon (e.g. NOVA10)" value="${escapeHtml(activeCoupon)}" />
            <button type="submit" class="btn btn-soft btn-sm">Apply</button>
          </form>
          ${
            couponFeedback
              ? `<p style="font-size:0.78rem;margin-bottom:14px;color:${couponIsError ? 'var(--danger)' : 'var(--success)'};">${escapeHtml(couponFeedback)}</p>`
              : `<p class="form-hint" style="margin-bottom:14px;">Try <strong>NOVA10</strong> (10% off) or <strong>SAVE20</strong> ($20 off $100+).</p>`
          }

          <a href="/checkout.html" class="btn btn-primary btn-lg btn-block">
            Proceed to Checkout
            <i data-lucide="arrow-right" style="width:18px;height:18px;"></i>
          </a>
          <p class="form-hint mt-2" style="text-align:center;">
            <i data-lucide="lock" style="width:12px;height:12px;vertical-align:middle;"></i>
            Secure server-verified pricing at checkout
          </p>
        </aside>
      </div>
    `;

    root.querySelectorAll('[data-dec]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.dec;
        const item = window.Store.getCart().find((i) => String(i.productId) === String(id));
        if (!item) return;
        if (item.quantity <= 1) {
          window.Store.removeFromCart(id);
          showToast(`Removed "${item.name}" from cart.`, 'info');
        } else {
          window.Store.updateCartQty(id, item.quantity - 1);
        }
        await syncTotalsWithServer();
        render();
      })
    );

    root.querySelectorAll('[data-inc]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.inc;
        const item = window.Store.getCart().find((i) => String(i.productId) === String(id));
        if (!item) return;
        if (item.stock && item.quantity >= item.stock) {
          showToast(`Maximum available stock (${item.stock}) reached.`, 'info');
          return;
        }
        window.Store.updateCartQty(id, item.quantity + 1);
        await syncTotalsWithServer();
        render();
      })
    );

    root.querySelectorAll('[data-remove]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.remove;
        const item = window.Store.getCart().find((i) => String(i.productId) === String(id));
        window.Store.removeFromCart(id);
        showToast(`Removed "${item?.name || 'item'}" from cart.`, 'info');
        await syncTotalsWithServer();
        render();
      })
    );

    document.getElementById('clear-cart-btn')?.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Clear Shopping Cart?',
        message: 'All items in your cart will be removed.',
        confirmText: 'Clear Cart',
        danger: true,
      });
      if (!ok) return;
      window.Store.clearCart();
      activeCoupon = '';
      couponFeedback = '';
      serverTotals = null;
      showToast('Shopping cart cleared.', 'info');
      render();
    });

    document.getElementById('coupon-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      activeCoupon = document.getElementById('coupon-input').value.trim().toUpperCase();
      if (!activeCoupon) {
        window.Store.setSavedCoupon('');
        couponFeedback = '';
      }
      await syncTotalsWithServer();
      render();
      if (couponFeedback) {
        showToast(couponFeedback, couponIsError ? 'error' : 'success');
      }
    });

    refreshIcons();
  }

  syncTotalsWithServer().then(render);
})();
