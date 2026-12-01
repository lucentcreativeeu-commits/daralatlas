// js/ui.js — Shared UI helpers, image fallbacks & EN/AR rendering

export const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1600585154340-be6191da110e?auto=format&fit=crop&q=80&w=1200',
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=1200',
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&q=80&w=1200',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=1200',
  'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&q=80&w=1200',
];

export const ON_IMG_ERROR = `this.onerror=null;this.src='${FALLBACK_IMAGES[0]}';`;

export function getLang() {
  return localStorage.getItem('atlas_lang') === 'ar' ? 'ar' : 'en';
}

export function applyDocumentLang(lang = getLang()) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export const fmt = {
  price: (n) => '$' + Number(n || 0).toLocaleString(),
  area: (n) => `${Number(n || 0).toLocaleString()} m²`,
  date: (s) =>
    new Date(s).toLocaleDateString(getLang() === 'ar' ? 'ar-DZ' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
};

export function propertyCard(p, opts = {}) {
  const isAr = getLang() === 'ar';
  const imgs = Array.isArray(p.images) && p.images.length ? p.images : FALLBACK_IMAGES;
  const img = imgs[0];
  const slug = encodeURIComponent(p.slug || p.id || '');

  const intentLabel = isAr
    ? (p.intent === 'Rent' ? 'كراء' : 'بيع')
    : (p.intent || 'Buy');

  const statusMapAr = {
    active: 'متوفر',
    pending: 'تحت الاتفاق',
    sold: 'مباع',
  };
  const statusClass = {
    active: 'status-active',
    pending: 'status-pending',
    sold: 'status-sold',
  }[p.status] || '';

  const bedsTxt = isAr ? 'غرف' : 'bds';
  const bathsTxt = isAr ? 'حمامات' : 'ba';
  const agencyTxt = p.agency || (isAr ? 'دار الأطلس العقارية' : 'Dar El Atlas');
  const viewsTxt = isAr ? 'زيارة' : 'views';

  return `
    <article class="prop-card ${opts.featured ? 'featured' : ''}" data-slug="${p.slug || ''}">
      <a href="/properties/${slug}" class="card-link">
        <div class="card-img">
          <img src="${img}" alt="${(p.title || p.address || 'Property').replace(/"/g, '&quot;')}" loading="lazy" onerror="${ON_IMG_ERROR}">
          <span class="badge intent-${(p.intent || 'Buy').toLowerCase()}">${intentLabel}</span>
          ${p.status && p.status !== 'active' ? `<span class="badge status-badge ${statusClass}">${isAr ? (statusMapAr[p.status] || p.status) : p.status}</span>` : ''}
          <button type="button" class="fav-btn" data-id="${p.id}" onclick="toggleFav(event,'${p.id}')" aria-label="Save property">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
          </button>
        </div>
        <div class="card-body">
          <div class="card-price">${fmt.price(p.price)}</div>
          <div class="card-address">
            <svg viewBox="0 0 24 24" fill="currentColor" width="11" height="11"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
            ${p.address || ''}
          </div>
          <div class="card-specs">
            ${p.beds ? `<span>${p.beds} ${bedsTxt}</span>` : ''}
            ${p.baths ? `<span>${p.baths} ${bathsTxt}</span>` : ''}
            ${p.area ? `<span>${fmt.area(p.area)}</span>` : ''}
          </div>
        </div>
        <div class="card-footer">
          <span class="card-agency">${agencyTxt}</span>
          <span class="card-views">${p.views || 0} ${viewsTxt}</span>
        </div>
      </a>
    </article>
  `;
}

export function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${type === 'success' ? '✓' : '!' }</span> <span>${msg}</span>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 280);
  }, 3400);
}

