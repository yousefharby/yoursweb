// ============================================
// YOURS – Main Application Logic
// ============================================

// ---- State ----
let cart = JSON.parse(localStorage.getItem('yours_cart') || '[]');
let currentLang = localStorage.getItem('yours_lang') || 'ar';
let currentFilter = 'all';
let currentSort = 'default';
let heroIndex = 0;
let heroInterval;
let timerInterval;
let visitorCount = Math.floor(Math.random() * 100) + 280;
let orderCount = Math.floor(Math.random() * 20) + 40;

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
  initLang();
  renderProducts();
  updateCartUI();
  startHeroSlider();
  startTimer();
  startLiveStats();
  initScrollEffects();
  showPopup();
  initHeader();
});

// ============ QUICK ADMIN ACCESS ============
// Type "admin" or "mona" (or "ادمن" / "مني") anywhere on the page while
// just browsing (not while typing inside a field) to jump straight into
// the admin dashboard — no prompts, no password dialog, no friction.
(function initAdminQuickAccess() {
  const triggers = ['admin', 'mona', 'ادمن', 'مني'];
  let buffer = '';

  document.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return; // never hijack real typing in forms

    if (e.key === 'Backspace') { buffer = buffer.slice(0, -1); return; }
    if (e.key.length !== 1) return; // ignore Shift, Enter, arrows, etc.

    buffer = (buffer + e.key).slice(-12).toLowerCase();

    for (const t of triggers) {
      if (buffer.endsWith(t)) {
        sessionStorage.setItem('yours_admin_direct', '1');
        window.location.href = 'admin.html';
        return;
      }
    }
  });
})();

// ============ LANGUAGE ============
function switchLang(lang) {
  currentLang = lang;
  localStorage.setItem('yours_lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-ar][data-en]').forEach(el => {
    el.textContent = el.getAttribute(`data-${lang}`);
  });

  document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.lang-btn').forEach(btn => {
    if (btn.textContent.trim().includes(lang === 'ar' ? 'عربي' : 'EN')) btn.classList.add('active');
  });

  // Update placeholders
  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.placeholder = lang === 'ar' ? 'شامبو، ماسك، سيروم...' : 'Shampoo, Mask, Serum...';

  renderProducts();
}

function initLang() {
  if (currentLang === 'en') switchLang('en');
}

// ============ PRODUCTS RENDER ============
function renderProducts() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  let filtered = currentFilter === 'all'
    ? YOURS_PRODUCTS.filter(p => p.soldAlone)
    : YOURS_PRODUCTS.filter(p => p.category === currentFilter && p.soldAlone);

  filtered = applySort(filtered);

  grid.innerHTML = filtered.map(p => productCardHTML(p)).join('');

  // Animate
  grid.querySelectorAll('.product-card').forEach((el, i) => {
    el.style.animationDelay = `${i * 60}ms`;
    el.classList.add('fade-in');
    setTimeout(() => el.classList.add('visible'), 50 + i * 60);
  });
}

function productCardHTML(p) {
  const name = currentLang === 'ar' ? p.nameAr : p.nameEn;
  const desc = currentLang === 'ar' ? p.descAr : p.descEn;
  const addLabel = currentLang === 'ar' ? 'أضيفي للسلة' : 'Add to Cart';
  const oldPriceHTML = p.oldPrice ? `<span class="price-old">${p.oldPrice} ج</span>` : '';
  const tagHTML = p.tag ? `<div class="product-tag">${p.tag}</div>` : '';

  return `
    <div class="product-card" data-category="${p.category}">
      ${tagHTML}
      <div class="product-circle-wrap">
        <div class="product-circle">
          <img src="${p.image}" alt="${name}" loading="lazy" />
        </div>
      </div>
      <div class="product-info">
        <h4>${name}</h4>
        <p class="product-desc">${desc}</p>
        <p class="product-size">${p.size}</p>
        <div class="product-price">
          <span class="price-new">${p.price} ج</span>
          ${oldPriceHTML}
        </div>
        <button class="btn-gold-sm" onclick="addToCart('${p.id}', '${name}', ${p.price}, '${p.image}')">${addLabel}</button>
      </div>
    </div>
  `;
}

