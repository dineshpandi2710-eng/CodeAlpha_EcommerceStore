(function initProfilePage() {
  const { escapeHtml, formatMoney } = window.Store;
  const { initLayout, refreshIcons, showToast, setButtonLoading, renderStatusBadge } = window.UI;

  initLayout('profile');

  const root = document.getElementById('profile-root');
  const params = new URLSearchParams(window.location.search);
  let activeTab = params.get('tab') === 'orders' ? 'orders' : params.get('tab') === 'security' ? 'security' : 'profile';
  let currentUser = null;

  async function init() {
    currentUser = await window.Store.refreshSession();
    if (!currentUser) {
      root.innerHTML = `
        <div class="empty-state" style="margin:40px 0 72px;">
          <div class="empty-icon"><i data-lucide="user-x" style="width:28px;height:28px;"></i></div>
          <h3>Sign in to view your profile</h3>
          <p>Access your saved shipping address, security settings, and full order history.</p>
          <a href="/auth.html?redirect=/profile.html" class="btn btn-primary btn-lg">Sign In / Register</a>
        </div>
      `;
      refreshIcons();
      return;
    }
    renderShell();
    switchTab(activeTab);
  }

  function renderShell() {
    const initials = String(currentUser.name || 'U')
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    root.innerHTML = `
      <div class="profile-layout">
        <aside class="card">
          <div class="profile-avatar">${escapeHtml(initials)}</div>
          <h2 style="font-size:1.15rem;font-weight:800;">${escapeHtml(currentUser.name)}</h2>
          <p style="font-size:0.84rem;color:var(--text-muted);word-break:break-all;">${escapeHtml(currentUser.email)}</p>
          <div class="mt-1">
            <span class="badge ${currentUser.role === 'admin' ? 'badge-accent' : 'badge-primary'}">
              ${currentUser.role === 'admin' ? 'Store Admin' : 'Verified Member'}
            </span>
          </div>

          <div class="side-nav">
            <button type="button" class="side-nav-btn" data-tab="profile">
              <i data-lucide="user" style="width:17px;height:17px;"></i> Profile &amp; Address
            </button>
            <button type="button" class="side-nav-btn" data-tab="orders">
              <i data-lucide="package" style="width:17px;height:17px;"></i> Order History
            </button>
            <button type="button" class="side-nav-btn" data-tab="security">
              <i data-lucide="lock" style="width:17px;height:17px;"></i> Security &amp; Password
            </button>
            ${
              currentUser.role === 'admin'
                ? `<a href="/admin.html" class="side-nav-btn"><i data-lucide="layout-dashboard" style="width:17px;height:17px;"></i> Admin Dashboard</a>`
                : ''
            }
            <button type="button" class="side-nav-btn text-danger" id="profile-logout-btn">
              <i data-lucide="log-out" style="width:17px;height:17px;"></i> Log Out
            </button>
          </div>
        </aside>

        <section id="profile-tab-content"></section>
      </div>
    `;

    root.querySelectorAll('[data-tab]').forEach((btn) =>
      btn.addEventListener('click', () => switchTab(btn.dataset.tab))
    );

    document.getElementById('profile-logout-btn').addEventListener('click', async () => {
      try {
        await window.API.post('/api/auth/logout');
      } catch {
        // Ignore
      }
      window.Store.clearSession();
      showToast('Logged out successfully.', 'info');
      window.location.href = '/';
    });

    refreshIcons();
  }

  function switchTab(tab) {
    activeTab = tab;
    root.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    const content = document.getElementById('profile-tab-content');
    if (tab === 'orders') renderOrdersTab(content);
    else if (tab === 'security') renderSecurityTab(content);
    else renderProfileTab(content);
  }

  function renderProfileTab(content) {
    const addr = currentUser.address || {};
    content.innerHTML = `
      <div class="card">
        <h2 class="card-title">
          <i data-lucide="user-pen" style="width:20px;height:20px;color:var(--primary);"></i>
          Personal Details &amp; Shipping Address
        </h2>
        <div id="profile-alert"></div>
        <form id="profile-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="pf-name">Full Name</label>
              <input class="form-control" id="pf-name" required minlength="2" value="${escapeHtml(currentUser.name || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-email">Email Address</label>
              <input class="form-control" id="pf-email" value="${escapeHtml(currentUser.email || '')}" disabled style="background:var(--surface);" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="pf-phone">Phone Number</label>
              <input class="form-control" id="pf-phone" placeholder="+1 (555) 123-4567" value="${escapeHtml(currentUser.phone || '')}" />
            </div>
            <div class="form-group full">
              <label class="form-label" for="pf-street">Street Address</label>
              <input class="form-control" id="pf-street" placeholder="123 Main Street" value="${escapeHtml(addr.street || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-city">City</label>
              <input class="form-control" id="pf-city" value="${escapeHtml(addr.city || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-state">State / Province</label>
              <input class="form-control" id="pf-state" value="${escapeHtml(addr.state || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-postalCode">Postal Code</label>
              <input class="form-control" id="pf-postalCode" value="${escapeHtml(addr.postalCode || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pf-country">Country</label>
              <input class="form-control" id="pf-country" value="${escapeHtml(addr.country || 'United States')}" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary mt-2" id="pf-save-btn">
            <i data-lucide="save" style="width:17px;height:17px;"></i> Save Changes
          </button>
        </form>
      </div>
    `;
    refreshIcons();

    document.getElementById('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('pf-save-btn');
      const alertBox = document.getElementById('profile-alert');
      alertBox.innerHTML = '';
      setButtonLoading(btn, true, 'Saving...');

      try {
        const res = await window.API.put('/api/auth/profile', {
          name: document.getElementById('pf-name').value.trim(),
          phone: document.getElementById('pf-phone').value.trim(),
          address: {
            street: document.getElementById('pf-street').value.trim(),
            city: document.getElementById('pf-city').value.trim(),
            state: document.getElementById('pf-state').value.trim(),
            postalCode: document.getElementById('pf-postalCode').value.trim(),
            country: document.getElementById('pf-country').value.trim(),
          },
        });
        currentUser = res.user;
        window.Store.setSession(currentUser);
        alertBox.innerHTML = `<div class="alert alert-success">${escapeHtml(res.message)}</div>`;
        showToast(res.message, 'success');
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  }

  function renderSecurityTab(content) {
    content.innerHTML = `
      <div class="card">
        <h2 class="card-title">
          <i data-lucide="shield" style="width:20px;height:20px;color:var(--primary);"></i>
          Change Password
        </h2>
        <div id="sec-alert"></div>
        <form id="password-form" style="max-width:440px;">
          <div class="form-group">
            <label class="form-label" for="pw-current">Current Password</label>
            <input type="password" class="form-control" id="pw-current" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="pw-new">New Password (min 6 characters)</label>
            <input type="password" class="form-control" id="pw-new" required minlength="6" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pw-confirm">Confirm New Password</label>
            <input type="password" class="form-control" id="pw-confirm" required minlength="6" />
          </div>
          <button type="submit" class="btn btn-primary mt-1" id="pw-save-btn">Update Password</button>
        </form>
      </div>
    `;
    refreshIcons();

    document.getElementById('password-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('sec-alert');
      alertBox.innerHTML = '';
      const newPw = document.getElementById('pw-new').value;
      const confirmPw = document.getElementById('pw-confirm').value;
      if (newPw !== confirmPw) {
        alertBox.innerHTML = `<div class="alert alert-error">New passwords do not match.</div>`;
        return;
      }

      const btn = document.getElementById('pw-save-btn');
      setButtonLoading(btn, true, 'Updating...');
      try {
        const res = await window.API.put('/api/auth/password', {
          currentPassword: document.getElementById('pw-current').value,
          newPassword: newPw,
        });
        alertBox.innerHTML = `<div class="alert alert-success">${escapeHtml(res.message)}</div>`;
        showToast(res.message, 'success');
        e.target.reset();
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
        showToast(err.message, 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });
  }

  async function renderOrdersTab(content) {
    content.innerHTML = `
      <div class="card">
        <h2 class="card-title">
          <i data-lucide="package" style="width:20px;height:20px;color:var(--primary);"></i>
          Order History
        </h2>
        <div class="loading-state"><div class="spinner-lg"></div><span>Loading your orders...</span></div>
      </div>
    `;
    refreshIcons();

    try {
      const data = await window.API.get('/api/orders/my');
      const orders = data.orders || [];

      if (!orders.length) {
        content.innerHTML = `
          <div class="card">
            <h2 class="card-title"><i data-lucide="package" style="width:20px;height:20px;color:var(--primary);"></i> Order History</h2>
            <div class="empty-state">
              <div class="empty-icon"><i data-lucide="shopping-bag" style="width:28px;height:28px;"></i></div>
              <h3>No orders placed yet</h3>
              <p>When you place an order, you'll be able to track every detail right here.</p>
              <a href="/products.html" class="btn btn-primary">Explore Store</a>
            </div>
          </div>
        `;
        refreshIcons();
        return;
      }

      content.innerHTML = `
        <div class="card">
          <h2 class="card-title">
            <i data-lucide="package" style="width:20px;height:20px;color:var(--primary);"></i>
            Order History (${orders.length})
          </h2>
          ${orders
            .map(
              (o) => `
              <div class="order-card">
                <div class="order-card-head">
                  <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:0.84rem;">
                    <div><span class="text-muted">Order #</span><div style="font-weight:800;">${escapeHtml(o.orderNumber)}</div></div>
                    <div><span class="text-muted">Date</span><div style="font-weight:600;">${new Date(o.createdAt).toLocaleDateString()}</div></div>
                    <div><span class="text-muted">Payment</span><div style="font-weight:600;">${escapeHtml(o.paymentMethod)}</div></div>
                    <div><span class="text-muted">Total</span><div style="font-weight:800;color:var(--primary);">${formatMoney(o.totalAmount)}</div></div>
                  </div>
                  <div>${renderStatusBadge(o.status)}</div>
                </div>
                <div class="order-card-body">
                  <div class="order-items-preview">
                    ${o.items
                      .map(
                        (it) => `
                        <div class="order-mini-item">
                          <img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.name)}" />
                          <div>
                            <div style="font-weight:700;">${escapeHtml(it.name)}</div>
                            <div style="color:var(--text-muted);font-size:0.76rem;">Qty ${it.quantity} &times; ${formatMoney(it.price)}</div>
                          </div>
                        </div>
                      `
                      )
                      .join('')}
                  </div>
                  <div style="font-size:0.8rem;color:var(--text-muted);">
                    Ship to: ${escapeHtml(o.shippingAddress.city)}, ${escapeHtml(o.shippingAddress.state)}
                  </div>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
      refreshIcons();
    } catch (err) {
      content.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  init();
})();
