(function initCheckout() {
  const { escapeHtml, formatMoney } = window.Store;
  const { initLayout, refreshIcons, showToast, setButtonLoading } = window.UI;

  initLayout('checkout');

  const root = document.getElementById('checkout-root');
  const activeCoupon = window.Store.getSavedCoupon();
  let serverTotals = null;

  async function init() {
    const items = window.Store.getCart();
    if (!items.length) {
      root.innerHTML = `
        <div class="empty-state" style="margin:40px 0 72px;">
          <div class="empty-icon"><i data-lucide="shopping-bag" style="width:28px;height:28px;"></i></div>
          <h3>Nothing to check out yet</h3>
          <p>Add some products to your shopping cart before proceeding to checkout.</p>
          <a href="/products.html" class="btn btn-primary btn-lg">Browse Products</a>
        </div>
      `;
      refreshIcons();
      return;
    }

    const user = await window.Store.refreshSession();
    if (!user) {
      root.innerHTML = `
        <div class="empty-state" style="margin:40px 0 72px;">
          <div class="empty-icon"><i data-lucide="lock" style="width:28px;height:28px;"></i></div>
          <h3>Sign in required for checkout</h3>
          <p>Please sign in or create a free NovaMart account to complete your order and track shipping updates.</p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="/auth.html?redirect=/checkout.html" class="btn btn-primary btn-lg">Sign In / Register</a>
            <a href="/cart.html" class="btn btn-secondary btn-lg">Back to Cart</a>
          </div>
        </div>
      `;
      refreshIcons();
      return;
    }

    try {
      const preview = await window.API.post('/api/orders/preview', {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        couponCode: activeCoupon,
      });
      serverTotals = preview.totals;
    } catch (err) {
      root.innerHTML = `
        <div class="alert alert-error mt-4">${escapeHtml(err.message)}</div>
        <a href="/cart.html" class="btn btn-secondary mb-3">Return to Cart</a>
      `;
      refreshIcons();
      return;
    }

    renderForm(user, items);
  }

  function renderForm(user, items) {
    const addr = user.address || {};
    const t = serverTotals;

    root.innerHTML = `
      <form id="checkout-form" class="two-col-layout">
        <div style="display:flex;flex-direction:column;gap:22px;">
          <div id="checkout-alert"></div>

          <!-- Customer Details -->
          <div class="card">
            <h2 class="card-title">
              <i data-lucide="user" style="width:20px;height:20px;color:var(--primary);"></i>
              1. Customer Details
            </h2>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="co-fullName">Full Name *</label>
                <input class="form-control" id="co-fullName" required minlength="2" value="${escapeHtml(user.name || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="co-phone">Phone Number *</label>
                <input class="form-control" id="co-phone" required minlength="6" placeholder="+1 (555) 123-4567" value="${escapeHtml(user.phone || '')}" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="co-email">Email Address *</label>
                <input class="form-control" id="co-email" type="email" required value="${escapeHtml(user.email || '')}" />
              </div>
            </div>
          </div>

          <!-- Shipping Address -->
          <div class="card">
            <h2 class="card-title">
              <i data-lucide="map-pin" style="width:20px;height:20px;color:var(--primary);"></i>
              2. Shipping Address
            </h2>
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label" for="co-street">Street Address / Apt *</label>
                <input class="form-control" id="co-street" required minlength="4" placeholder="123 Main Street, Apt 4B" value="${escapeHtml(addr.street || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="co-city">City *</label>
                <input class="form-control" id="co-city" required minlength="2" placeholder="San Francisco" value="${escapeHtml(addr.city || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="co-state">State / Province *</label>
                <input class="form-control" id="co-state" required minlength="2" placeholder="CA" value="${escapeHtml(addr.state || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="co-postalCode">Postal / ZIP Code *</label>
                <input class="form-control" id="co-postalCode" required minlength="3" placeholder="94105" value="${escapeHtml(addr.postalCode || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="co-country">Country *</label>
                <input class="form-control" id="co-country" required value="${escapeHtml(addr.country || 'United States')}" />
              </div>
              <div class="form-group full">
                <label class="form-label" for="co-notes">Delivery Notes (Optional)</label>
                <textarea class="form-control" id="co-notes" placeholder="Leave package at front door, call upon arrival, etc."></textarea>
              </div>
            </div>
          </div>

          <!-- Payment Method -->
          <div class="card">
            <h2 class="card-title">
              <i data-lucide="credit-card" style="width:20px;height:20px;color:var(--primary);"></i>
              3. Payment Method
            </h2>
            <div class="payment-options" id="payment-options">
              <label class="payment-option selected">
                <input type="radio" name="paymentMethod" value="Card" checked />
                <i data-lucide="credit-card" style="width:22px;height:22px;"></i>
                <span>Credit / Debit Card</span>
              </label>
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="UPI" />
                <i data-lucide="smartphone" style="width:22px;height:22px;"></i>
                <span>UPI / Instant Pay</span>
              </label>
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="Cash on Delivery" />
                <i data-lucide="banknote" style="width:22px;height:22px;"></i>
                <span>Cash on Delivery</span>
              </label>
            </div>
            <p class="form-hint mt-2">
              <i data-lucide="info" style="width:13px;height:13px;vertical-align:middle;"></i>
              Demo checkout — no real card details are collected or charged.
            </p>
          </div>
        </div>

        <!-- Summary Sidebar -->
        <aside class="card summary-card">
          <h2 class="card-title">
            <i data-lucide="package" style="width:20px;height:20px;color:var(--accent);"></i>
            Order Summary (${window.Store.getCartCount()})
          </h2>

          <div style="display:flex;flex-direction:column;gap:12px;max-height:280px;overflow-y:auto;margin-bottom:18px;padding-right:4px;">
            ${items
              .map(
                (it) => `
                <div style="display:flex;gap:10px;align-items:center;">
                  <img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.name)}" style="width:52px;height:52px;border-radius:8px;object-fit:cover;border:1px solid var(--border);flex-shrink:0;" />
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:0.84rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(it.name)}</div>
                    <div style="font-size:0.78rem;color:var(--text-muted);">Qty ${it.quantity} &times; ${formatMoney(it.price)}</div>
                  </div>
                  <strong style="font-size:0.88rem;">${formatMoney(it.price * it.quantity)}</strong>
                </div>
              `
              )
              .join('')}
          </div>

          <div class="summary-row"><span>Subtotal</span><strong>${formatMoney(t.subtotal)}</strong></div>
          ${
            t.discountAmount > 0
              ? `<div class="summary-row text-success"><span>Coupon (${escapeHtml(t.couponCode)})</span><strong>−${formatMoney(t.discountAmount)}</strong></div>`
              : ''
          }
          <div class="summary-row"><span>Shipping</span><strong>${t.shippingFee === 0 ? '<span class="text-success">FREE</span>' : formatMoney(t.shippingFee)}</strong></div>
          <div class="summary-row"><span>Tax (8%)</span><strong>${formatMoney(t.tax)}</strong></div>
          <div class="summary-row total"><span>Total Due</span><span class="text-gradient">${formatMoney(t.totalAmount)}</span></div>

          <button type="submit" class="btn btn-primary btn-lg btn-block mt-2" id="place-order-btn">
            <i data-lucide="check-circle-2" style="width:18px;height:18px;"></i>
            Place Order &bull; ${formatMoney(t.totalAmount)}
          </button>
          <a href="/cart.html" class="btn btn-ghost btn-sm btn-block mt-1">Return to Cart</a>
        </aside>
      </form>
    `;

    root.querySelectorAll('.payment-option').forEach((label) => {
      label.addEventListener('click', () => {
        root.querySelectorAll('.payment-option').forEach((l) => l.classList.remove('selected'));
        label.classList.add('selected');
        label.querySelector('input').checked = true;
      });
    });

    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('checkout-alert');
      alertBox.innerHTML = '';
      const btn = document.getElementById('place-order-btn');

      const paymentMethod =
        document.querySelector('input[name="paymentMethod"]:checked')?.value || 'Card';

      const payload = {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customerInfo: {
          fullName: document.getElementById('co-fullName').value.trim(),
          email: document.getElementById('co-email').value.trim(),
          phone: document.getElementById('co-phone').value.trim(),
        },
        shippingAddress: {
          street: document.getElementById('co-street').value.trim(),
          city: document.getElementById('co-city').value.trim(),
          state: document.getElementById('co-state').value.trim(),
          postalCode: document.getElementById('co-postalCode').value.trim(),
          country: document.getElementById('co-country').value.trim(),
        },
        paymentMethod,
        couponCode: t.couponCode || '',
        notes: document.getElementById('co-notes').value.trim(),
      };

      setButtonLoading(btn, true, 'Placing Order...');
      try {
        const res = await window.API.post('/api/orders', payload);
        window.Store.clearCart();
        showToast('Order placed successfully!', 'success');
        renderConfirmation(res.order);
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error"><i data-lucide="alert-circle" style="width:18px;height:18px;flex-shrink:0;"></i><span>${escapeHtml(err.message)}</span></div>`;
        showToast(err.message, 'error');
        setButtonLoading(btn, false);
        refreshIcons();
      }
    });

    refreshIcons();
  }

  function renderConfirmation(order) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    root.innerHTML = `
      <div class="card confirmation-card">
        <div class="success-circle">
          <i data-lucide="check-circle-2" style="width:40px;height:40px;"></i>
        </div>
        <span class="badge badge-success mb-2">Order Confirmed</span>
        <h2 style="font-size:1.9rem;font-weight:800;margin-bottom:8px;">Thank you, ${escapeHtml(order.customerInfo.fullName)}!</h2>
        <p style="color:var(--text-secondary);max-width:480px;margin:0 auto 24px;">
          Your order <strong>${escapeHtml(order.orderNumber)}</strong> has been received and saved to your account. We'll prepare it for shipment right away.
        </p>

        <div style="text-align:left;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:20px;margin-bottom:24px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin-bottom:16px;font-size:0.86rem;">
            <div><span class="text-muted">Order Number</span><div style="font-weight:700;">${escapeHtml(order.orderNumber)}</div></div>
            <div><span class="text-muted">Payment Method</span><div style="font-weight:700;">${escapeHtml(order.paymentMethod)}</div></div>
            <div><span class="text-muted">Status</span><div>${window.UI.renderStatusBadge(order.status)}</div></div>
            <div><span class="text-muted">Total Paid</span><div style="font-weight:800;color:var(--primary);">${formatMoney(order.totalAmount)}</div></div>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:12px;font-size:0.86rem;color:var(--text-secondary);">
            <strong>Shipping To:</strong>
            ${escapeHtml(order.shippingAddress.street)}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} ${escapeHtml(order.shippingAddress.postalCode)}, ${escapeHtml(order.shippingAddress.country)}
          </div>
        </div>

        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <a href="/profile.html?tab=orders" class="btn btn-primary btn-lg">
            <i data-lucide="package" style="width:18px;height:18px;"></i> View Order History
          </a>
          <a href="/products.html" class="btn btn-secondary btn-lg">Continue Shopping</a>
        </div>
      </div>
    `;
    refreshIcons();
  }

  init();
})();