function filterProducts(cat) {
  currentFilter = cat;
  document.querySelectorAll('.filter-tab').forEach(tab => tab.classList.remove('active'));
  event.target.classList.add('active');
  renderProducts();
}

// ============ SORT (by price / size / quantity) ============
function toggleSortMenu(e) {
  if (e) e.stopPropagation();
  document.getElementById('sort-menu')?.classList.toggle('active');
  document.getElementById('sort-btn')?.classList.toggle('active');
}

function sortProducts(sortType, e) {
  if (e) e.stopPropagation();
  currentSort = sortType;
  document.querySelectorAll('.sort-menu button').forEach(b => b.classList.remove('active-sort'));
  document.querySelector(`.sort-menu button[data-sort="${sortType}"]`)?.classList.add('active-sort');
  document.getElementById('sort-menu')?.classList.remove('active');
  document.getElementById('sort-btn')?.classList.remove('active');
  renderProducts();
}

function applySort(list) {
  const arr = [...list];
  switch (currentSort) {
    case 'price-asc': return arr.sort((a, b) => a.price - b.price);
    case 'price-desc': return arr.sort((a, b) => b.price - a.price);
    case 'size-desc': return arr.sort((a, b) => parseSizeValue(b.size) - parseSizeValue(a.size));
    default: return arr;
  }
}

function parseSizeValue(sizeStr) {
  const match = String(sizeStr).match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
}

// Close the sort dropdown when clicking anywhere outside it
document.addEventListener('click', (e) => {
  const menu = document.getElementById('sort-menu');
  const btn = document.getElementById('sort-btn');
  if (menu && menu.classList.contains('active') && !menu.contains(e.target) && e.target !== btn) {
    menu.classList.remove('active');
    btn?.classList.remove('active');
  }
});

// ============ CART ============
function addToCart(id, name, price, image) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ id, name, price, image, qty: 1 });
  }
  saveCart();
  updateCartUI();
  showCartToast(name);
  toggleCart(true);
}

function addCollectionToCart(colId) {
  const col = YOURS_COLLECTIONS[colId];
  if (!col) return;
  const name = currentLang === 'ar' ? col.nameAr : col.nameEn;
  addToCart(colId, name, col.price, col.image);
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  saveCart();
  updateCartUI();
}

function saveCart() {
  localStorage.setItem('yours_cart', JSON.stringify(cart));
}

function updateCartUI() {
  const total_items = cart.reduce((s, i) => s + i.qty, 0);
  const badge = document.getElementById('cart-badge');
  if (badge) badge.textContent = total_items;

  const cartItemsEl = document.getElementById('cart-items');
  const cartEmpty = document.getElementById('cart-empty');
  const cartFooter = document.getElementById('cart-footer');

  if (!cartItemsEl) return;

  if (cart.length === 0) {
    if (cartEmpty) cartEmpty.style.display = 'flex';
    if (cartFooter) cartFooter.style.display = 'none';
    return;
  }

  if (cartEmpty) cartEmpty.style.display = 'none';
  if (cartFooter) cartFooter.style.display = 'block';

  let html = '';
  cart.forEach(item => {
    html += `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <span>${item.price * item.qty} ج</span>
        </div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="updateQty('${item.id}', -1)">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
        </div>
      </div>
    `;
  });

  cartItemsEl.innerHTML = html;

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const totalQty = cart.reduce((s, i) => s + i.qty, 0);

  let discount = 0;
  if (totalQty >= 4) discount = Math.round(subtotal * 0.30);
  else if (totalQty >= 3) discount = Math.round(subtotal * 0.20);
  else if (totalQty >= 2) discount = Math.round(subtotal * 0.10);

  const discountRow = document.getElementById('cart-discount-row');
  const discountAmt = document.getElementById('discount-amount');
  const totalEl = document.getElementById('cart-total');

  if (discount > 0 && discountRow) {
    discountRow.style.display = 'flex';
    if (discountAmt) discountAmt.textContent = `- ${discount} ج`;
  } else if (discountRow) {
    discountRow.style.display = 'none';
  }

  if (totalEl) totalEl.textContent = `${subtotal - discount} ج`;
}

