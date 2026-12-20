(function initProductDetail() {
  const { escapeHtml, formatMoney } = window.Store;
  const {
    initLayout,
    renderProductCard,
    bindAddToCartButtons,
    refreshIcons,
    showToast,
    pulseCartBadge,
  } = window.UI;

  initLayout('products');

  const container = document.getElementById('product-detail-container');
  const bcName = document.getElementById('bc-product-name');
  const relatedSection = document.getElementById('related-section');
  const relatedGrid = document.getElementById('related-grid');

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  if (!productId) {
    container.innerHTML = `
      <div class="empty-state mt-3 mb-3">
        <div class="empty-icon"><i data-lucide="package-x" style="width:28px;height:28px;"></i></div>
        <h3>Product not specified</h3>
        <p>Please choose a product from our catalog to view its full details.</p>
        <a href="/products.html" class="btn btn-primary">Browse Products</a>
      </div>
    `;
    refreshIcons();
    return;
  }

  async function loadProduct() {
    try {
      const data = await window.API.get(`/api/products/${encodeURIComponent(productId)}`);
      const p = data.product;
      const related = data.related || [];
      const price = Number(p.price);
      const orig = p.originalPrice ? Number(p.originalPrice) : 0;
      const discount = orig > price ? Math.round(((orig - price) / orig) * 100) : 0;
      const inStock = Number(p.stock) > 0;

      document.title = `${p.name} — NovaMart`;
      bcName.textContent = p.name;

      container.innerHTML = `
        <div class="detail-grid">
          <div class="detail-gallery">
            ${p.badge ? `<span class="badge badge-solid" style="position:absolute;top:16px;left:16px;z-index:2;font-size:0.78rem;padding:6px 12px;">${escapeHtml(p.badge)}</span>` : ''}
            ${discount > 0 ? `<span class="product-discount-pill" style="top:16px;right:16px;font-size:0.82rem;padding:5px 10px;">-${discount}% OFF</span>` : ''}
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
          </div>

          <div class="detail-info">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <a href="/products.html?category=${encodeURIComponent(p.category)}" class="badge badge-primary">${escapeHtml(p.category)}</a>
              <span style="font-size:0.84rem;color:var(--text-muted);font-weight:600;">Brand: ${escapeHtml(p.brand || 'NovaMart')}</span>
            </div>

            <h1 class="detail-title">${escapeHtml(p.name)}</h1>

            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <span class="product-rating" style="font-size:0.95rem;">
                <i data-lucide="star" style="width:17px;height:17px;fill:#f59e0b;color:#f59e0b;"></i>
                ${Number(p.rating || 4.5).toFixed(1)}
                <span>(${Number(p.numReviews || 0)} customer reviews)</span>
              </span>
              <span class="badge ${inStock ? (p.stock <= 10 ? 'badge-warning' : 'badge-success') : 'badge-danger'}">
                <i data-lucide="${inStock ? 'check-circle-2' : 'alert-circle'}" style="width:13px;height:13px;"></i>
                ${inStock ? (p.stock <= 10 ? `Only ${p.stock} left in stock` : `In Stock (${p.stock} available)`) : 'Out of Stock'}
              </span>
            </div>

            <div class="detail-price-box">
              <span class="detail-price">${formatMoney(price)}</span>
              ${orig > price ? `<span class="detail-original">${formatMoney(orig)}</span>` : ''}
              ${discount > 0 ? `<span class="badge badge-success">You save ${formatMoney(orig - price)}</span>` : ''}
            </div>

            <p style="color:var(--text-secondary);font-size:0.98rem;line-height:1.7;">
              ${escapeHtml(p.description)}
            </p>

            <div class="detail-cta-row">
              <div class="qty-picker" aria-label="Quantity">
                <button type="button" class="qty-btn" id="qty-dec" ${!inStock ? 'disabled' : ''}>−</button>
                <span class="qty-value" id="qty-val">1</span>
                <button type="button" class="qty-btn" id="qty-inc" ${!inStock ? 'disabled' : ''}>+</button>
              </div>
              <button type="button" class="btn btn-primary btn-lg" id="detail-add-cart" ${!inStock ? 'disabled' : ''}>
                <i data-lucide="shopping-cart" style="width:18px;height:18px;"></i>
                ${inStock ? 'Add to Cart' : 'Out of Stock'}
              </button>
              <button type="button" class="btn btn-secondary btn-lg" id="detail-buy-now" ${!inStock ? 'disabled' : ''}>
                <i data-lucide="zap" style="width:18px;height:18px;"></i>
                Buy Now
              </button>
            </div>

            <div class="detail-perks">
              <div class="detail-perk"><i data-lucide="truck" style="width:16px;height:16px;color:var(--primary);"></i> Free ship $75+</div>
              <div class="detail-perk"><i data-lucide="shield-check" style="width:16px;height:16px;color:var(--primary);"></i> 1-Year Warranty</div>
              <div class="detail-perk"><i data-lucide="rotate-ccw" style="width:16px;height:16px;color:var(--primary);"></i> 30-Day Returns</div>
            </div>

            ${
              Array.isArray(p.specs) && p.specs.length
                ? `
                <div class="mt-2">
                  <h3 style="font-size:1rem;font-weight:800;margin-bottom:10px;">Specifications</h3>
                  <table class="specs-table">
                    <tbody>
                      ${p.specs
                        .map(
                          (s) => `
                          <tr>
                            <th>${escapeHtml(s.label)}</th>
                            <td>${escapeHtml(s.value)}</td>
                          </tr>
                        `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              `
                : ''
            }
          </div>
        </div>
      `;

      let qty = 1;
      const qtyVal = document.getElementById('qty-val');
      document.getElementById('qty-dec')?.addEventListener('click', () => {
        if (qty > 1) {
          qty -= 1;
          qtyVal.textContent = qty;
        }
      });
      document.getElementById('qty-inc')?.addEventListener('click', () => {
        if (qty < p.stock) {
          qty += 1;
          qtyVal.textContent = qty;
        }
      });

      document.getElementById('detail-add-cart')?.addEventListener('click', () => {
        const res = window.Store.addToCart(p, qty);
        showToast(res.message, res.ok ? 'success' : 'error');
        if (res.ok) pulseCartBadge();
      });

      document.getElementById('detail-buy-now')?.addEventListener('click', () => {
        const res = window.Store.addToCart(p, qty);
        if (!res.ok) {
          showToast(res.message, 'error');
          return;
        }
        window.location.href = '/checkout.html';
      });

      if (related.length) {
        relatedSection.style.display = 'block';
        relatedGrid.innerHTML = related.map(renderProductCard).join('');
        bindAddToCartButtons(relatedGrid, related);
      }

      refreshIcons();
    } catch (err) {
      container.innerHTML = `
        <div class="empty-state mt-3 mb-3">
          <div class="empty-icon"><i data-lucide="alert-triangle" style="width:28px;height:28px;"></i></div>
          <h3>Product not found</h3>
          <p>${escapeHtml(err.message)}</p>
          <a href="/products.html" class="btn btn-primary">Back to Products</a>
        </div>
      `;
      refreshIcons();
    }
  }

  loadProduct();
})();
