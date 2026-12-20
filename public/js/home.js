(function initHome() {
  const { escapeHtml, formatMoney } = window.Store;
  const {
    CATEGORY_ICONS,
    initLayout,
    renderProductSkeletons,
    renderProductCard,
    bindAddToCartButtons,
    refreshIcons,
    showToast,
  } = window.UI;

  initLayout('home');

  const categoriesGrid = document.getElementById('categories-grid');
  const featuredGrid = document.getElementById('featured-grid');
  const offersGrid = document.getElementById('offers-grid');

  async function loadCategories() {
    try {
      const data = await window.API.get('/api/products/categories');
      const total = data.categories.reduce((sum, c) => sum + c.count, 0);
      const countEl = document.getElementById('hero-product-count');
      if (countEl && total > 0) countEl.textContent = `${total}+`;

      categoriesGrid.innerHTML = data.categories
        .map(
          (cat) => `
          <a href="/products.html?category=${encodeURIComponent(cat.name)}" class="category-card">
            <div class="category-icon">
              <i data-lucide="${CATEGORY_ICONS[cat.name] || 'tag'}" style="width:26px;height:26px;"></i>
            </div>
            <h3>${escapeHtml(cat.name)}</h3>
            <span>${cat.count} items${cat.minPrice ? ` &bull; from ${formatMoney(cat.minPrice)}` : ''}</span>
          </a>
        `
        )
        .join('');
      refreshIcons();
    } catch {
      categoriesGrid.innerHTML = `<p class="text-muted">Unable to load categories right now.</p>`;
    }
  }

  async function loadFeatured() {
    featuredGrid.innerHTML = renderProductSkeletons(8);
    try {
      const data = await window.API.get('/api/products?featured=true&limit=8');
      if (!data.products.length) {
        featuredGrid.innerHTML = `<p class="text-muted">No featured products available yet.</p>`;
        return;
      }
      featuredGrid.innerHTML = data.products.map(renderProductCard).join('');
      bindAddToCartButtons(featuredGrid, data.products);
      refreshIcons();
    } catch (err) {
      featuredGrid.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      showToast('Failed to load featured products.', 'error');
    }
  }

  async function loadOffers() {
    offersGrid.innerHTML = renderProductSkeletons(4);
    try {
      const data = await window.API.get('/api/products?offers=true&limit=8');
      if (!data.products.length) {
        offersGrid.innerHTML = `<p class="text-muted">No active deals at the moment.</p>`;
        return;
      }
      offersGrid.innerHTML = data.products.map(renderProductCard).join('');
      bindAddToCartButtons(offersGrid, data.products);
      refreshIcons();
    } catch (err) {
      offersGrid.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  loadCategories();
  loadFeatured();
  loadOffers();
})();