function toggleCart(forceOpen) {
  const sidebar = document.getElementById('cart-sidebar');
  const overlay = document.getElementById('cart-overlay');
  if (!sidebar) return;
  const isOpen = sidebar.classList.contains('active');
  if (forceOpen === true) {
    sidebar.classList.add('active');
    overlay.classList.add('active');
  } else if (forceOpen === false || isOpen) {
    sidebar.classList.remove('active');
    overlay.classList.remove('active');
  } else {
    sidebar.classList.add('active');
    overlay.classList.add('active');
  }
}

function showCartToast(name) {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed; bottom: 100px; right: 20px; z-index: 9999;
    background: #1a1a0a; border: 1px solid #C9A84C; border-radius: 12px;
    padding: 14px 20px; font-size: 13px; color: #fff; max-width: 260px;
    box-shadow: 0 8px 30px rgba(0,0,0,0.5);
    animation: slideUp 0.3s ease;
  `;
  toast.innerHTML = `<span style="color:#C9A84C">✓</span> تمت الإضافة للسلة`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
}

// ============ CHECKOUT ============
function proceedToCheckout() {
  toggleCart(false);
  const modal = document.getElementById('checkout-modal');
  if (!modal) return;
  modal.style.display = 'flex';

  const summaryEl = document.getElementById('checkout-items-summary');
  const totalEl = document.getElementById('checkout-total-val');

  if (summaryEl) {
    summaryEl.innerHTML = cart.map(i =>
      `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(201,168,76,0.1);font-size:13px">
        <span>${i.name} × ${i.qty}</span>
        <span style="color:#C9A84C">${i.price * i.qty} ج</span>
      </div>`
    ).join('');
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  let discount = 0;
  if (totalQty >= 4) discount = Math.round(subtotal * 0.30);
  else if (totalQty >= 3) discount = Math.round(subtotal * 0.20);
  else if (totalQty >= 2) discount = Math.round(subtotal * 0.10);

  if (totalEl) totalEl.textContent = `${subtotal - discount} ج`;
}

function closeCheckout() {
  const modal = document.getElementById('checkout-modal');
  if (modal) modal.style.display = 'none';
}

async function submitOrder() {
  const name = document.getElementById('order-name')?.value.trim();
  const phone = document.getElementById('order-phone')?.value.trim();
  const address = document.getElementById('order-address')?.value.trim();
  const notes = document.getElementById('order-notes')?.value.trim();

  if (!name || !phone || !address) {
    alert('من فضلك اكملي البيانات المطلوبة');
    return;
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  let discount = 0;
  if (totalQty >= 4) discount = Math.round(subtotal * 0.30);
  else if (totalQty >= 3) discount = Math.round(subtotal * 0.20);
  else if (totalQty >= 2) discount = Math.round(subtotal * 0.10);

  const order = {
    id: 'ORD-' + Date.now(),
    name,
    phone,
    address,
    notes,
    items: cart,
    subtotal,
    discount,
    total: subtotal - discount,
    status: 'جديد',
    date: new Date().toLocaleString('ar-EG'),
    timestamp: Date.now()
  };

  // Save to localStorage (acts as local DB, real Firebase in production)
  const orders = JSON.parse(localStorage.getItem('yours_orders') || '[]');
  orders.unshift(order);
  localStorage.setItem('yours_orders', JSON.stringify(orders));

  // Clear cart
  cart = [];
  saveCart();
  updateCartUI();
  closeCheckout();

  // Success message
  showSuccessModal(order);
}

function showSuccessModal(order) {
  const div = document.createElement('div');
  div.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.9);z-index:9999;
    display:flex;align-items:center;justify-content:center;padding:20px;
  `;
  div.innerHTML = `
    <div style="background:#161616;border:1px solid #C9A84C;border-radius:16px;padding:48px 40px;text-align:center;max-width:440px;width:100%">
      <div style="font-size:60px;margin-bottom:20px">🎉</div>
      <h2 style="font-family:'Playfair Display',serif;font-size:28px;color:#C9A84C;margin-bottom:12px">تم استلام طلبك!</h2>
      <p style="color:#888;margin-bottom:8px">رقم الطلب: <strong style="color:#fff">${order.id}</strong></p>
      <p style="color:#888;margin-bottom:24px">سنتواصل معك قريباً على الرقم ${order.phone}</p>
      <p style="color:#C9A84C;font-size:22px;font-weight:700;margin-bottom:24px">الإجمالي: ${order.total} ج</p>
      <button onclick="this.closest('[style]').remove()" style="background:#C9A84C;color:#000;border:none;padding:14px 40px;border-radius:50px;font-size:16px;font-weight:700;cursor:pointer;font-family:'Cairo',sans-serif">حسناً 💛</button>
    </div>
  `;
  document.body.appendChild(div);
}

