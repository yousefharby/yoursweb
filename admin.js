// ============================================
// YOURS – Admin Panel Logic
// ============================================

const ADMIN_PASSWORDS = ['admin', 'ادمن', 'Admin'];
let allOrders = [];
let editingProductId = null;

// ============ QUICK ACCESS AUTO-LOGIN ============
// If the visitor arrived here via the secret code typed on the main site
// (or through the chatbot), skip the login screen entirely.
document.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('yours_admin_direct') === '1') {
    const loginWrap = document.getElementById('login-wrap');
    const adminWrap = document.getElementById('admin-wrap');
    if (loginWrap) loginWrap.style.display = 'none';
    if (adminWrap) adminWrap.style.display = 'grid';
    document.body.classList.remove('login-page');
    initAdmin();
  }
});

// ============ LOGIN ============
function doLogin() {
  const pass = document.getElementById('admin-pass')?.value.trim();
  const err = document.getElementById('login-err');
  if (ADMIN_PASSWORDS.includes(pass)) {
    document.getElementById('login-wrap').style.display = 'none';
    document.getElementById('admin-wrap').style.display = 'grid';
    document.body.classList.remove('login-page');
    initAdmin();
  } else {
    if (err) { err.textContent = 'كلمة المرور غير صحيحة'; setTimeout(() => err.textContent = '', 2500); }
    document.getElementById('admin-pass').value = '';
  }
}

function doLogout() {
  location.reload();
}

// ============ INIT ============
function initAdmin() {
  setAdminDate();
  loadOrders();
  renderProductsAdmin();
  renderCollectionsAdmin();
  renderStats();
}

function setAdminDate() {
  const el = document.getElementById('admin-date');
  if (el) el.textContent = new Date().toLocaleDateString('ar-EG', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

// ============ TABS ============
function showTab(name, linkEl) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const tab = document.getElementById('tab-' + name);
  if (tab) tab.classList.add('active');
  if (linkEl) linkEl.classList.add('active');

  const titles = {
    orders: ['الطلبات', 'إدارة ومتابعة الطلبات الواردة'],
    products: ['المنتجات', 'إدارة وتعديل المنتجات'],
    'add-product': ['إضافة منتج', 'أضيفي منتجاً جديداً أو عدلي منتجاً موجوداً'],
    collections: ['المجموعات', 'إدارة أسعار المجموعات'],
    stats: ['الإحصائيات', 'تقارير وأداء المبيعات']
  };
  const t = titles[name];
  if (t) {
    document.getElementById('tab-title').textContent = t[0];
    document.getElementById('tab-sub').textContent = t[1];
  }

  if (name === 'orders') loadOrders();
  if (name === 'stats') renderStats();
}

// ============ ORDERS ============
function loadOrders() {
  allOrders = JSON.parse(localStorage.getItem('yours_orders') || '[]');
  renderOrders(allOrders);
  updateDashboardStats();
}

function renderOrders(orders) {
  const tbody = document.getElementById('orders-tbody');
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:#555">لا توجد طلبات بعد</td></tr>';
    return;
  }

  tbody.innerHTML = orders.map(o => {
    const statusClass = { 'جديد':'new','قيد التجهيز':'processing','تم الشحن':'shipped','مكتمل':'done','ملغي':'cancelled' }[o.status] || 'new';
    const itemsSummary = (o.items||[]).map(i => `${i.name} ×${i.qty}`).join('، ').substring(0, 50) + (o.items?.length > 1 ? '...' : '');
    return `
      <tr>
        <td><span style="color:var(--gold);font-weight:700;font-size:11px">${o.id}</span></td>
        <td>${o.name}</td>
        <td><a href="tel:${o.phone}" style="color:var(--gold)">${o.phone}</a></td>
        <td style="font-size:12px;color:#888;max-width:160px">${itemsSummary}</td>
        <td><strong style="color:var(--gold)">${o.total} ج</strong></td>
        <td style="font-size:11px;color:#888">${o.date}</td>
        <td>
          <select class="admin-select" style="font-size:11px;padding:4px 8px;border-radius:20px" onchange="updateOrderStatus('${o.id}', this.value)">
            ${['جديد','قيد التجهيز','تم الشحن','مكتمل','ملغي'].map(s =>
              `<option value="${s}" ${s===o.status?'selected':''}>${s}</option>`
            ).join('')}
          </select>
        </td>
        <td>
          <button class="action-btn" onclick="openOrderModal('${o.id}')">تفاصيل</button>
          <button class="action-btn danger" onclick="deleteOrder('${o.id}')">حذف</button>
        </td>
      </tr>
    `;
  }).join('');
}

