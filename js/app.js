// app.js — Entry point: orchestrates all modules

import { initMap, toggleCategory, invalidateMapSize } from './map.js';
import { loadServices, renderAllCards } from './services.js';
import { initAlerts } from './alerts.js';
import { initSOS } from './sos.js';
import { startEngine } from './engine.js';
import { save, load } from './storage.js';
import { $, $$, showToast } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Initialize map
  initMap();

  // 2. Load all service data and render
  await loadServices();

  // 3. Initialize alert ticker
  await initAlerts();

  // 4. Initialize SOS system
  initSOS();

  // 5. Start simulation engine
  startEngine();

  // 6. Restore filters from localStorage
  restoreFilters();

  // 7. Bind UI interactions
  bindFilterButtons();
  bindSearch();
  bindMobileMenu();

  // 8. Fix map rendering after layout
  invalidateMapSize();

  showToast('CityScout Dashboard loaded', 'success', 3000);
});

// Filter buttons
function bindFilterButtons() {
  const btns = $$('.filter-btn');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.category;
      const isAll = cat === 'all';

      // Toggle active state
      if (isAll) {
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        // Show all categories on map
        ['hospital', 'police', 'firestation', 'municipality', 'court'].forEach(c => toggleCategory(c, true));
        renderAllCards(null, getSearchQuery());
      } else {
        // Remove 'all' active, toggle this one
        const allBtn = $('.filter-btn[data-category="all"]');
        if (allBtn) allBtn.classList.remove('active');

        btn.classList.toggle('active');

        // Determine which categories are active
        const activeFilters = $$('.filter-btn.active').map(b => b.dataset.category).filter(c => c !== 'all');

        if (activeFilters.length === 0) {
          // None active → show all
          if (allBtn) allBtn.classList.add('active');
          ['hospital', 'police', 'firestation', 'municipality', 'court'].forEach(c => toggleCategory(c, true));
          renderAllCards(null, getSearchQuery());
        } else {
          // Show only active
          ['hospital', 'police', 'firestation', 'municipality', 'court'].forEach(c => {
            toggleCategory(c, activeFilters.includes(c));
          });
          // Render cards for active filters
          const grid = $('#services-grid');
          if (grid) {
            grid.innerHTML = '';
            activeFilters.forEach(f => {
              renderAllCards(f, getSearchQuery());
            });
          }
        }
      }

      // Save filter state
      const activeState = $$('.filter-btn.active').map(b => b.dataset.category);
      save('active_filters', activeState);
    });
  });
}

function restoreFilters() {
  const savedFilters = load('active_filters');
  if (savedFilters && savedFilters.length > 0) {
    const btns = $$('.filter-btn');
    btns.forEach(b => b.classList.remove('active'));
    savedFilters.forEach(cat => {
      const btn = $(`.filter-btn[data-category="${cat}"]`);
      if (btn) btn.classList.add('active');
    });

    // Apply filter visibility
    if (!savedFilters.includes('all')) {
      ['hospital', 'police', 'firestation', 'municipality', 'court'].forEach(c => {
        toggleCategory(c, savedFilters.includes(c));
      });
    }
  }
}

// Search
function bindSearch() {
  const input = $('#dashboard-search');
  if (!input) return;

  let debounce = null;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      const query = input.value.trim();
      const activeFilters = $$('.filter-btn.active').map(b => b.dataset.category).filter(c => c !== 'all');
      const filter = activeFilters.length > 0 && !activeFilters.includes('all') ? activeFilters[0] : null;
      renderAllCards(filter, query);
    }, 300);
  });
}

function getSearchQuery() {
  const input = $('#dashboard-search');
  return input ? input.value.trim() : '';
}

// Mobile hamburger
function bindMobileMenu() {
  const toggle = $('#mobile-menu-toggle');
  const nav = $('#main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      nav.classList.toggle('nav-open');
    });
  }
}
