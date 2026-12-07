// app.js — Entry point: orchestrates all modules

import { initMap, toggleCategory, invalidateMapSize } from './map.js';
import { loadServices, refreshCards } from './services.js';
import { initAlerts } from './alerts.js';
import { initSOS } from './sos.js';
import { startEngine } from './engine.js';
import { save, load } from './storage.js';
import { $, $$, showToast } from './ui.js';

const CATEGORIES = ['hospital', 'police', 'firestation', 'municipality', 'court'];

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Initialize map
  initMap();

  // 2. Load all service data and render
  await loadServices();

  // 3. Initialize alert ticker
  await initAlerts();

  // 4. Initialize SOS system (demo simulation)
  initSOS();

  // 5. Restore saved filters, then sync map markers + cards with them
  restoreFilters();
  applyFilters();

  // 6. Bind UI interactions
  bindFilterButtons();
  bindSearch();

  // 7. Start simulation engine
  startEngine();

  // 8. Fix map rendering after layout
  invalidateMapSize();

  showToast('CityScout Dashboard loaded', 'success', 3000);
});

// Categories currently selected in the filter bar ('all' is not a category)
function getActiveCategories() {
  return $$('.filter-btn.active').map(b => b.dataset.category).filter(c => c !== 'all');
}

// Show/hide map layers and re-render the cards for the current selection
function applyFilters() {
  const active = getActiveCategories();
  CATEGORIES.forEach(c => toggleCategory(c, active.length === 0 || active.includes(c)));
  refreshCards();
}

function bindFilterButtons() {
  const btns = $$('.filter-btn');
  const allBtn = $('.filter-btn[data-category="all"]');

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.category === 'all') {
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      } else {
        if (allBtn) allBtn.classList.remove('active');
        btn.classList.toggle('active');
        // Nothing selected -> fall back to "All Services"
        if (getActiveCategories().length === 0 && allBtn) allBtn.classList.add('active');
      }

      applyFilters();
      save('active_filters', $$('.filter-btn.active').map(b => b.dataset.category));
    });
  });
}

function restoreFilters() {
  const saved = load('active_filters');
  if (!Array.isArray(saved) || saved.length === 0) return;

  const valid = saved.filter(c => CATEGORIES.includes(c));
  $$('.filter-btn').forEach(b => b.classList.remove('active'));

  const toActivate = valid.length > 0 ? valid : ['all'];
  toActivate.forEach(cat => {
    const btn = $(`.filter-btn[data-category="${cat}"]`);
    if (btn) btn.classList.add('active');
  });
}

// Search (debounced)
function bindSearch() {
  const input = $('#dashboard-search');
  if (!input) return;

  let debounce = null;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(refreshCards, 300);
  });
}