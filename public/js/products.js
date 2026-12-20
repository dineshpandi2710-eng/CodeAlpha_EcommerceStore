(function initProductsPage() {
  const { escapeHtml } = window.Store;
  const {
    initLayout,
    renderProductSkeletons,
    renderProductCard,
    bindAddToCartButtons,
    refreshIcons,
    showToast,
  } = window.UI;

  initLayout('products');

  const grid = document.getElementById('catalog-grid');
  const countEl = document.getElementById('results-count');
  const catList = document.getElementById('filter-categories-list');
  const searchInput = document.getElementById('filter-search-input');
  const minPriceInput = document.getElementById('filter-min-price');
  const maxPriceInput = document.getElementById('filter-max-price');
  const offersCheck = document.getElementById('filter-offers');
  const featuredCheck = document.getElementById('filter-featured');
  const inStockCheck = document.getElementById('filter-instock');
  const sortSelect = document.getElementById('sort-select');
  const paginationEl = document.getElementById('catalog-pagination');
  const headingEl = document.getElementById('catalog-heading');
  const breadcrumbEl = document.getElementById('breadcrumb-label');

  // Responsive grid columns fix for catalog layout
  function updateGridCols() {
    if (window.innerWidth <= 480) grid.style.gridTemplateColumns = '1fr';
    else if (window.innerWidth <= 720) grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    else if (window.innerWidth <= 1120) grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    else grid.style.gridTemplateColumns = 'repeat(3, 1fr)';
  }
  updateGridCols();
  window.addEventListener('resize', updateGridCols);

  const urlParams = new URLSearchParams(window.location.search);
  const state = {
    search: urlParams.get('search') || '',
    category: urlParams.get('category') || 'all',
    sort: urlParams.get('sort') || 'newest',
    minPrice: urlParams.get('minPrice') || '',
    maxPrice: urlParams.get('maxPrice') || '',
    offers: urlParams.get('offers') === 'true',
    featured: urlParams.get('featured') === 'true',
    inStock: urlParams.get('inStock') === 'true',
    page: Math.max(1, parseInt(urlParams.get('page'), 10) || 1),
    limit: 12,
  };

  let categoriesCache = [];

  function syncControlsFromState() {
    searchInput.value = state.search;
    minPriceInput.value = state.minPrice;
    maxPriceInput.value = state.maxPrice;
    offersCheck.checked = state.offers;
    featuredCheck.checked = state.featured;
    inStockCheck.checked = state.inStock;
    sortSelect.value = state.sort;

    let label = 'All Products';
    if (state.category !== 'all') label = state.category;
    else if (state.offers) label = 'Special Offers';
    else if (state.featured) label = 'Featured Products';
    else if (state.search) label = `Search: "${state.search}"`;

    headingEl.textContent = label;
    breadcrumbEl.textContent = label;
  }

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.search) p.set('search', state.search);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.sort !== 'newest') p.set('sort', state.sort);
    if (state.minPrice) p.set('minPrice', state.minPrice);
    if (state.maxPrice) p.set('maxPrice', state.maxPrice);
    if (state.offers) p.set('offers', 'true');
    if (state.featured) p.set('featured', 'true');
    if (state.inStock) p.set('inStock', 'true');
    if (state.page > 1) p.set('page', String(state.page));
    const qs = p.toString();
    window.history.replaceState({}, '', qs ? `/products.html?${qs}` : '/products.html');
  }

  function renderCategoryChips() {
    const totalCount = categoriesCache.reduce((s, c) => s + c.count, 0);
    catList.innerHTML = [
      `
      <button type="button" class="filter-chip ${state.category === 'all' ? 'active' : ''}" data-cat="all">
        <span>All Categories</span>
        <span style="font-size:0.78rem;opacity:0.75;">${totalCount}</span>
      </button>
      `,
      ...categoriesCache.map(
        (c) => `
        <button type="button" class="filter-chip ${state.category === c.name ? 'active' : ''}" data-cat="${escapeHtml(c.name)}">
          <span>${escapeHtml(c.name)}</span>
          <span style="font-size:0.78rem;opacity:0.75;">${c.count}</span>
        </button>
      `
      ),
    ].join('');

    catList.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        state.page = 1;
        renderCategoryChips();
        fetchProducts();
      });
    });
  }

  async function loadCategories() {
    try {
      const data = await window.API.get('/api/products/categories');
      categoriesCache = data.categories || [];
      renderCategoryChips();
    } catch {
      catList.innerHTML = `<p class="text-muted" style="font-size:0.84rem;">Unable to load categories.</p>`;
    }
  }

  async function fetchProducts() {
    syncControlsFromState();
    syncUrl();
    grid.innerHTML = renderProductSkeletons(6);
    countEl.textContent = 'Loading products...';

    const params = new URLSearchParams({
      sort: state.sort,
      page: String(state.page),
      limit: String(state.limit),
    });
    if (state.search) params.set('search', state.search);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.minPrice !== '') params.set('minPrice', state.minPrice);
    if (state.maxPrice !== '') params.set('maxPrice', state.maxPrice);
    if (state.offers) params.set('offers', 'true');
    if (state.featured) params.set('featured', 'true');
    if (state.inStock) params.set('inStock', 'true');

    try {
      const data = await window.API.get(`/api/products?${params.toString()}`);
      countEl.innerHTML = `Showing <strong>${data.count}</strong> of <strong>${data.total}</strong> products`;

      if (!data.products.length) {
        grid.style.gridTemplateColumns = '1fr';
        grid.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon"><i data-lucide="search-x" style="width:28px;height:28px;"></i></div>
            <h3>No products matched your filters</h3>
            <p>Try removing a filter or searching with a broader keyword to see more items.</p>
            <button type="button" class="btn btn-primary" id="empty-reset-btn">Reset All Filters</button>
          </div>
        `;
        document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
        paginationEl.innerHTML = '';
        refreshIcons();
        return;
      }

      updateGridCols();
      grid.innerHTML = data.products.map(renderProductCard).join('');
      bindAddToCartButtons(grid, data.products);
      renderPagination(data.page, data.pages);
      refreshIcons();
    } catch (err) {
      grid.style.gridTemplateColumns = '1fr';
      grid.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      countEl.textContent = 'Error loading products';
      showToast(err.message, 'error');
    }
  }

  function renderPagination(current, totalPages) {
    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    const buttons = [];
    buttons.push(`<button type="button" class="page-btn" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''}>Prev</button>`);
    for (let i = 1; i <= totalPages; i += 1) {
      buttons.push(`<button type="button" class="page-btn ${i === current ? 'active' : ''}" data-page="${i}">${i}</button>`);
    }
    buttons.push(`<button type="button" class="page-btn" data-page="${current + 1}" ${current >= totalPages ? 'disabled' : ''}>Next</button>`);
    paginationEl.innerHTML = buttons.join('');

    paginationEl.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPage = Number(btn.dataset.page);
        if (nextPage >= 1 && nextPage <= totalPages && nextPage !== state.page) {
          state.page = nextPage;
          fetchProducts();
          window.scrollTo({ top: 140, behavior: 'smooth' });
        }
      });
    });
  }

  function resetFilters() {
    state.search = '';
    state.category = 'all';
    state.sort = 'newest';
    state.minPrice = '';
    state.maxPrice = '';
    state.offers = false;
    state.featured = false;
    state.inStock = false;
    state.page = 1;
    renderCategoryChips();
    fetchProducts();
  }

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      state.page = 1;
      fetchProducts();
    }, 320);
  });

  document.getElementById('apply-price-btn').addEventListener('click', () => {
    state.minPrice = minPriceInput.value.trim();
    state.maxPrice = maxPriceInput.value.trim();
    state.page = 1;
    fetchProducts();
  });

  offersCheck.addEventListener('change', () => {
    state.offers = offersCheck.checked;
    state.page = 1;
    fetchProducts();
  });

  featuredCheck.addEventListener('change', () => {
    state.featured = featuredCheck.checked;
    state.page = 1;
    fetchProducts();
  });

  inStockCheck.addEventListener('change', () => {
    state.inStock = inStockCheck.checked;
    state.page = 1;
    fetchProducts();
  });

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    state.page = 1;
    fetchProducts();
  });

  document.getElementById('clear-filters-btn').addEventListener('click', resetFilters);

  loadCategories();
  fetchProducts();
})();
