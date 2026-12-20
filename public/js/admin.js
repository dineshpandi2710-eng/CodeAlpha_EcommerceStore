(function initAdminPage() {
  const { escapeHtml, formatMoney, CATEGORIES } = window.Store;
  const {
    initLayout,
    refreshIcons,
    showToast,
    confirmDialog,
    setButtonLoading,
    renderStatusBadge,
  } = window.UI;

  initLayout('admin');

  const root = document.getElementById('admin-root');
  const headerCta = document.getElementById('admin-header-cta');
  const productModal = document.getElementById('product-modal');
  const orderModal = document.getElementById('order-modal');

  let activeTab = 'overview';
  let productsCache = [];
  let ordersCache = [];

  const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  // Populate category select in modal
  document.getElementById('pm-category').innerHTML = CATEGORIES.map(
    (c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`
  ).join('');

  async function init() {
    const user = await window.Store.refreshSession();
    if (!user || user.role !== 'admin') {
      headerCta.innerHTML = '';
      renderAdminLogin(user);
      return;
    }
    headerCta.innerHTML = `
      <button type="button" class="btn btn-primary" id="header-add-product">
        <i data-lucide="plus" style="width:18px;height:18px;"></i> Add New Product
      </button>
    `;
    document.getElementById('header-add-product').addEventListener('click', () => openProductModal(null));
    renderDashboard();
  }

  function renderAdminLogin(existingUser) {
    root.innerHTML = `
      <div class="card" style="max-width:460px;margin:20px auto 40px;">
        <div style="text-align:center;margin-bottom:22px;">
          <div class="brand-mark" style="margin:0 auto 14px;width:48px;height:48px;">
            <i data-lucide="shield-check" style="width:24px;height:24px;"></i>
          </div>
          <h2 style="font-size:1.35rem;font-weight:800;">Admin Portal Sign In</h2>
          <p class="form-hint mt-1">
            ${
              existingUser
                ? `You are currently signed in as <strong>${escapeHtml(existingUser.email)}</strong> (${escapeHtml(existingUser.role)}). Please sign in with an administrator account.`
                : 'Restricted area. Enter your administrator credentials to manage products and customer orders.'
            }
          </p>
        </div>

        <div id="admin-login-alert"></div>
        <form id="admin-login-form">
          <div class="form-group">
            <label class="form-label" for="al-email">Admin Email</label>
            <input type="email" class="form-control" id="al-email" required placeholder="admin@novamart.com" />
          </div>
          <div class="form-group">
            <label class="form-label" for="al-password">Password</label>
            <input type="password" class="form-control" id="al-password" required placeholder="Enter admin password" />
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block mt-2" id="al-submit-btn">
            <i data-lucide="lock" style="width:17px;height:17px;"></i> Sign In to Dashboard
          </button>
        </form>
        <p class="form-hint mt-2" style="text-align:center;">
          Configure your admin account via <code>.env</code> and run <code>npm run seed</code>.
        </p>
      </div>
    `;
    refreshIcons();

    document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('admin-login-alert');
      alertBox.innerHTML = '';
      const btn = document.getElementById('al-submit-btn');
      setButtonLoading(btn, true, 'Verifying...');

      try {
        const res = await window.API.post('/api/auth/login', {
          email: document.getElementById('al-email').value.trim(),
          password: document.getElementById('al-password').value,
        });
        if (res.user.role !== 'admin') {
          alertBox.innerHTML = `<div class="alert alert-error">This account does not have administrator privileges.</div>`;
          setButtonLoading(btn, false);
          return;
        }
        window.Store.setSession(res.user, res.token);
        showToast('Signed in to Admin Dashboard.', 'success');
        init();
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
        setButtonLoading(btn, false);
      }
    });
  }

  function renderDashboard() {
    root.innerHTML = `
      <div class="admin-tabs">
        <button type="button" class="admin-tab ${activeTab === 'overview' ? 'active' : ''}" data-atab="overview">
          <i data-lucide="bar-chart-3" style="width:17px;height:17px;"></i> Overview
        </button>
        <button type="button" class="admin-tab ${activeTab === 'products' ? 'active' : ''}" data-atab="products">
          <i data-lucide="box" style="width:17px;height:17px;"></i> Products
        </button>
        <button type="button" class="admin-tab ${activeTab === 'orders' ? 'active' : ''}" data-atab="orders">
          <i data-lucide="shopping-bag" style="width:17px;height:17px;"></i> Customer Orders
        </button>
      </div>
      <div id="admin-tab-body"></div>
    `;

    root.querySelectorAll('[data-atab]').forEach((btn) =>
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.atab;
        root.querySelectorAll('[data-atab]').forEach((b) => b.classList.toggle('active', b === btn));
        loadActiveTab();
      })
    );

    refreshIcons();
    loadActiveTab();
  }

  function loadActiveTab() {
    const body = document.getElementById('admin-tab-body');
    if (activeTab === 'products') loadProductsTab(body);
    else if (activeTab === 'orders') loadOrdersTab(body);
    else loadOverviewTab(body);
  }

  async function loadOverviewTab(body) {
    body.innerHTML = `<div class="loading-state"><div class="spinner-lg"></div><span>Loading dashboard analytics...</span></div>`;
    try {
      const { stats } = await window.API.get('/api/admin/stats');

      body.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Total Revenue</div>
              <div class="kpi-value">${formatMoney(stats.totalRevenue)}</div>
            </div>
            <div class="kpi-icon"><i data-lucide="dollar-sign" style="width:22px;height:22px;"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Total Orders</div>
              <div class="kpi-value">${stats.totalOrders}</div>
            </div>
            <div class="kpi-icon" style="color:var(--accent);"><i data-lucide="shopping-bag" style="width:22px;height:22px;"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Catalog Products</div>
              <div class="kpi-value">${stats.totalProducts}</div>
            </div>
            <div class="kpi-icon"><i data-lucide="box" style="width:22px;height:22px;"></i></div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Customers</div>
              <div class="kpi-value">${stats.totalCustomers}</div>
            </div>
            <div class="kpi-icon" style="color:var(--success);background:var(--success-bg);"><i data-lucide="users" style="width:22px;height:22px;"></i></div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1.35fr 0.85fr;gap:22px;" class="overview-split">
          <div class="card">
            <h3 class="card-title"><i data-lucide="clock" style="width:19px;height:19px;color:var(--primary);"></i> Recent Orders</h3>
            ${
              stats.recentOrders.length
                ? `
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
                    <tbody>
                      ${stats.recentOrders
                        .map(
                          (o) => `
                          <tr>
                            <td><strong>${escapeHtml(o.orderNumber)}</strong></td>
                            <td>${escapeHtml(o.customerInfo?.fullName || o.user?.name || 'Customer')}</td>
                            <td><strong>${formatMoney(o.totalAmount)}</strong></td>
                            <td>${renderStatusBadge(o.status)}</td>
                          </tr>
                        `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              `
                : `<p class="text-muted">No orders yet.</p>`
            }
          </div>

          <div class="card">
            <h3 class="card-title"><i data-lucide="alert-triangle" style="width:19px;height:19px;color:var(--warning);"></i> Low Stock Alerts (&le;10)</h3>
            ${
              stats.lowStockProducts.length
                ? stats.lowStockProducts
                    .map(
                      (p) => `
                      <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
                        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="table-thumb" />
                        <div style="flex:1;min-width:0;">
                          <div style="font-size:0.86rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}</div>
                          <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(p.category)} &bull; ${formatMoney(p.price)}</div>
                        </div>
                        <span class="badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}">${p.stock} left</span>
                      </div>
                    `
                    )
                    .join('')
                : `<p class="text-success" style="font-size:0.9rem;">All products are well stocked!</p>`
            }
          </div>
        </div>
      `;
      if (window.innerWidth <= 900) {
        const split = body.querySelector('.overview-split');
        if (split) split.style.gridTemplateColumns = '1fr';
      }
      refreshIcons();
    } catch (err) {
      body.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function loadProductsTab(body) {
    body.innerHTML = `<div class="loading-state"><div class="spinner-lg"></div><span>Loading product catalog...</span></div>`;
    try {
      const data = await window.API.get('/api/products?limit=100&sort=newest');
      productsCache = data.products || [];

      body.innerHTML = `
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
            <h3 class="card-title" style="margin:0;">
              <i data-lucide="box" style="width:20px;height:20px;color:var(--primary);"></i>
              Products (${productsCache.length})
            </h3>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <input type="search" class="form-control" id="admin-prod-search" placeholder="Filter by name or category..." style="width:240px;padding:8px 12px;" />
              <button type="button" class="btn btn-primary btn-sm" id="tab-add-prod-btn">
                <i data-lucide="plus" style="width:15px;height:15px;"></i> Add Product
              </button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Flags</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody id="admin-products-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('tab-add-prod-btn').addEventListener('click', () => openProductModal(null));
      const searchEl = document.getElementById('admin-prod-search');
      const renderRows = (term = '') => {
        const filtered = productsCache.filter(
          (p) =>
            p.name.toLowerCase().includes(term) ||
            p.category.toLowerCase().includes(term) ||
            (p.brand || '').toLowerCase().includes(term)
        );
        const tbody = document.getElementById('admin-products-tbody');
        tbody.innerHTML = filtered
          .map(
            (p) => `
            <tr>
              <td>
                <div class="table-product-cell">
                  <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="table-thumb" />
                  <div>
                    <a href="/product.html?id=${encodeURIComponent(p._id)}" target="_blank" style="font-weight:700;color:var(--text);">${escapeHtml(p.name)}</a>
                    <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(p.brand || 'NovaMart')}</div>
                  </div>
                </div>
              </td>
              <td><span class="badge badge-primary">${escapeHtml(p.category)}</span></td>
              <td>
                <strong>${formatMoney(p.price)}</strong>
                ${p.originalPrice && p.originalPrice > p.price ? `<div style="font-size:0.75rem;color:var(--text-muted);text-decoration:line-through;">${formatMoney(p.originalPrice)}</div>` : ''}
              </td>
              <td>
                <span class="badge ${p.stock === 0 ? 'badge-danger' : p.stock <= 10 ? 'badge-warning' : 'badge-success'}">${p.stock}</span>
              </td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  ${p.featured ? '<span class="badge badge-info">Featured</span>' : ''}
                  ${p.isOffer ? '<span class="badge badge-accent">Offer</span>' : ''}
                </div>
              </td>
              <td style="text-align:right;white-space:nowrap;">
                <button type="button" class="btn btn-soft btn-sm" data-edit="${escapeHtml(p._id)}">
                  <i data-lucide="pencil" style="width:14px;height:14px;"></i> Edit
                </button>
                <button type="button" class="btn btn-danger btn-sm" data-delete="${escapeHtml(p._id)}" style="margin-left:4px;">
                  <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                </button>
              </td>
            </tr>
          `
          )
          .join('');

        tbody.querySelectorAll('[data-edit]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const prod = productsCache.find((p) => p._id === btn.dataset.edit);
            if (prod) openProductModal(prod);
          });
        });
        tbody.querySelectorAll('[data-delete]').forEach((btn) => {
          btn.addEventListener('click', () => handleDeleteProduct(btn.dataset.delete));
        });
        refreshIcons();
      };

      searchEl.addEventListener('input', () => renderRows(searchEl.value.trim().toLowerCase()));
      renderRows('');
    } catch (err) {
      body.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  async function handleDeleteProduct(id) {
    const prod = productsCache.find((p) => p._id === id);
    const ok = await confirmDialog({
      title: 'Delete Product?',
      message: `Are you sure you want to permanently delete "${prod?.name || 'this product'}" from the store catalog?`,
      confirmText: 'Delete Product',
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await window.API.del(`/api/products/${encodeURIComponent(id)}`);
      showToast(res.message, 'success');
      loadProductsTab(document.getElementById('admin-tab-body'));
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function loadOrdersTab(body) {
    body.innerHTML = `<div class="loading-state"><div class="spinner-lg"></div><span>Loading customer orders...</span></div>`;
    try {
      const data = await window.API.get('/api/orders');
      ordersCache = data.orders || [];

      body.innerHTML = `
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
            <h3 class="card-title" style="margin:0;">
              <i data-lucide="shopping-bag" style="width:20px;height:20px;color:var(--primary);"></i>
              Customer Orders (${ordersCache.length})
            </h3>
            <select class="form-control" id="admin-order-filter" style="width:180px;padding:8px 12px;">
              <option value="all">All Statuses</option>
              ${ORDER_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style="text-align:right;">Details</th>
                </tr>
              </thead>
              <tbody id="admin-orders-tbody"></tbody>
            </table>
          </div>
        </div>
      `;

      const filterEl = document.getElementById('admin-order-filter');
      const renderOrderRows = (status = 'all') => {
        const list = status === 'all' ? ordersCache : ordersCache.filter((o) => o.status === status);
        const tbody = document.getElementById('admin-orders-tbody');
        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">No orders match this status.</td></tr>`;
          return;
        }

        tbody.innerHTML = list
          .map(
            (o) => `
            <tr>
              <td><strong>${escapeHtml(o.orderNumber)}</strong></td>
              <td>
                <div style="font-weight:600;">${escapeHtml(o.customerInfo?.fullName || '')}</div>
                <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(o.customerInfo?.email || '')}</div>
              </td>
              <td>${o.items.reduce((s, i) => s + i.quantity, 0)} items</td>
              <td><strong>${formatMoney(o.totalAmount)}</strong></td>
              <td>${escapeHtml(o.paymentMethod)}<div style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(o.paymentStatus)}</div></td>
              <td>${new Date(o.createdAt).toLocaleDateString()}</td>
              <td>
                <select class="form-control" data-status-order="${escapeHtml(o._id)}" style="padding:6px 10px;font-size:0.82rem;min-width:128px;">
                  ${ORDER_STATUSES.map(
                    (s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`
                  ).join('')}
                </select>
              </td>
              <td style="text-align:right;">
                <button type="button" class="btn btn-soft btn-sm" data-view-order="${escapeHtml(o._id)}">View</button>
              </td>
            </tr>
          `
          )
          .join('');

        tbody.querySelectorAll('[data-status-order]').forEach((sel) => {
          sel.addEventListener('change', async () => {
            const id = sel.dataset.statusOrder;
            try {
              const res = await window.API.put(`/api/orders/${encodeURIComponent(id)}/status`, {
                status: sel.value,
              });
              const idx = ordersCache.findIndex((o) => o._id === id);
              if (idx !== -1) ordersCache[idx] = res.order;
              showToast(res.message, 'success');
            } catch (err) {
              showToast(err.message, 'error');
              loadOrdersTab(body);
            }
          });
        });

        tbody.querySelectorAll('[data-view-order]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const order = ordersCache.find((o) => o._id === btn.dataset.viewOrder);
            if (order) openOrderModal(order);
          });
        });
      };

      filterEl.addEventListener('change', () => renderOrderRows(filterEl.value));
      renderOrderRows('all');
      refreshIcons();
    } catch (err) {
      body.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  // Product Modal Helpers
  function updatePreview(url) {
    const box = document.getElementById('pm-image-preview');
    if (url && url.trim()) {
      box.innerHTML = `<img src="${escapeHtml(url.trim())}" alt="Preview" />`;
    } else {
      box.textContent = 'Image preview will appear here';
    }
  }

  function openProductModal(product) {
    document.getElementById('product-modal-alert').innerHTML = '';
    document.getElementById('product-modal-title').textContent = product
      ? 'Edit Product'
      : 'Add New Product';

    document.getElementById('pm-id').value = product?._id || '';
    document.getElementById('pm-name').value = product?.name || '';
    document.getElementById('pm-category').value = product?.category || CATEGORIES[0];
    document.getElementById('pm-brand').value = product?.brand || 'NovaMart';
    document.getElementById('pm-price').value = product?.price ?? '';
    document.getElementById('pm-originalPrice').value = product?.originalPrice ?? '';
    document.getElementById('pm-stock').value = product?.stock ?? 20;
    document.getElementById('pm-badge').value = product?.badge || '';
    document.getElementById('pm-image').value = product?.image || '/images/products/headphones.jpg';
    document.getElementById('pm-description').value = product?.description || '';
    document.getElementById('pm-featured').checked = Boolean(product?.featured);
    document.getElementById('pm-isOffer').checked = Boolean(product?.isOffer);
    updatePreview(document.getElementById('pm-image').value);

    productModal.classList.add('open');
    refreshIcons();
  }

  function closeProductModal() {
    productModal.classList.remove('open');
  }

  document.getElementById('close-product-modal').addEventListener('click', closeProductModal);
  document.getElementById('cancel-product-modal').addEventListener('click', closeProductModal);
  productModal.addEventListener('click', (e) => {
    if (e.target === productModal) closeProductModal();
  });

  document.getElementById('pm-image').addEventListener('input', (e) => updatePreview(e.target.value));

  document.getElementById('pm-file-upload').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await window.API.upload('/api/products/upload', fd);
      document.getElementById('pm-image').value = res.imageUrl;
      updatePreview(res.imageUrl);
      showToast('Image uploaded successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('product-modal-alert');
    alertBox.innerHTML = '';
    const saveBtn = document.getElementById('save-product-btn');
    const id = document.getElementById('pm-id').value;

    const payload = {
      name: document.getElementById('pm-name').value.trim(),
      category: document.getElementById('pm-category').value,
      brand: document.getElementById('pm-brand').value.trim() || 'NovaMart',
      price: Number(document.getElementById('pm-price').value),
      originalPrice: document.getElementById('pm-originalPrice').value
        ? Number(document.getElementById('pm-originalPrice').value)
        : null,
      stock: Number(document.getElementById('pm-stock').value),
      badge: document.getElementById('pm-badge').value.trim(),
      image: document.getElementById('pm-image').value.trim(),
      description: document.getElementById('pm-description').value.trim(),
      featured: document.getElementById('pm-featured').checked,
      isOffer: document.getElementById('pm-isOffer').checked,
    };

    setButtonLoading(saveBtn, true, 'Saving...');
    try {
      const res = id
        ? await window.API.put(`/api/products/${encodeURIComponent(id)}`, payload)
        : await window.API.post('/api/products', payload);
      showToast(res.message, 'success');
      closeProductModal();
      activeTab = 'products';
      root.querySelectorAll('[data-atab]').forEach((b) =>
        b.classList.toggle('active', b.dataset.atab === 'products')
      );
      loadProductsTab(document.getElementById('admin-tab-body'));
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });

  // Order Detail Modal
  function openOrderModal(order) {
    document.getElementById('order-modal-title').textContent = `Order ${order.orderNumber}`;
    document.getElementById('order-modal-body').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px;font-size:0.88rem;">
        <div>
          <strong style="display:block;margin-bottom:4px;">Customer</strong>
          <div>${escapeHtml(order.customerInfo.fullName)}</div>
          <div class="text-muted">${escapeHtml(order.customerInfo.email)}</div>
          <div class="text-muted">${escapeHtml(order.customerInfo.phone)}</div>
        </div>
        <div>
          <strong style="display:block;margin-bottom:4px;">Shipping Address</strong>
          <div>${escapeHtml(order.shippingAddress.street)}</div>
          <div>${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} ${escapeHtml(order.shippingAddress.postalCode)}</div>
          <div>${escapeHtml(order.shippingAddress.country)}</div>
        </div>
      </div>

      <div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;">
        ${renderStatusBadge(order.status)}
        <span class="badge badge-info">${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</span>
        <span class="text-muted" style="font-size:0.8rem;">${new Date(order.createdAt).toLocaleString()}</span>
      </div>

      <table class="data-table" style="margin-bottom:16px;">
        <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th style="text-align:right;">Line Total</th></tr></thead>
        <tbody>
          ${order.items
            .map(
              (it) => `
              <tr>
                <td><div style="display:flex;align-items:center;gap:10px;"><img src="${escapeHtml(it.image)}" class="table-thumb" style="width:38px;height:38px;" />${escapeHtml(it.name)}</div></td>
                <td>${it.quantity}</td>
                <td>${formatMoney(it.price)}</td>
                <td style="text-align:right;"><strong>${formatMoney(it.price * it.quantity)}</strong></td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>

      <div style="max-width:260px;margin-left:auto;font-size:0.88rem;">
        <div class="summary-row"><span>Subtotal</span><span>${formatMoney(order.subtotal)}</span></div>
        ${order.discountAmount > 0 ? `<div class="summary-row text-success"><span>Discount (${escapeHtml(order.couponCode)})</span><span>−${formatMoney(order.discountAmount)}</span></div>` : ''}
        <div class="summary-row"><span>Shipping</span><span>${formatMoney(order.shippingFee)}</span></div>
        <div class="summary-row"><span>Tax</span><span>${formatMoney(order.tax)}</span></div>
        <div class="summary-row total"><span>Total</span><span>${formatMoney(order.totalAmount)}</span></div>
      </div>
      ${order.notes ? `<div class="alert alert-info mt-2"><strong>Notes:</strong> ${escapeHtml(order.notes)}</div>` : ''}
    `;
    orderModal.classList.add('open');
    refreshIcons();
  }

  document.getElementById('close-order-modal').addEventListener('click', () => orderModal.classList.remove('open'));
  orderModal.addEventListener('click', (e) => {
    if (e.target === orderModal) orderModal.classList.remove('open');
  });

  init();
})();