// ============ HERO SLIDER ============
function startHeroSlider() {
  heroInterval = setInterval(() => slideHero(1), 5000);
}

function slideHero(dir) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-dot');
  slides[heroIndex].classList.remove('active');
  dots[heroIndex]?.classList.remove('active');
  heroIndex = (heroIndex + dir + slides.length) % slides.length;
  slides[heroIndex].classList.add('active');
  dots[heroIndex]?.classList.add('active');
  clearInterval(heroInterval);
  heroInterval = setInterval(() => slideHero(1), 5000);
}

function goToSlide(i) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-dot');
  slides[heroIndex].classList.remove('active');
  dots[heroIndex]?.classList.remove('active');
  heroIndex = i;
  slides[heroIndex].classList.add('active');
  dots[heroIndex]?.classList.add('active');
}

// ============ TIMER ============
function startTimer() {
  // Load or create timer end time
  let endTime = localStorage.getItem('yours_timer_end');
  if (!endTime || Date.now() > parseInt(endTime)) {
    endTime = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    localStorage.setItem('yours_timer_end', endTime);
  }

  timerInterval = setInterval(() => {
    const remaining = parseInt(localStorage.getItem('yours_timer_end')) - Date.now();
    if (remaining <= 0) {
      localStorage.setItem('yours_timer_end', Date.now() + 24 * 60 * 60 * 1000);
      return;
    }
    const h = Math.floor(remaining / 3600000);
    const m = Math.floor((remaining % 3600000) / 60000);
    const s = Math.floor((remaining % 60000) / 1000);
    const hEl = document.getElementById('timer-h');
    const mEl = document.getElementById('timer-m');
    const sEl = document.getElementById('timer-s');
    if (hEl) hEl.textContent = String(h).padStart(2, '0');
    if (mEl) mEl.textContent = String(m).padStart(2, '0');
    if (sEl) sEl.textContent = String(s).padStart(2, '0');
  }, 1000);
}

// ============ LIVE STATS ============
function startLiveStats() {
  setInterval(() => {
    visitorCount += Math.floor(Math.random() * 5) - 2;
    visitorCount = Math.max(180, Math.min(500, visitorCount));
    const el = document.getElementById('live-visitors');
    const popEl = document.getElementById('popup-visitors-count');
    if (el) el.textContent = visitorCount;
    if (popEl) popEl.textContent = visitorCount;
  }, 4000);

  setInterval(() => {
    if (Math.random() > 0.6) {
      orderCount++;
      const el = document.getElementById('live-orders');
      if (el) el.textContent = orderCount;
    }
  }, 15000);
}

// ============ SCROLL EFFECTS ============
function initScrollEffects() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.fade-in, .collection-card, .product-card').forEach(el => {
    el.classList.add('fade-in');
    observer.observe(el);
  });

  // Offers banner: reveal by sliding in from the left, once, when it enters view
  const offerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        offerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  document.querySelectorAll('.offer-reveal').forEach(el => offerObserver.observe(el));
}

