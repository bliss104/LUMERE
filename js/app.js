/* ==========================================================================
   LUMÉRE — Storefront Logic, Cart, Search, Fragrance Finder & Page Renderers
   ========================================================================== */

(function () {
  const DATA = window.LUMERE_DATA;
  const CART_KEY = 'lumere_cart_v1';

  /* ---------- Utilities ---------- */
  function formatINR(amount) {
    return DATA.currency + Number(amount).toLocaleString('en-IN');
  }

  function getProductById(id) {
    return DATA.products.find((p) => p.id === id) || DATA.products[0];
  }

  function showToast(message) {
    let toast = document.getElementById('lumere-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'lumere-toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  /* ---------- Cart State ---------- */
  function loadCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    renderCartUI();
  }

  function addToCart(productId, sizeIndex = 0, qty = 1) {
    const product = getProductById(productId);
    const size = product.sizes[sizeIndex] || product.sizes[0];
    const cart = loadCart();
    const key = `${product.id}__${size.label}`;
    const existing = cart.find((item) => item.key === key);

    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        key,
        productId: product.id,
        name: product.name,
        sizeLabel: size.label,
        price: size.price,
        image: product.images[0],
        qty
      });
    }

    saveCart(cart);
    openCart();
    showToast(`Added ${product.shortName} (${size.label}) to your bag`);
  }

  function updateCartQty(key, delta) {
    let cart = loadCart();
    const item = cart.find((i) => i.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((i) => i.key !== key);
    }
    saveCart(cart);
  }

  function removeCartItem(key) {
    const cart = loadCart().filter((i) => i.key !== key);
    saveCart(cart);
  }

  /* ---------- Overlays (Cart, Search, Account, Mobile Nav) ---------- */
  function closeAllOverlays() {
    document.querySelectorAll('.overlay-backdrop, .cart-drawer, .search-overlay, .account-modal, .mobile-drawer').forEach((el) => {
      el.classList.remove('is-open');
    });
    document.body.style.overflow = '';
  }

  function openCart() {
    closeAllOverlays();
    const backdrop = document.getElementById('overlay-backdrop');
    const drawer = document.getElementById('cart-drawer');
    if (backdrop) backdrop.classList.add('is-open');
    if (drawer) drawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function openSearch() {
    closeAllOverlays();
    const overlay = document.getElementById('search-overlay');
    if (overlay) {
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      const input = document.getElementById('search-input');
      if (input) setTimeout(() => input.focus(), 120);
      renderSearchResults('');
    }
  }

  function openAccount() {
    closeAllOverlays();
    const backdrop = document.getElementById('overlay-backdrop');
    const modal = document.getElementById('account-modal');
    if (backdrop) backdrop.classList.add('is-open');
    if (modal) modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function openMobileMenu() {
    closeAllOverlays();
    const drawer = document.getElementById('mobile-drawer');
    if (drawer) {
      drawer.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
  }

  function renderCartUI() {
    const cart = loadCart();
    const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = totalCount;
      el.style.display = totalCount > 0 ? 'inline-flex' : 'none';
    });

    const shippingBar = document.getElementById('cart-shipping-bar');
    if (shippingBar) {
      const remaining = DATA.freeShippingThreshold - subtotal;
      shippingBar.textContent =
        remaining <= 0
          ? 'Complimentary express shipping across India unlocked.'
          : `Add ${formatINR(remaining)} more for complimentary shipping.`;
    }

    const body = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal-value');
    if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);

    if (!body) return;

    if (cart.length === 0) {
      body.innerHTML = `
        <div style="text-align:center; padding: 3.5rem 1rem; color: var(--text-muted);">
          <p class="serif" style="font-size:1.5rem; color:var(--charcoal); margin-bottom:0.5rem;">Your bag is quiet.</p>
          <p style="font-size:0.88rem; margin-bottom:1.75rem;">Explore our reed diffusers and refillable vessels.</p>
          <a href="shop.html" class="btn btn--outline">Explore Collection</a>
        </div>
      `;
      return;
    }

    body.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-item">
        <a href="product.html?id=${item.productId}">
          <img class="cart-item__img" src="${item.image}" alt="${item.name}">
        </a>
        <div>
          <a href="product.html?id=${item.productId}" class="cart-item__title">${item.name}</a>
          <div class="cart-item__variant">${item.sizeLabel}</div>
          <div class="cart-item__bottom">
            <div class="cart-qty">
              <button type="button" aria-label="Decrease quantity" data-cart-dec="${item.key}">−</button>
              <span>${item.qty}</span>
              <button type="button" aria-label="Increase quantity" data-cart-inc="${item.key}">+</button>
            </div>
            <div style="display:flex; align-items:center; gap:0.85rem;">
              <span style="font-size:0.9rem;">${formatINR(item.price * item.qty)}</span>
              <button type="button" style="font-size:0.7rem; letter-spacing:0.12em; text-transform:uppercase; color:var(--text-muted);" data-cart-remove="${item.key}">Remove</button>
            </div>
          </div>
        </div>
      </div>
    `
      )
      .join('');
  }

  /* ---------- Search ---------- */
  function renderSearchResults(query) {
    const container = document.getElementById('search-results');
    if (!container) return;
    const q = query.trim().toLowerCase();
    const matches = q
      ? DATA.products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.notesSummary.toLowerCase().includes(q) ||
            p.collection.toLowerCase().includes(q) ||
            p.moodLabel.toLowerCase().includes(q)
        )
      : DATA.products.slice(0, 4);

    if (matches.length === 0) {
      container.innerHTML = `<p style="color:var(--text-muted); padding:2rem 0;">No fragrances matched “${query}”. Try Santal, Fig, Neroli, Amber, or Refill.</p>`;
      return;
    }

    container.innerHTML = `
      <div class="product-grid" style="grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));">
        ${matches
          .map(
            (p) => `
          <article class="product-card">
            <a href="product.html?id=${p.id}" class="product-card__media">
              <img class="product-card__img product-card__img--primary" src="${p.images[0]}" alt="${p.name}" loading="lazy">
            </a>
            <div class="product-card__meta">
              <a href="product.html?id=${p.id}" class="product-card__title">${p.shortName}</a>
              <span class="product-card__price">${formatINR(p.sizes[0].price)}</span>
            </div>
            <p class="product-card__notes">${p.notesSummary}</p>
          </article>
        `
          )
          .join('')}
      </div>
    `;
  }

  /* ---------- Product Card Template ---------- */
  function renderProductCard(p) {
    const hoverImg = p.images[1] || p.images[0];
    const volumeText = p.sizes.map((s) => s.label).join(' / ');
    return `
      <article class="product-card reveal">
        <div class="product-card__media">
          <a href="product.html?id=${p.id}" aria-label="View ${p.name}">
            <img class="product-card__img product-card__img--primary" src="${p.images[0]}" alt="${p.name}" loading="lazy">
            <img class="product-card__img product-card__img--hover" src="${hoverImg}" alt="${p.name} lifestyle view" loading="lazy">
          </a>
          <button type="button" class="product-card__quick-add" data-quick-add="${p.id}">
            Quick Add — ${formatINR(p.sizes[0].price)}
          </button>
        </div>
        <div class="product-card__meta">
          <a href="product.html?id=${p.id}" class="product-card__title">${p.name}</a>
          <span class="product-card__price">${formatINR(p.sizes[0].price)}</span>
        </div>
        <p class="product-card__notes">${p.notesSummary}</p>
        <div class="product-card__volume">${volumeText}</div>
      </article>
    `;
  }

  /* ---------- Homepage Renderers ---------- */
  function initHomePage() {
    const bestsellersGrid = document.getElementById('bestsellers-grid');
    if (bestsellersGrid) {
      const bestsellers = DATA.products.filter((p) => p.bestseller);
      bestsellersGrid.innerHTML = bestsellers.map(renderProductCard).join('');
    }

    const hero = document.querySelector('.hero');
    if (hero) {
      requestAnimationFrame(() => hero.classList.add('is-loaded'));
    }

    initFragranceFinder();
  }

  function initFragranceFinder() {
    const tabs = document.querySelectorAll('[data-mood-tab]');
    const resultBox = document.getElementById('finder-result');
    if (!tabs.length || !resultBox) return;

    function renderMood(moodKey) {
      const mood = DATA.moods[moodKey];
      if (!mood) return;
      const product = getProductById(mood.productId);

      tabs.forEach((t) => t.classList.toggle('is-active', t.dataset.moodTab === moodKey));

      resultBox.innerHTML = `
        <div class="finder-result__media">
          <img src="${product.images[0]}" alt="${product.name}">
        </div>
        <div>
          <span class="eyebrow">${mood.title}</span>
          <h3 class="section-title" style="margin:0.7rem 0 0.85rem; font-size:clamp(1.85rem, 3vw, 2.6rem);">${product.name}</h3>
          <p class="lead" style="margin-bottom:1.1rem;">${mood.subtitle}</p>
          <p style="font-size:0.94rem; color:var(--text-secondary);">${product.description}</p>
          <div class="finder-result__notes">
            ${mood.notes.map((n) => `<span class="note-pill">${n}</span>`).join('')}
          </div>
          <div class="finder-result__actions">
            <button type="button" class="btn btn--primary" data-quick-add="${product.id}">
              Add to Bag — ${formatINR(product.sizes[0].price)}
            </button>
            <a href="product.html?id=${product.id}" class="btn btn--outline">View Details</a>
          </div>
        </div>
      `;
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => renderMood(tab.dataset.moodTab));
    });

    renderMood('calm');
  }

  /* ---------- Shop Page Renderer ---------- */
  function initShopPage() {
    const grid = document.getElementById('shop-product-grid');
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    let activeFilter = params.get('collection') || 'all';
    const filterButtons = document.querySelectorAll('[data-filter]');
    const countEl = document.getElementById('shop-count');

    function render() {
      let list = DATA.products;
      if (activeFilter === 'signature') list = list.filter((p) => p.collection === 'Signature');
      else if (activeFilter === 'botanical') list = list.filter((p) => p.collection === 'Botanical');
      else if (activeFilter === 'refill') list = list.filter((p) => p.collection === 'Refill');
      else if (activeFilter === 'diffusers') list = list.filter((p) => p.category === 'diffuser');

      filterButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.filter === activeFilter);
      });

      if (countEl) countEl.textContent = `${list.length} fragrances`;
      grid.innerHTML = list.map(renderProductCard).join('');
      observeReveals();
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        render();
      });
    });

    render();
  }

  /* ---------- Product Detail Page Renderer ---------- */
  function initProductPage() {
    const root = document.getElementById('pdp-root');
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const product = getProductById(params.get('id'));
    let selectedSizeIndex = 0;
    let quantity = 1;

    document.title = `${product.name} — LUMÉRE`;

    const refillProduct = product.refillId ? getProductById(product.refillId) : null;
    const related = DATA.products.filter((p) => p.id !== product.id && p.category === product.category).slice(0, 4);

    root.innerHTML = `
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="index.html">Home</a>
        <span>/</span>
        <a href="shop.html">Shop</a>
        <span>/</span>
        <span style="color:var(--charcoal);">${product.shortName}</span>
      </nav>

      <div class="pdp-grid">
        <div class="pdp-gallery">
          <div class="pdp-gallery__main">
            <img id="pdp-main-img" src="${product.images[0]}" alt="${product.name}">
          </div>
          <div class="pdp-gallery__thumbs">
            ${product.images
              .map(
                (src, idx) => `
              <button type="button" class="pdp-thumb ${idx === 0 ? 'is-active' : ''}" data-thumb-src="${src}">
                <img src="${src}" alt="${product.name} view ${idx + 1}">
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="pdp-info">
          <span class="eyebrow">The ${product.collection} Collection</span>
          <h1 class="pdp-title">${product.name}</h1>
          <div class="pdp-price" id="pdp-price">${formatINR(product.sizes[0].price)}</div>
          <p class="pdp-desc">${product.description}</p>

          <div class="olfactory-box">
            <div>
              <div class="olfactory-tier__label">Top Notes</div>
              <div class="olfactory-tier__notes">${product.pyramid.top}</div>
            </div>
            <div>
              <div class="olfactory-tier__label">Middle Notes</div>
              <div class="olfactory-tier__notes">${product.pyramid.middle}</div>
            </div>
            <div>
              <div class="olfactory-tier__label">Base Notes</div>
              <div class="olfactory-tier__notes">${product.pyramid.base}</div>
            </div>
          </div>

          <div class="size-selector">
            <span class="size-selector__label">Select Volume — <span id="pdp-longevity">Estimated longevity: ${product.sizes[0].longevity}</span></span>
            <div class="size-options">
              ${product.sizes
                .map(
                  (s, idx) => `
                <button type="button" class="size-btn ${idx === 0 ? 'is-active' : ''}" data-size-idx="${idx}">
                  ${s.label} · ${formatINR(s.price)}
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="pdp-actions">
            <div class="qty-control">
              <button type="button" id="pdp-qty-dec" aria-label="Decrease quantity">−</button>
              <span id="pdp-qty-val">1</span>
              <button type="button" id="pdp-qty-inc" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn--primary btn--full" id="pdp-add-btn">
              Add to Bag — ${formatINR(product.sizes[0].price)}
            </button>
          </div>

          <div class="accordion">
            <div class="accordion-item is-open">
              <button type="button" class="accordion-trigger">
                <span>Product Details</span>
                <span>+</span>
              </button>
              <div class="accordion-content">
                <div class="accordion-inner">${product.details}</div>
              </div>
            </div>
            <div class="accordion-item">
              <button type="button" class="accordion-trigger">
                <span>Usage & Care Ritual</span>
                <span>+</span>
              </button>
              <div class="accordion-content">
                <div class="accordion-inner">${product.usage}</div>
              </div>
            </div>
            <div class="accordion-item">
              <button type="button" class="accordion-trigger">
                <span>Estimated Longevity & Shipping</span>
                <span>+</span>
              </button>
              <div class="accordion-content">
                <div class="accordion-inner">
                  100 ml lasts 8–10 weeks; 200 ml lasts 16–20 weeks depending on airflow and reed count. Complimentary shipping on orders above ${formatINR(DATA.freeShippingThreshold)}.
                </div>
              </div>
            </div>
          </div>

          ${
            refillProduct
              ? `
            <div class="refill-pairing">
              <img src="${refillProduct.images[0]}" alt="${refillProduct.name}">
              <div style="flex:1;">
                <span class="eyebrow" style="font-size:0.64rem;">Recommended Refill</span>
                <div class="serif" style="font-size:1.2rem; margin:0.15rem 0;">${refillProduct.name}</div>
                <div style="font-size:0.84rem; color:var(--text-secondary);">From ${formatINR(refillProduct.sizes[0].price)} · Includes fresh reeds</div>
              </div>
              <a href="product.html?id=${refillProduct.id}" class="btn btn--outline" style="padding:0.65rem 1.15rem;">View</a>
            </div>
          `
              : ''
          }
        </div>
      </div>
    `;

    const relatedGrid = document.getElementById('related-products-grid');
    if (relatedGrid) {
      relatedGrid.innerHTML = related.map(renderProductCard).join('');
    }

    // Gallery thumbs
    root.querySelectorAll('.pdp-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('pdp-main-img').src = btn.dataset.thumbSrc;
        root.querySelectorAll('.pdp-thumb').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });

    // Size selector
    const priceEl = document.getElementById('pdp-price');
    const longevityEl = document.getElementById('pdp-longevity');
    const addBtn = document.getElementById('pdp-add-btn');

    function syncPrice() {
      const s = product.sizes[selectedSizeIndex];
      priceEl.textContent = formatINR(s.price);
      longevityEl.textContent = `Estimated longevity: ${s.longevity}`;
      addBtn.textContent = `Add to Bag — ${formatINR(s.price * quantity)}`;
    }

    root.querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSizeIndex = Number(btn.dataset.sizeIdx);
        root.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        syncPrice();
      });
    });

    // Qty
    document.getElementById('pdp-qty-dec').addEventListener('click', () => {
      quantity = Math.max(1, quantity - 1);
      document.getElementById('pdp-qty-val').textContent = quantity;
      syncPrice();
    });

    document.getElementById('pdp-qty-inc').addEventListener('click', () => {
      quantity += 1;
      document.getElementById('pdp-qty-val').textContent = quantity;
      syncPrice();
    });

    addBtn.addEventListener('click', () => {
      addToCart(product.id, selectedSizeIndex, quantity);
    });

    // Accordions
    root.querySelectorAll('.accordion-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        trigger.parentElement.classList.toggle('is-open');
      });
    });
  }

  /* ---------- Refills Page Configurator ---------- */
  function initRefillsPage() {
    const configRoot = document.getElementById('refill-configurator');
    if (!configRoot) return;

    const refills = DATA.products.filter((p) => p.category === 'refill');
    let selectedRefill = refills[0];
    let selectedSizeIdx = 0;

    function renderConfigurator() {
      const size = selectedRefill.sizes[selectedSizeIdx];
      configRoot.innerHTML = `
        <div class="finder-result" style="background-color:var(--warm-white);">
          <div class="finder-result__media">
            <img src="${selectedRefill.images[0]}" alt="${selectedRefill.name}">
          </div>
          <div>
            <span class="eyebrow">Step 01 · Choose Your Fragrance</span>
            <div class="filter-pills" style="margin:0.85rem 0 1.8rem;">
              ${refills
                .map(
                  (r) => `
                <button type="button" class="filter-pill ${r.id === selectedRefill.id ? 'is-active' : ''}" data-refill-select="${r.id}">
                  ${r.shortName.replace(' Refill', '')}
                </button>
              `
                )
                .join('')}
            </div>

            <span class="eyebrow">Step 02 · Select Refill Size</span>
            <div class="size-options" style="margin:0.85rem 0 1.6rem;">
              ${selectedRefill.sizes
                .map(
                  (s, idx) => `
                <button type="button" class="size-btn ${idx === selectedSizeIdx ? 'is-active' : ''}" data-refill-size="${idx}">
                  ${s.label} · ${formatINR(s.price)}
                </button>
              `
                )
                .join('')}
            </div>

            <p style="font-size:0.92rem; color:var(--text-secondary); margin-bottom:1.5rem;">
              ${selectedRefill.description} Estimated longevity: <strong>${size.longevity}</strong>.
            </p>

            <button type="button" class="btn btn--primary" id="refill-config-add">
              Add Compatible Refill — ${formatINR(size.price)}
            </button>
          </div>
        </div>
      `;

      configRoot.querySelectorAll('[data-refill-select]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRefill = getProductById(btn.dataset.refillSelect);
          renderConfigurator();
        });
      });

      configRoot.querySelectorAll('[data-refill-size]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedSizeIdx = Number(btn.dataset.refillSize);
          renderConfigurator();
        });
      });

      document.getElementById('refill-config-add').addEventListener('click', () => {
        addToCart(selectedRefill.id, selectedSizeIdx, 1);
      });
    }

    renderConfigurator();
  }

  /* ---------- Scroll Header & Reveal Observer ---------- */
  function initHeaderScroll() {
    const header = document.querySelector('.site-header--transparent');
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function observeReveals() {
    const els = document.querySelectorAll('.reveal:not(.is-visible)');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Global Event Delegation ---------- */
  function bindGlobalEvents() {
    document.addEventListener('click', (e) => {
      const quickAdd = e.target.closest('[data-quick-add]');
      if (quickAdd) {
        addToCart(quickAdd.dataset.quickAdd, 0, 1);
        return;
      }

      if (e.target.closest('[data-open-cart]')) {
        openCart();
        return;
      }
      if (e.target.closest('[data-open-search]')) {
        openSearch();
        return;
      }
      if (e.target.closest('[data-open-account]')) {
        openAccount();
        return;
      }
      if (e.target.closest('[data-open-mobile]')) {
        openMobileMenu();
        return;
      }
      if (e.target.closest('[data-close-overlay]') || e.target.id === 'overlay-backdrop') {
        closeAllOverlays();
        return;
      }

      const inc = e.target.closest('[data-cart-inc]');
      if (inc) {
        updateCartQty(inc.dataset.cartInc, 1);
        return;
      }
      const dec = e.target.closest('[data-cart-dec]');
      if (dec) {
        updateCartQty(dec.dataset.cartDec, -1);
        return;
      }
      const rem = e.target.closest('[data-cart-remove]');
      if (rem) {
        removeCartItem(rem.dataset.cartRemove);
        return;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllOverlays();
    });

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
    }

    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        const cart = loadCart();
        if (cart.length === 0) return;
        saveCart([]);
        closeAllOverlays();
        showToast('Thank you for your LUMÉRE order. Confirmation sent.');
      });
    }

    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
      newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const msg = document.getElementById('newsletter-msg');
        if (msg) msg.textContent = 'Welcome to LUMÉRE. Your first ritual note is on its way.';
        newsletterForm.reset();
      });
    }

    const accountForm = document.getElementById('account-form');
    if (accountForm) {
      accountForm.addEventListener('submit', (e) => {
        e.preventDefault();
        closeAllOverlays();
        showToast('Signed in to your LUMÉRE Atelier account.');
        accountForm.reset();
      });
    }
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initHeaderScroll();
    renderCartUI();
    bindGlobalEvents();
    initHomePage();
    initShopPage();
    initProductPage();
    initRefillsPage();
    observeReveals();
  });
})();