export function calcMortgage({ price, downPct = 20, rate = 4.37, years = 30 }) {
  const principal = price * (1 - downPct / 100);
  const r = rate / 100 / 12;
  const n = years * 12;
  if (!n || principal <= 0) return 0;
  if (r === 0) return principal / n;
  return (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
}

export function inquiryFormHTML(propertySlug = '', propertyTitle = '') {
  const isAr = getLang() === 'ar';
  return `
    <div class="modal-header">
      <h3>${isAr ? 'احكي مع الوكالة' : 'Talk to Our Desk'}</h3>
      <p>${
        propertyTitle
          ? `${isAr ? 'بخصوص العقار:' : 'Property:'} <strong>${propertyTitle}</strong>`
          : (isAr ? 'خلّي معلوماتك ونتصلو بيك باش نرتبو زيارة' : 'Leave your details and we will arrange a viewing.')
      }</p>
    </div>
    <form id="inquiry-form" onsubmit="handleInquirySubmit(event)">
      <input type="hidden" name="property_slug" value="${propertySlug}">
      <div class="form-row">
        <div class="form-field">
          <label>${isAr ? 'الاسم' : 'First name'} <span class="req">*</span></label>
          <input type="text" name="first_name" required placeholder="${isAr ? 'أنيس' : 'Karim'}">
        </div>
        <div class="form-field">
          <label>${isAr ? 'اللقب' : 'Last name'}</label>
          <input type="text" name="last_name" placeholder="${isAr ? 'بن علي' : 'Mansouri'}">
        </div>
      </div>
      <div class="form-field">
        <label>${isAr ? 'البريد الإلكتروني' : 'Email'} <span class="req">*</span></label>
        <input type="email" name="email" required placeholder="name@example.dz">
      </div>
      <div class="form-field">
        <label>${isAr ? 'رقم الهاتف' : 'Phone'}</label>
        <input type="tel" name="phone" placeholder="+213 550 00 00 00">
      </div>
      <div class="form-field">
        <label>${isAr ? 'وش راك تحوس؟' : 'Looking for'}</label>
        <select name="interest">
          <option value="Buying">${isAr ? 'شراء عقار' : 'Buying'}</option>
          <option value="Renting">${isAr ? 'كراء (إيجار)' : 'Renting'}</option>
          <option value="Schedule a tour">${isAr ? 'زيارة في عين المكان' : 'Schedule a visit'}</option>
          <option value="Mortgage inquiry">${isAr ? 'استفسار على التمويل' : 'Financing inquiry'}</option>
        </select>
      </div>
      <div class="form-field">
        <label>${isAr ? 'رسالتك' : 'Message'}</label>
        <textarea name="message" rows="3" placeholder="${isAr ? 'حبيت نعرف أكثر تفاصيل على السعر والموقع...' : 'Share your budget, preferred district, or visit timing…'}"></textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-full">
        <span class="btn-text">${isAr ? 'أرسل الطلب' : 'Send Request'}</span>
        <span class="btn-loading hidden">${isAr ? 'راه يبعث...' : 'Sending…'}</span>
      </button>
    </form>
  `;
}

export function skeleton(count = 6) {
  return Array.from({ length: count }, () => `
    <div class="prop-card skeleton">
      <div class="card-img skel-box"></div>
      <div class="card-body">
        <div class="skel-line skel-w60"></div>
        <div class="skel-line skel-w40 mt-1"></div>
        <div class="skel-line skel-w80 mt-1"></div>
      </div>
    </div>
  `).join('');
}

export const favs = {
  get: () => {
    try { return JSON.parse(localStorage.getItem('atlas_favs') || '[]'); }
    catch { return []; }
  },
  toggle: (id) => {
    let f = favs.get();
    f = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
    localStorage.setItem('atlas_favs', JSON.stringify(f));
    return f.includes(id);
  },
  has: (id) => favs.get().includes(id),
};

export function syncFavButtons() {
  document.querySelectorAll('.fav-btn').forEach((btn) => {
    btn.classList.toggle('active', favs.has(btn.dataset.id));
  });
}

export function buildHistogram(containerId, prices) {
  const el = document.getElementById(containerId);
  if (!el || !prices.length) return;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const buckets = 12;
  const counts = new Array(buckets).fill(0);
  prices.forEach((p) => {
    const i = Math.min(buckets - 1, Math.floor(((p - min) / (max - min || 1)) * buckets));
    counts[i]++;
  });
  const peak = Math.max(...counts);
  el.innerHTML = counts
    .map((c, i) => {
      const h = peak ? Math.max(10, (c / peak) * 100) : 10;
      const active = i >= Math.floor(buckets * 0.2) && i <= Math.floor(buckets * 0.75);
      return `<div class="histo-bar ${active ? 'active' : ''}" style="height:${h}%"></div>`;
    })
    .join('');
}