// ============ OFFERS BANNER ============
function goToOffersProducts() {
  const target = document.getElementById('products');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============ HEADER SCROLL ============
function initHeader() {
  window.addEventListener('scroll', () => {
    const header = document.getElementById('header');
    if (header) {
      if (window.scrollY > 50) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    }
  });
}

// ============ SEARCH ============
function toggleSearch() {
  const overlay = document.getElementById('search-overlay');
  if (!overlay) return;
  overlay.classList.toggle('active');
  if (overlay.classList.contains('active')) {
    setTimeout(() => document.getElementById('search-input')?.focus(), 300);
  }
}

function searchProducts(query) {
  const resultsEl = document.getElementById('search-results');
  if (!resultsEl) return;

  if (!query.trim()) {
    resultsEl.innerHTML = '';
    return;
  }

  const q = query.toLowerCase();
  const results = YOURS_PRODUCTS.filter(p =>
    p.nameAr.includes(query) || p.nameEn.toLowerCase().includes(q) ||
    p.descAr.includes(query) || p.descEn.toLowerCase().includes(q) ||
    p.category.includes(q)
  ).slice(0, 5);

  if (results.length === 0) {
    resultsEl.innerHTML = `<p style="color:#888;text-align:center;padding:20px">لا نتائج لـ "${query}"</p>`;
    return;
  }

  resultsEl.innerHTML = results.map(p => `
    <div class="search-result-item" onclick="addToCart('${p.id}','${p.nameAr}',${p.price},'${p.image}');toggleSearch()">
      <img src="${p.image}" alt="${p.nameAr}" />
      <div>
        <h4>${currentLang === 'ar' ? p.nameAr : p.nameEn}</h4>
        <span>${p.price} ج</span>
      </div>
    </div>
  `).join('');
}

// ============ POPUP ============
function showPopup() {
  if (sessionStorage.getItem('popup_shown')) return;
  setTimeout(() => {
    const popup = document.getElementById('popup-overlay');
    if (popup) popup.classList.add('active');
    sessionStorage.setItem('popup_shown', '1');
  }, 3000);
}

function closePopup() {
  const popup = document.getElementById('popup-overlay');
  if (popup) popup.classList.remove('active');
}

// ============ COLLECTION MODAL ============
function openCollectionModal(colId) {
  const col = YOURS_COLLECTIONS[colId];
  if (!col) return;
  const modal = document.getElementById('collection-modal');
  const content = document.getElementById('collection-modal-content');
  if (!modal || !content) return;

  const name = currentLang === 'ar' ? col.nameAr : col.nameEn;
  const desc = currentLang === 'ar' ? col.descAr : '';

  const products = col.products.map(pid => YOURS_PRODUCTS.find(p => p.id === pid)).filter(Boolean);

  content.innerHTML = `
    <div style="text-align:center;margin-bottom:24px">
      <img src="${col.image}" alt="${name}" style="width:200px;height:200px;border-radius:50%;object-fit:cover;border:2px solid #C9A84C;margin:0 auto 20px" />
      <h2 style="font-family:'Playfair Display',serif;font-size:26px;color:#C9A84C;margin-bottom:8px">${name}</h2>
      <p style="color:#888;font-size:14px;margin-bottom:20px">${desc}</p>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:24px">
      ${products.map(p => `
        <div style="display:flex;align-items:center;gap:16px;padding:12px;background:rgba(201,168,76,0.05);border:1px solid rgba(201,168,76,0.15);border-radius:10px">
          <img src="${p.image}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:1px solid rgba(201,168,76,0.3)" alt="${p.nameAr}" />
          <div style="flex:1">
            <h4 style="font-size:14px;font-weight:600">${currentLang === 'ar' ? p.nameAr : p.nameEn}</h4>
            <span style="font-size:12px;color:#888">${p.size}</span>
          </div>
          <span style="color:#C9A84C;font-weight:700">${p.price} ج</span>
        </div>
      `).join('')}
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding:16px;background:rgba(201,168,76,0.08);border:1px solid rgba(201,168,76,0.2);border-radius:10px;margin-bottom:20px">
      <div>
        <span style="color:#888;font-size:13px">السعر الفردي: </span>
        <span style="text-decoration:line-through;color:#666;font-size:14px">${col.oldPrice} ج</span>
      </div>
      <div>
        <span style="color:#888;font-size:13px">سعر المجموعة: </span>
        <span style="color:#C9A84C;font-size:24px;font-weight:700;font-family:'Playfair Display',serif">${col.price} ج</span>
      </div>
    </div>
    ${col.travelOnly ? '<p style="color:#C9A84C;font-size:12px;text-align:center;margin-bottom:16px">⚠ هذا الطقم متاح كمجموعة كاملة فقط</p>' : ''}
    <button class="btn-gold" style="width:100%;font-size:16px;padding:16px" onclick="addCollectionToCart('${colId}');closeCollectionModal()">
      ${currentLang === 'ar' ? 'أضيفي للسلة' : 'Add to Cart'}
    </button>
  `;

  modal.style.display = 'flex';
}

function closeCollectionModal() {
  const modal = document.getElementById('collection-modal');
  if (modal) modal.style.display = 'none';
}

// ============ CHATBOT ============
const chatbotKnowledge = {
  'منتجات': 'عندنا مجموعات شعر فاخرة تشمل: شامبو، بلسم، ماسك، سيروم – بأحجام مختلفة. وكمان إكسسوارات زي بونيه الساتان وفوطة المايكروفايبر والمشط. 💛',
  'سعر': 'أسعارنا تبدأ من 89 جنيه للمشط وتصل لـ 2200 ج للمجموعة الكاملة. اكتشفي كل الأسعار في صفحة المنتجات! 🛍',
  'شحن': 'الشحن مجاني على الطلبات فوق 500 جنيه! وهنتواصل معاكِ في خلال 24 ساعة لتأكيد الطلب. 🚚',
  'توصيل': 'التوصيل بياخد من يوم لـ 3 أيام عمل حسب المحافظة، وبيوصل لباب البيت. 📦',
  'مكونات': 'منتجاتنا بمكونات طبيعية 100% – زيت أرجان، زيتون، وعناصر مغذية للشعر. عضوية ومعتمدة! 🌿',
  'طلب': 'لتسجيل طلبك، اضغطي على "أضيفي للسلة" وأكملي بياناتك. أو تواصلي معنا على واتساب: 01003884148',
  'واتس': 'رقم الواتساب هو: 01003884148 – متاحين من 9 صباحاً حتى 11 مساءً 💬',
  'كود': 'استخدمي كود YOURS15 للحصول على خصم 15% على أول طلب! وكود YOURS3 لخصم 20% عند شراء 3 منتجات أو أكثر.',
  'عرض': 'عندنا عرض حالياً: اشتري أي 3 منتجات واحصلي على خصم 20% بكود YOURS3! شوفي التايمر في قسم العروض ⏰',
  'دفع': 'بندعم الدفع عند الاستلام (كاش)، وهنأكد طلبك تليفونياً أو واتساب قبل الشحن. 💳',
  'استرجاع': 'عندنا سياسة استرجاع خلال 14 يوم لو المنتج لسه مقفول ومش مستخدم. ضمان جودة كامل! 💯',
  'ضمان': 'عندنا ضمان جودة كامل! لو مش راضية عن المنتج، هنرد فلوسك كاملاً. 💯',
  'مدير': 'سأحولك الآن لصفحة التواصل مع المدير... 👋',
  'ادمن': 'redirectAdmin',
  'admin': 'redirectAdmin',
  'مني': 'redirectAdmin',
  'mona': 'redirectAdmin',
  'شامبو': 'شامبو YOURS متاح بأحجام: لتر كامل (550 ج) و500 مل (320 ج) و250 مل ضمن طقم السفر. 🧴',
  'ماسك': 'ماسك الشعر متاح بحجم 500 جرام (380 ج) و200 مل ضمن المجموعات. للتغذية العميقة! 💆‍♀️',
  'سيروم': 'عندنا سيروم بأحجام 75 مل، 100 مل، 120 مل – لشعر ناعم ولامع. ✨',
  'بونيه': 'بونيه الساتان YOURS متاح بألوان: أسود، شامبيني، عاجي – بسعر 149 ج. يحمي شعرك أثناء النوم! 🌙',
  'فوطة': 'فوطة المايكروفايبر YOURS متاحة بلونين: زيتي وأبيض – بسعر 199 ج. سريعة الامتصاص! 💦',
  'مرحبا': 'أهلاً بيكِ في YOURS! 💛 عايزة تعرفي إيه؟ منتجاتنا، الأسعار، الشحن، ولا عندك سؤال تاني؟',
  'هاي': 'هاي! 👋 أنا هنا عشان أساعدك، اسأليني عن أي حاجة في YOURS.',
  'السلام': 'وعليكم السلام ورحمة الله! 💛 اتفضلي، أقدر أساعدك بإيه؟',
  'شكرا': 'العفو يا قمر 💛 لو احتجتي أي حاجة تانية أنا هنا!',
  'شكراً': 'العفو يا قمر 💛 لو احتجتي أي حاجة تانية أنا هنا!',
};

function toggleChatbot() {
  const panel = document.getElementById('chatbot-panel');
  if (panel) panel.classList.toggle('active');
}

function quickReply(text) {
  const input = document.getElementById('chatbot-input');
  if (input) input.value = text;
  sendChatMessage();
}

function chatEnterKey(e) {
  if (e.key === 'Enter') sendChatMessage();
}

function sendChatMessage() {
  const input = document.getElementById('chatbot-input');
  const messages = document.getElementById('chatbot-messages');
  if (!input || !messages) return;

  const text = input.value.trim();
  if (!text) return;

  // Add user message
  const userMsg = document.createElement('div');
  userMsg.className = 'chat-msg user';
  userMsg.innerHTML = `<p>${text}</p>`;
  messages.appendChild(userMsg);
  input.value = '';
  messages.scrollTop = messages.scrollHeight;

  // Check for a matching answer (admin redirect now goes straight through — no dialog)
  const lowerText = text.toLowerCase();
  let reply = null;
  let redirectToAdmin = false;

  for (const [key, val] of Object.entries(chatbotKnowledge)) {
    if (lowerText.includes(key.toLowerCase()) || text.includes(key)) {
      if (val === 'redirectAdmin') {
        redirectToAdmin = true;
        reply = 'تمام، بفتحلك لوحة الإدارة دلوقتي... 👋';
      } else {
        reply = val;
      }
      break;
    }
  }

  if (!reply) {
    reply = 'شكراً على سؤالك! للمساعدة الأسرع، تواصلي معنا على واتساب: 01003884148 أو تصفحي منتجاتنا 💛';
  }

  // Realistic typing indicator before the bot answers
  const typingMsg = document.createElement('div');
  typingMsg.className = 'chat-msg bot typing';
  typingMsg.innerHTML = `<p><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></p>`;
  messages.appendChild(typingMsg);
  messages.scrollTop = messages.scrollHeight;

  setTimeout(() => {
    typingMsg.remove();
    const botMsg = document.createElement('div');
    botMsg.className = 'chat-msg bot';
    botMsg.innerHTML = `<p>${reply}</p>`;
    messages.appendChild(botMsg);
    messages.scrollTop = messages.scrollHeight;

    if (redirectToAdmin) {
      sessionStorage.setItem('yours_admin_direct', '1');
      setTimeout(() => { window.location.href = 'admin.html'; }, 750);
    }
  }, 700 + Math.random() * 400);
}

// ============ WISHLIST (basic toggle) ============
function toggleWishlist() {
  // Simple visual feedback
  const btn = event.currentTarget;
  btn.style.color = btn.style.color === 'rgb(201, 168, 76)' ? '' : '#C9A84C';
}

// ============ KEYBOARD ESC ============
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    toggleSearch();
    closeCheckout();
    closeCollectionModal();
    const panel = document.getElementById('chatbot-panel');
    if (panel?.classList.contains('active')) toggleChatbot();
  }
});