function updateDashboardStats() {
  const totalEl = document.getElementById('stat-total-orders');
  const newEl = document.getElementById('stat-new-orders');
  const revEl = document.getElementById('stat-revenue');
  const doneEl = document.getElementById('stat-completed');

  if (totalEl) totalEl.textContent = allOrders.length;
  if (newEl) newEl.textContent = allOrders.filter(o => o.status === 'جديد').length;
  if (revEl) revEl.textContent = allOrders.reduce((s,o) => s + (o.total||0), 0).toLocaleString() + ' ج';
  if (doneEl) doneEl.textContent = allOrders.filter(o => o.status === 'مكتمل').length;
}

function updateOrderStatus(id, status) {
  const orders = JSON.parse(localStorage.getItem('yours_orders') || '[]');
  const order = orders.find(o => o.id === id);
  if (order) {
    order.status = status;
    localStorage.setItem('yours_orders', JSON.stringify(orders));
    allOrders = orders;
    updateDashboardStats();
  }
}

function deleteOrder(id) {
  if (!confirm('هل تريدين حذف هذا الطلب؟')) return;
  let orders = JSON.parse(localStorage.getItem('yours_orders') || '[]');
  orders = orders.filter(o => o.id !== id);
  localStorage.setItem('yours_orders', JSON.stringify(orders));
  allOrders = orders;
  renderOrders(allOrders);
  updateDashboardStats();
}

function filterOrders(query) {
  const q = query.toLowerCase();
  const filtered = allOrders.filter(o =>
    o.name?.toLowerCase().includes(q) ||
    o.id?.toLowerCase().includes(q) ||
    o.phone?.includes(q)
  );
  renderOrders(filtered);
}

function filterByStatus(status) {
  if (!status) { renderOrders(allOrders); return; }
  renderOrders(allOrders.filter(o => o.status === status));
}

function openOrderModal(id) {
  const order = allOrders.find(o => o.id === id);
  if (!order) return;
  const content = document.getElementById('order-modal-content');
  if (!content) return;

  content.innerHTML = `
    <h2 style="color:var(--gold);font-size:22px;margin-bottom:20px">تفاصيل الطلب</h2>
    <div class="order-detail-row"><span>رقم الطلب</span><span>${order.id}</span></div>
    <div class="order-detail-row"><span>الاسم</span><span>${order.name}</span></div>
    <div class="order-detail-row"><span>الموبايل</span><span><a href="tel:${order.phone}" style="color:var(--gold)">${order.phone}</a></span></div>
    <div class="order-detail-row"><span>العنوان</span><span>${order.address}</span></div>
    ${order.notes ? `<div class="order-detail-row"><span>ملاحظات</span><span>${order.notes}</span></div>` : ''}
    <div class="order-detail-row"><span>التاريخ</span><span>${order.date}</span></div>
    <div class="order-detail-row"><span>الحالة</span><span>${order.status}</span></div>
    <hr style="border:1px solid rgba(201,168,76,0.1);margin:16px 0" />
    <h4 style="margin-bottom:12px;color:#888;font-size:13px">المنتجات:</h4>
    ${(order.items||[]).map(item => `
      <div class="order-detail-row">
        <span>${item.name} × ${item.qty}</span>
        <span style="color:var(--gold)">${item.price * item.qty} ج</span>
      </div>
    `).join('')}
    <hr style="border:1px solid rgba(201,168,76,0.1);margin:16px 0" />
    ${order.discount > 0 ? `<div class="order-detail-row"><span>خصم الباقة</span><span style="color:#4CAF50">- ${order.discount} ج</span></div>` : ''}
    <div class="order-detail-row" style="font-size:16px;font-weight:700"><span>الإجمالي</span><span style="color:var(--gold);font-size:22px">${order.total} ج</span></div>
    <div style="display:flex;gap:10px;margin-top:20px">
      <a href="https://wa.me/2${order.phone}" target="_blank" style="flex:1;text-align:center;background:#25D366;color:#fff;border:none;padding:12px;border-radius:50px;font-family:var(--font);font-weight:700;font-size:14px;cursor:pointer;text-decoration:none">واتساب</a>
      <a href="tel:${order.phone}" style="flex:1;text-align:center;background:var(--gold);color:#000;border:none;padding:12px;border-radius:50px;font-family:var(--font);font-weight:700;font-size:14px;cursor:pointer;text-decoration:none">اتصال</a>
    </div>
  `;

  document.getElementById('order-modal').style.display = 'flex';
}

