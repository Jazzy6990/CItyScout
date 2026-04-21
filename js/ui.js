// ui.js — Reusable UI rendering utilities

export function $(sel, ctx = document) {
  return ctx.querySelector(sel);
}

export function $$(sel, ctx = document) {
  return [...ctx.querySelectorAll(sel)];
}

export function createElement(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'className') el.className = v;
    else if (k === 'textContent') el.textContent = v;
    else if (k === 'innerHTML') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => el.dataset[dk] = dv);
    else el.setAttribute(k, v);
  });
  children.forEach(c => {
    if (typeof c === 'string') el.appendChild(document.createTextNode(c));
    else if (c) el.appendChild(c);
  });
  return el;
}

// Detail panel (slides in from right on desktop, bottom-sheet on mobile)
export function showDetailPanel(content) {
  let panel = $('#detail-panel');
  if (!panel) return;
  panel.innerHTML = '';
  if (typeof content === 'string') {
    panel.innerHTML = content;
  } else {
    panel.appendChild(content);
  }
  panel.classList.add('open');
  document.body.classList.add('panel-open');
}

export function hideDetailPanel() {
  const panel = $('#detail-panel');
  if (panel) {
    panel.classList.remove('open');
    document.body.classList.remove('panel-open');
  }
}

// Toast notification
export function showToast(message, type = 'info', duration = 4000) {
  const container = $('#toast-container') || createToastContainer();
  const toast = createElement('div', {
    className: `toast toast-${type}`,
    innerHTML: `
      <span class="toast-icon">${getToastIcon(type)}</span>
      <span class="toast-msg">${message}</span>
    `
  });
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

function createToastContainer() {
  const c = createElement('div', { id: 'toast-container' });
  document.body.appendChild(c);
  return c;
}

function getToastIcon(type) {
  const icons = {
    info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
  };
  return icons[type] || icons.info;
}

// Loading skeleton
export function createLoadingSkeleton(count = 4) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    frag.appendChild(createElement('div', { className: 'skeleton-card' }, [
      createElement('div', { className: 'skeleton-img shimmer' }),
      createElement('div', { className: 'skeleton-line shimmer' }),
      createElement('div', { className: 'skeleton-line short shimmer' })
    ]));
  }
  return frag;
}

// Status badge
export function statusBadge(status) {
  const map = {
    open: { label: 'Open', cls: 'status-open' },
    available: { label: 'Available', cls: 'status-open' },
    active: { label: 'Active', cls: 'status-open' },
    'in-session': { label: 'In Session', cls: 'status-busy' },
    busy: { label: 'Busy', cls: 'status-busy' },
    reduced: { label: 'Reduced', cls: 'status-busy' },
    full: { label: 'Full', cls: 'status-full' },
    closed: { label: 'Closed', cls: 'status-full' },
    recess: { label: 'Recess', cls: 'status-busy' }
  };
  const s = map[status] || { label: status, cls: '' };
  return `<span class="status-badge ${s.cls}">${s.label}</span>`;
}

// Distance formatting
export function formatDistance(km) {
  if (km < 1) return Math.round(km * 1000) + ' m';
  return km.toFixed(1) + ' km';
}

// Haversine distance calculation
export function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
