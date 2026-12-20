/* ==========================================================================
   NovaMart Shared UI Components (Header, Footer, Cards, Toasts, Modals)
   ========================================================================== */

(function attachUI() {
  const { escapeHtml, formatMoney, CATEGORIES } = window.Store;

  const CATEGORY_ICONS = {
    Electronics: 'headphones',
    Fashion: 'shirt',
    'Home & Kitchen': 'coffee',
    'Beauty & Care': 'sparkles',
    'Sports & Fitness': 'dumbbell',
    Accessories: 'watch',
  };

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // Toast Notifications
  function ensureToastContainer() {
    let el = document.getElementById('toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-container';
      el.className = 'toast-container';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type = 'success', duration = 3400) {
    const container = ensureToastContainer();
    const iconName =
      type === 'error' ? 'alert-circle' : type === 'info' ? 'info' : 'check-circle-2';
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconName}" style="width:18px;height:18px;flex-shrink:0;margin-top:1px;"></i>
      <span>${escapeHtml(message)}</span>
    `;
    container.appendChild(toast);
    refreshIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  // Reusable Confirm Modal (replaces browser window.confirm)
  function confirmDialog({ title = 'Are you sure?', message = '', confirmText = 'Confirm', danger = false } = {}) {
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop open';
      backdrop.innerHTML = `
        <div class="modal-box sm" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h3>${escapeHtml(title)}</h3>
            <button type="button" class="btn-ghost" data-close style="padding:6px;border-radius:8px;">
              <i data-lucide="x" style="width:18px;height:18px;"></i>
            </button>
          </div>
          <div class="modal-body">
            <p style="color:var(--text-secondary);font-size:0.94rem;">${escapeHtml(message)}</p>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn btn-secondary btn-sm" data-close>Cancel</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" data-confirm>
              ${escapeHtml(confirmText)}
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
      refreshIcons();

      function cleanup(result) {
        backdrop.remove();
        resolve(result);
      }

      backdrop.querySelectorAll('[data-close]').forEach((btn) =>
        btn.addEventListener('click', () => cleanup(false))
      );
      backdrop.querySelector('[data-confirm]').addEventListener('click', () => cleanup(true));
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup(false);
      });
    });
  }

  // Loading state helper on buttons
  function setButtonLoading(btn, isLoading, loadingText = 'Please wait...') {
    if (!btn) return;
    if (isLoading) {
      btn.dataset.originalHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span><span>${escapeHtml(loadingText)}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
      refreshIcons();
    }
  }

  // Skeleton product cards
  function renderProductSkeletons(count = 4) {
    return Array.from({ length: count })
      .map(
        () => `
        <div class="skeleton-card">
          <div class="skeleton skeleton-img"></div>
          <div style="padding:0 16px;">
            <div class="skeleton" style="height:12px;width:45%;margin-bottom:10px;"></div>
            <div class="skeleton" style="height:18px;width:90%;margin-bottom:8px;"></div>
            <div class="skeleton" style="height:13px;width:72%;margin-bottom:18px;"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="skeleton" style="height:22px;width:70px;"></div>
              <div class="skeleton" style="height:34px;width:96px;border-radius:8px;"></div>
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // Status badge helper
  function renderStatusBadge(status) {
    const map = {
      Pending: 'badge-warning',
      Processing: 'badge-info',
      Shipped: 'badge-accent',
      Delivered: 'badge-success',
      Cancelled: 'badge-danger',
      Paid: 'badge-success',
      Refunded: 'badge-danger',
    };
    return `<span class="badge ${map[status] || 'badge-primary'}">${escapeHtml(status)}</span>`;
  }

  // Shared Product Card Renderer
  function renderProductCard(product) {
    const id = escapeHtml(product._id || product.id);
    const name = escapeHtml(product.name);
    const category = escapeHtml(product.category);
    const desc = escapeHtml(product.description);
    const image = escapeHtml(product.image);
    const price = Number(product.price);
    const orig = product.originalPrice ? Number(product.originalPrice) : 0;
    const discount = orig > price ? Math.round(((orig - price) / orig) * 100) : 0;
    const rating = Number(product.rating || 4.5).toFixed(1);
    const reviews = Number(product.numReviews || 0);
    const outOfStock = Number(product.stock) <= 0;

    return `
      <article class="product-card" data-product-id="${id}">
        <a href="/product.html?id=${id}" class="product-img-wrap" aria-label="View ${name}">
          <div class="product-badges">
            ${product.badge ? `<span class="badge badge-solid">${escapeHtml(product.badge)}</span>` : ''}
            ${outOfStock ? `<span class="badge badge-danger">Out of Stock</span>` : ''}
          </div>
          ${discount > 0 ? `<span class="product-discount-pill">-${discount}%</span>` : ''}
          <img src="${image}" alt="${name}" loading="lazy" />
        </a>
        <div class="product-body">
          <div class="product-meta">
            <span class="product-category">${category}</span>
            <span class="product-rating" title="${rating} out of 5">
              <i data-lucide="star" style="width:13px;height:13px;fill:#f59e0b;color:#f59e0b;"></i>
              ${rating} <span>(${reviews})</span>
            </span>
          </div>
          <a href="/product.html?id=${id}" class="product-title">${name}</a>
          <p class="product-desc">${desc}</p>
          <div class="product-footer">
            <div class="price-group">
              <span class="price-current">${formatMoney(price)}</span>
              ${orig > price ? `<span class="price-original">${formatMoney(orig)}</span>` : ''}
            </div>
            <button
              type="button"
              class="add-cart-btn"
              data-add-cart="${id}"
              ${outOfStock ? 'disabled' : ''}
            >
              <i data-lucide="${outOfStock ? 'ban' : 'shopping-cart'}" style="width:15px;height:15px;"></i>
              <span>${outOfStock ? 'Sold Out' : 'Add'}</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  // Bind add-to-cart delegation within any container
  function bindAddToCartButtons(root, productList) {
    if (!root) return;
    const map = new Map(productList.map((p) => [String(p._id || p.id), p]));

    root.querySelectorAll('[data-add-cart]').forEach((btn) => {
      if (btn.dataset.bound === 'true') return;
      btn.dataset.bound = 'true';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const product = map.get(String(btn.dataset.addCart));
        if (!product) return;
        const result = window.Store.addToCart(product, 1);
        if (!result.ok) {
          showToast(result.message, 'error');
          return;
        }
        showToast(result.message, result.limited ? 'info' : 'success');
        pulseCartBadge();

        // Tactile feedback
        const prevHtml = btn.innerHTML;
        btn.innerHTML = `<i data-lucide="check" style="width:15px;height:15px;"></i><span>Added</span>`;
        refreshIcons();
        setTimeout(() => {
          btn.innerHTML = prevHtml;
          refreshIcons();
        }, 900);
      });
    });
  }

  function pulseCartBadge() {
    document.querySelectorAll('.cart-badge').forEach((badge) => {
      badge.textContent = window.Store.getCartCount();
      badge.classList.remove('bump');
      void badge.offsetWidth;
      badge.classList.add('bump');
    });
  }

  // Render Shared Header
  function renderHeader(activePage = '') {
    const mount = document.getElementById('site-header-mount');
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const currentSearch = params.get('search') || '';
    const currentCat = params.get('category') || 'all';
    const user = window.Store.getUser();
    const cartCount = window.Store.getCartCount();

    const categoryOptions = CATEGORIES.map(
      (cat) =>
        `<option value="${escapeHtml(cat)}" ${currentCat === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
    ).join('');

    const subnavLinks = [
      `<a href="/products.html" class="subnav-link ${activePage === 'products' && currentCat === 'all' && !params.get('offers') ? 'active' : ''}">
        <i data-lucide="layout-grid" style="width:14px;height:14px;"></i> All Products
      </a>`,
      ...CATEGORIES.map(
        (cat) =>
          `<a href="/products.html?category=${encodeURIComponent(cat)}" class="subnav-link ${currentCat === cat ? 'active' : ''}">
            <i data-lucide="${CATEGORY_ICONS[cat] || 'tag'}" style="width:14px;height:14px;"></i> ${escapeHtml(cat)}
          </a>`
      ),
      `<a href="/products.html?offers=true" class="subnav-link offer-pill ${params.get('offers') === 'true' ? 'active' : ''}">
        <i data-lucide="zap" style="width:14px;height:14px;"></i> Special Offers
      </a>`,
    ].join('');

    mount.innerHTML = `
      <div class="top-strip">
        <div class="container">
          <div class="top-strip-left">
            <i data-lucide="truck" style="width:14px;height:14px;"></i>
            <span>Free express shipping on orders over $75 &bull; Use code <strong>NOVA10</strong> for 10% off</span>
          </div>
          <div class="top-strip-links">
            <a href="/products.html?offers=true">Deals</a>
            <a href="/profile.html?tab=orders">Track Orders</a>
            <a href="/admin.html">Admin Portal</a>
          </div>
        </div>
      </div>

      <header class="site-header" id="site-header">
        <div class="container">
          <div class="header-main">
            <a href="/" class="brand-logo" aria-label="NovaMart Home">
              <div class="brand-mark">
                <i data-lucide="shopping-bag" style="width:20px;height:20px;"></i>
              </div>
              <div class="brand-text">
                <span class="brand-name">Nova<span>Mart</span></span>
                <span class="brand-sub">Smart Shopping</span>
              </div>
            </a>

            <form class="header-search" id="global-search-form" role="search">
              <label for="global-category-select" class="sr-only">Category</label>
              <select id="global-category-select" aria-label="Filter category">
                <option value="all">All</option>
                ${categoryOptions}
              </select>
              <label for="global-search-input" class="sr-only">Search products</label>
              <input
                type="search"
                id="global-search-input"
                placeholder="Search headphones, laptops, sneakers, kitchen..."
                value="${escapeHtml(currentSearch)}"
              />
              <button type="submit" class="search-submit-btn" aria-label="Search">
                <i data-lucide="search" style="width:15px;height:15px;"></i>
                <span class="hide-mobile">Search</span>
              </button>
            </form>

            <div class="header-actions">
              <div id="header-auth-slot"></div>

              <a href="/cart.html" class="header-action-link cart-btn ${activePage === 'cart' ? 'active' : ''}" aria-label="Shopping cart">
                <i data-lucide="shopping-cart" style="width:18px;height:18px;"></i>
                <span class="action-label">Cart</span>
                <span class="cart-badge">${cartCount}</span>
              </a>

              <button type="button" class="mobile-menu-btn" id="mobile-menu-open" aria-label="Open menu">
                <i data-lucide="menu" style="width:20px;height:20px;"></i>
              </button>
            </div>
          </div>
        </div>

        <nav class="header-subnav" aria-label="Product categories">
          <div class="container">
            <div class="subnav-list">${subnavLinks}</div>
          </div>
        </nav>
      </header>

      <div class="mobile-drawer-overlay" id="mobile-drawer-overlay"></div>
      <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile navigation">
        <div class="mobile-drawer-head">
          <span class="brand-name">Nova<span class="text-gradient">Mart</span></span>
          <button type="button" id="mobile-menu-close" style="padding:6px;border-radius:8px;">
            <i data-lucide="x" style="width:20px;height:20px;"></i>
          </button>
        </div>
        <div class="mobile-nav-list">
          <a href="/" class="mobile-nav-link"><i data-lucide="home" style="width:18px;height:18px;"></i> Home</a>
          <a href="/products.html" class="mobile-nav-link"><i data-lucide="grid-2x2" style="width:18px;height:18px;"></i> Shop All Products</a>
          <a href="/products.html?offers=true" class="mobile-nav-link"><i data-lucide="zap" style="width:18px;height:18px;"></i> Special Offers</a>
          <a href="/cart.html" class="mobile-nav-link"><i data-lucide="shopping-cart" style="width:18px;height:18px;"></i> Cart (${cartCount})</a>
          <a href="/profile.html" class="mobile-nav-link"><i data-lucide="user" style="width:18px;height:18px;"></i> My Account & Orders</a>
          <a href="/admin.html" class="mobile-nav-link"><i data-lucide="shield-check" style="width:18px;height:18px;"></i> Admin Panel</a>
          <hr style="border:none;border-top:1px solid var(--border);margin:10px 0;" />
          ${CATEGORIES.map(
            (cat) => `
              <a href="/products.html?category=${encodeURIComponent(cat)}" class="mobile-nav-link">
                <i data-lucide="${CATEGORY_ICONS[cat] || 'tag'}" style="width:17px;height:17px;"></i>
                ${escapeHtml(cat)}
              </a>
            `
          ).join('')}
        </div>
      </aside>
    `;

    updateHeaderAuthSlot(user, activePage);

    // Search form handler
    const searchForm = document.getElementById('global-search-form');
    searchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('global-search-input').value.trim();
      const cat = document.getElementById('global-category-select').value;
      const nextParams = new URLSearchParams();
      if (q) nextParams.set('search', q);
      if (cat && cat !== 'all') nextParams.set('category', cat);
      window.location.href = `/products.html${nextParams.toString() ? `?${nextParams.toString()}` : ''}`;
    });

    // Mobile drawer toggle
    const overlay = document.getElementById('mobile-drawer-overlay');
    const drawer = document.getElementById('mobile-drawer');
    const closeDrawer = () => {
      overlay?.classList.remove('open');
      drawer?.classList.remove('open');
    };
    document.getElementById('mobile-menu-open')?.addEventListener('click', () => {
      overlay?.classList.add('open');
      drawer?.classList.add('open');
    });
    document.getElementById('mobile-menu-close')?.addEventListener('click', closeDrawer);
    overlay?.addEventListener('click', closeDrawer);

    // Scroll shadow
    window.addEventListener('scroll', () => {
      document.getElementById('site-header')?.classList.toggle('scrolled', window.scrollY > 12);
    });

    refreshIcons();
  }

  function updateHeaderAuthSlot(user, activePage = '') {
    const slot = document.getElementById('header-auth-slot');
    if (!slot) return;

    if (!user) {
      slot.innerHTML = `
        <a href="/auth.html" class="header-action-link ${activePage === 'auth' ? 'active' : ''}">
          <i data-lucide="user-circle-2" style="width:18px;height:18px;"></i>
          <span class="action-label">Sign In</span>
        </a>
      `;
    } else {
      const firstName = escapeHtml(String(user.name || 'Account').split(' ')[0]);
      slot.innerHTML = `
        <div class="user-menu-wrap" id="user-menu-wrap">
          <button type="button" class="header-action-link ${activePage === 'profile' ? 'active' : ''}" id="user-menu-btn">
            <i data-lucide="${user.role === 'admin' ? 'shield-check' : 'user-check'}" style="width:18px;height:18px;color:var(--primary);"></i>
            <span class="action-label">${firstName}</span>
            <i data-lucide="chevron-down" style="width:14px;height:14px;"></i>
          </button>
          <div class="user-dropdown" role="menu">
            <div class="user-dropdown-head">
              <div class="user-dropdown-name">${escapeHtml(user.name)}</div>
              <div class="user-dropdown-email">${escapeHtml(user.email)}</div>
            </div>
            <a href="/profile.html" class="dropdown-item"><i data-lucide="user" style="width:16px;height:16px;"></i> My Profile</a>
            <a href="/profile.html?tab=orders" class="dropdown-item"><i data-lucide="package" style="width:16px;height:16px;"></i> Order History</a>
            ${
              user.role === 'admin'
                ? `<a href="/admin.html" class="dropdown-item"><i data-lucide="layout-dashboard" style="width:16px;height:16px;"></i> Admin Dashboard</a>`
                : ''
            }
            <button type="button" class="dropdown-item danger" id="header-logout-btn">
              <i data-lucide="log-out" style="width:16px;height:16px;"></i> Log Out
            </button>
          </div>
        </div>
      `;

      const wrap = document.getElementById('user-menu-wrap');
      document.getElementById('user-menu-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        wrap?.classList.toggle('open');
      });
      document.addEventListener('click', () => wrap?.classList.remove('open'));
      document.getElementById('header-logout-btn')?.addEventListener('click', async () => {
        try {
          await window.API.post('/api/auth/logout');
        } catch {
          // Clear locally even if network fails
        }
        window.Store.clearSession();
        showToast('Logged out successfully.', 'info');
        if (window.location.pathname.includes('profile.html') || window.location.pathname.includes('admin.html')) {
          window.location.href = '/';
        }
      });
    }
    refreshIcons();
  }

  // Render Shared Footer
  function renderFooter() {
    const mount = document.getElementById('site-footer-mount');
    if (!mount) return;
    mount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <a href="/" class="brand-logo">
                <div class="brand-mark">
                  <i data-lucide="shopping-bag" style="width:20px;height:20px;"></i>
                </div>
                <div class="brand-text">
                  <span class="brand-name">Nova<span>Mart</span></span>
                  <span class="brand-sub" style="color:#94a3b8;">CodeAlpha Store</span>
                </div>
              </a>
              <p>A full-stack modern e-commerce storefront delivering quality electronics, fashion, home essentials, and more with secure checkout and fast delivery.</p>
            </div>

            <div class="footer-col">
              <h4>Shop Categories</h4>
              <ul>
                ${CATEGORIES.map(
                  (cat) => `<li><a href="/products.html?category=${encodeURIComponent(cat)}">${escapeHtml(cat)}</a></li>`
                ).join('')}
              </ul>
            </div>

            <div class="footer-col">
              <h4>Customer Links</h4>
              <ul>
                <li><a href="/products.html">All Products</a></li>
                <li><a href="/products.html?offers=true">Special Offers</a></li>
                <li><a href="/cart.html">Shopping Cart</a></li>
                <li><a href="/checkout.html">Checkout</a></li>
                <li><a href="/profile.html?tab=orders">Order History</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Account &amp; Store</h4>
              <ul>
                <li><a href="/auth.html">Sign In / Register</a></li>
                <li><a href="/profile.html">My Profile</a></li>
                <li><a href="/admin.html">Admin Dashboard</a></li>
                <li><a href="/api/health" target="_blank" rel="noopener">API Health Status</a></li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>&copy; ${new Date().getFullYear()} NovaMart &bull; Built for CodeAlpha Full Stack Development Internship.</span>
            <span>Powered by Node.js, Express, MongoDB &amp; Lucide Icons</span>
          </div>
        </div>
      </footer>
    `;
    refreshIcons();
  }

  // Bootstrap shared layout
  function initLayout(activePage = '') {
    renderHeader(activePage);
    renderFooter();

    window.addEventListener('novamart:cart-updated', () => {
      document.querySelectorAll('.cart-badge').forEach((badge) => {
        badge.textContent = window.Store.getCartCount();
      });
    });

    window.addEventListener('novamart:auth-updated', (e) => {
      updateHeaderAuthSlot(e.detail?.user || null, activePage);
    });

    // Silently verify session with backend
    window.Store.refreshSession();
  }

  window.UI = {
    CATEGORY_ICONS,
    initLayout,
    refreshIcons,
    showToast,
    confirmDialog,
    setButtonLoading,
    renderProductSkeletons,
    renderStatusBadge,
    renderProductCard,
    bindAddToCartButtons,
    pulseCartBadge,
  };
})();