function closeOrderModal() {
  document.getElementById('order-modal').style.display = 'none';
}

function exportOrders() {
  if (allOrders.length === 0) { alert('لا توجد طلبات للتصدير'); return; }
  const header = ['رقم الطلب','الاسم','الموبايل','العنوان','المنتجات','الإجمالي','التاريخ','الحالة'];
  const rows = allOrders.map(o => [
    o.id, o.name, o.phone, o.address,
    (o.items||[]).map(i => `${i.name} x${i.qty}`).join(' | '),
    o.total, o.date, o.status
  ]);
  const csv = [header, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `yours_orders_${Date.now()}.csv`;
  a.click();
}

// ============ PRODUCTS ADMIN ============
function renderProductsAdmin() {
  const grid = document.getElementById('products-admin-grid');
  if (!grid) return;

  const products = JSON.parse(localStorage.getItem('yours_products_override') || 'null') || YOURS_PRODUCTS;

  grid.innerHTML = products.map(p => `
    <div class="product-admin-card">
      <img src="${p.image}" alt="${p.nameAr}" class="product-admin-img" onerror="this.style.display='none'" />
      <div class="product-admin-body">
        <h4>${p.nameAr}</h4>
        <p style="font-size:12px;color:#888;margin-bottom:8px">${p.size} · ${p.category}</p>
        <div class="price-row">
          <span class="new">${p.price} ج</span>
          ${p.oldPrice ? `<span class="old">${p.oldPrice} ج</span>` : ''}
        </div>
        <div class="product-admin-actions">
          <button class="edit-btn" onclick="editProduct('${p.id}')">✏ تعديل</button>
          <button class="del-btn" onclick="deleteProduct('${p.id}')">✕</button>
        </div>
      </div>
    </div>
  `).join('');
}

function editProduct(id) {
  const products = JSON.parse(localStorage.getItem('yours_products_override') || 'null') || YOURS_PRODUCTS;
  const p = products.find(x => x.id === id);
  if (!p) return;

  editingProductId = id;
  document.getElementById('p-name-ar').value = p.nameAr;
  document.getElementById('p-name-en').value = p.nameEn;
  document.getElementById('p-desc-ar').value = p.descAr;
  document.getElementById('p-desc-en').value = p.descEn;
  document.getElementById('p-size').value = p.size;
  document.getElementById('p-category').value = p.category;
  document.getElementById('p-price').value = p.price;
  document.getElementById('p-old-price').value = p.oldPrice || '';
  document.getElementById('p-image').value = p.image;
  document.getElementById('p-tag').value = p.tag || '';
  document.getElementById('p-sold-alone').value = p.soldAlone ? 'true' : 'false';

  showTab('add-product', null);
  document.querySelector('[onclick*="add-product"]')?.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => { if (n.getAttribute('onclick')?.includes('add-product')) n.classList.add('active'); else n.classList.remove('active'); });
  document.getElementById('tab-title').textContent = 'تعديل منتج';

  setTimeout(() => document.getElementById('p-name-ar').scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
}

function saveProduct() {
  const nameAr = document.getElementById('p-name-ar').value.trim();
  const nameEn = document.getElementById('p-name-en').value.trim();
  const price = parseInt(document.getElementById('p-price').value);

  if (!nameAr || !nameEn || !price) { alert('من فضلك اكملي البيانات الأساسية (الاسم والسعر)'); return; }

  const products = JSON.parse(localStorage.getItem('yours_products_override') || JSON.stringify(YOURS_PRODUCTS));

  const newProduct = {
    id: editingProductId || 'prod_' + Date.now(),
    category: document.getElementById('p-category').value,
    nameAr, nameEn,
    descAr: document.getElementById('p-desc-ar').value.trim(),
    descEn: document.getElementById('p-desc-en').value.trim(),
    size: document.getElementById('p-size').value.trim(),
    price,
    oldPrice: parseInt(document.getElementById('p-old-price').value) || null,
    image: document.getElementById('p-image').value.trim() || 'logo.jpg',
    tag: document.getElementById('p-tag').value.trim() || null,
    soldAlone: document.getElementById('p-sold-alone').value === 'true',
    inCollection: []
  };

  if (editingProductId) {
    const idx = products.findIndex(p => p.id === editingProductId);
    if (idx !== -1) products[idx] = { ...products[idx], ...newProduct };
  } else {
    products.unshift(newProduct);
  }

  localStorage.setItem('yours_products_override', JSON.stringify(products));
  window.YOURS_PRODUCTS = products;

  const msg = document.getElementById('product-save-msg');
  if (msg) { msg.textContent = '✓ تم الحفظ بنجاح!'; setTimeout(() => msg.textContent = '', 3000); }
  editingProductId = null;

  // Reset form
  ['p-name-ar','p-name-en','p-desc-ar','p-desc-en','p-size','p-price','p-old-price','p-image','p-tag'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  renderProductsAdmin();
}

function deleteProduct(id) {
  if (!confirm('هل تريدين حذف هذا المنتج؟')) return;
  let products = JSON.parse(localStorage.getItem('yours_products_override') || JSON.stringify(YOURS_PRODUCTS));
  products = products.filter(p => p.id !== id);
  localStorage.setItem('yours_products_override', JSON.stringify(products));
  window.YOURS_PRODUCTS = products;
  renderProductsAdmin();
}

// ============ COLLECTIONS ADMIN ============
function renderCollectionsAdmin() {
  const grid = document.getElementById('collections-admin-grid');
  if (!grid) return;

  const cols = YOURS_COLLECTIONS;

  grid.innerHTML = Object.entries(cols).map(([id, col]) => `
    <div class="col-admin-card">
      <img src="${col.image}" alt="${col.nameAr}" style="width:100%;height:160px;object-fit:cover;border-radius:10px;margin-bottom:16px" />
      <h3>${col.nameAr}</h3>
      <p>${col.descAr || ''}</p>
      <div class="price-edit-row">
        <label>السعر:</label>
        <input type="number" class="price-edit-input" id="col-price-${id}" value="${col.price}" />
        <span style="color:#888;font-size:12px">ج</span>
      </div>
      <div class="price-edit-row">
        <label>السعر القديم:</label>
        <input type="number" class="price-edit-input" id="col-old-${id}" value="${col.oldPrice}" />
        <span style="color:#888;font-size:12px">ج</span>
      </div>
      <button class="btn-gold-admin sm" onclick="saveCollectionPrice('${id}')" style="margin-top:8px">💾 حفظ السعر</button>
      <p id="col-msg-${id}" style="color:#4CAF50;font-size:12px;margin-top:8px;min-height:16px"></p>
    </div>
  `).join('');
}

function saveCollectionPrice(id) {
  const price = parseInt(document.getElementById(`col-price-${id}`)?.value);
  const oldPrice = parseInt(document.getElementById(`col-old-${id}`)?.value);
  if (!price) return;

  YOURS_COLLECTIONS[id].price = price;
  YOURS_COLLECTIONS[id].oldPrice = oldPrice || YOURS_COLLECTIONS[id].oldPrice;

  const overrides = JSON.parse(localStorage.getItem('yours_col_overrides') || '{}');
  overrides[id] = { price, oldPrice };
  localStorage.setItem('yours_col_overrides', JSON.stringify(overrides));

  const msg = document.getElementById(`col-msg-${id}`);
  if (msg) { msg.textContent = '✓ تم الحفظ'; setTimeout(() => msg.textContent = '', 2500); }
}

// ============ STATS ============
function renderStats() {
  const topEl = document.getElementById('top-products-list');
  if (!topEl) return;

  // Calculate top products from orders
  const productCounts = {};
  allOrders.forEach(o => {
    (o.items||[]).forEach(item => {
      productCounts[item.id] = (productCounts[item.id] || 0) + item.qty;
    });
  });

  const sorted = Object.entries(productCounts)
    .sort(([,a],[,b]) => b - a)
    .slice(0, 5);

  const products = window.YOURS_PRODUCTS || YOURS_PRODUCTS;

  if (sorted.length === 0) {
    topEl.innerHTML = '<p style="color:#555;text-align:center;padding:20px">لا توجد بيانات بعد</p>';
    return;
  }

  topEl.innerHTML = sorted.map(([id, count]) => {
    const p = products.find(x => x.id === id) || { nameAr: id, image: 'logo.jpg' };
    return `
      <div class="top-product-item">
        <img src="${p.image}" alt="${p.nameAr}" onerror="this.src='logo.jpg'" />
        <h4>${p.nameAr}</h4>
        <span>${count} مبيعة</span>
      </div>
    `;
  }).join('');

  drawSimpleChart();
}

function drawSimpleChart() {
  const canvas = document.getElementById('chart-daily');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Group orders by day
  const dayMap = {};
  allOrders.forEach(o => {
    const day = o.date?.split(' ')[0] || 'اليوم';
    dayMap[day] = (dayMap[day] || 0) + (o.total || 0);
  });

  const labels = Object.keys(dayMap).slice(-7);
  const values = labels.map(l => dayMap[l]);

  const max = Math.max(...values, 1);
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const barW = (W - 60) / (labels.length || 1);
  const barGap = barW * 0.2;

  values.forEach((v, i) => {
    const barH = ((v / max) * (H - 40));
    const x = 30 + i * barW + barGap / 2;
    const y = H - 20 - barH;

    const grad = ctx.createLinearGradient(0, y, 0, H - 20);
    grad.addColorStop(0, '#C9A84C');
    grad.addColorStop(1, 'rgba(201,168,76,0.2)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, barW - barGap, barH);

    ctx.fillStyle = '#888';
    ctx.font = '10px Cairo';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i].slice(-5), x + (barW - barGap) / 2, H - 4);

    if (v > 0) {
      ctx.fillStyle = '#C9A84C';
      ctx.font = 'bold 10px Cairo';
      ctx.fillText(v, x + (barW - barGap) / 2, y - 4);
    }
  });

  if (values.length === 0) {
    ctx.fillStyle = '#555';
    ctx.font = '14px Cairo';
    ctx.textAlign = 'center';
    ctx.fillText('لا توجد بيانات', W / 2, H / 2);
  }
}

// Apply collection price overrides on load
(function applyOverrides() {
  const overrides = JSON.parse(localStorage.getItem('yours_col_overrides') || '{}');
  Object.entries(overrides).forEach(([id, data]) => {
    if (YOURS_COLLECTIONS[id]) {
      YOURS_COLLECTIONS[id].price = data.price;
      YOURS_COLLECTIONS[id].oldPrice = data.oldPrice;
    }
  });

  const prodOverride = localStorage.getItem('yours_products_override');
  if (prodOverride) {
    try { window.YOURS_PRODUCTS = JSON.parse(prodOverride); } catch(e) {}
  }
})();

// Enter key on login
document.addEventListener('keypress', e => {
  if (e.key === 'Enter' && document.getElementById('admin-pass') === document.activeElement) doLogin();
});
