// services.js — Service data loading, distance calc, and card rendering

import { fetchHospitals, fetchPolice, fetchFirestations, fetchMunicipality, fetchCourts } from './api.js';
import { $, $$, createElement, statusBadge, formatDistance, haversine, createLoadingSkeleton } from './ui.js';
import { flyToMarker, plotServices, getUserLocation } from './map.js';
import { save, load } from './storage.js';

let serviceData = {};
const CATEGORY_MAP = {
  hospital:     { fetcher: fetchHospitals,    label: 'Hospitals',       color: '#DC2626' },
  police:       { fetcher: fetchPolice,       label: 'Police Stations', color: '#2563EB' },
  firestation:  { fetcher: fetchFirestations, label: 'Fire Stations',   color: '#EA580C' },
  municipality: { fetcher: fetchMunicipality, label: 'Municipality',    color: '#16A34A' },
  court:        { fetcher: fetchCourts,       label: 'Courts',          color: '#7C3AED' }
};

export async function loadServices() {
  const grid = $('#services-grid');
  if (grid) {
    grid.innerHTML = '';
    grid.appendChild(createLoadingSkeleton(6));
  }

  const userLoc = getUserLocation();
  const results = await Promise.allSettled(
    Object.entries(CATEGORY_MAP).map(async ([cat, cfg]) => {
      const data = await cfg.fetcher();
      // Enrich with distance
      data.forEach(item => {
        item._distance = haversine(userLoc.lat, userLoc.lng, item.lat, item.lng);
        item._category = cat;
      });
      data.sort((a, b) => a._distance - b._distance);
      serviceData[cat] = data;
      plotServices(data, cat);
    })
  );

  // Render all cards
  renderAllCards();

  // Log any failures
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      console.error(`Failed to load ${Object.keys(CATEGORY_MAP)[i]}:`, r.reason);
    }
  });
}

export function renderAllCards(filter = null, searchQuery = '') {
  const grid = $('#services-grid');
  if (!grid) return;
  grid.innerHTML = '';

  // filter can be null (everything), one category, or an array of categories
  const categories = Array.isArray(filter) ? filter : filter ? [filter] : Object.keys(serviceData);
  let hasCards = false;

  categories.forEach(cat => {
    const items = serviceData[cat] || [];
    items.forEach(item => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const searchable = `${item.name} ${item.address} ${item.phone} ${(item.specialties || []).join(' ')} ${item.jurisdiction || ''} ${item.coverageZone || ''} ${(item.services || []).join(' ')} ${item.courtType || ''}`.toLowerCase();
        if (!searchable.includes(q)) return;
      }
      grid.appendChild(createServiceCard(item, cat));
      hasCards = true;
    });
  });

  if (!hasCards) {
    grid.innerHTML = '<div class="no-results">No services found matching your search.</div>';
  }
}

function createServiceCard(item, category) {
  const cfg = CATEGORY_MAP[category];
  const card = createElement('div', {
    className: 'service-card',
    dataset: { id: item.id, category },
    onClick: () => {
      flyToMarker(item.id);
      saveRecentlyViewed(item);
    }
  });

  let metaHTML = '';
  if (category === 'hospital') {
    const pct = Math.round((item.availableBeds / item.totalBeds) * 100);
    metaHTML = `
      <div class="card-meta">
        <span class="meta-item">Beds: ${item.availableBeds}/${item.totalBeds}</span>
        <div class="bed-bar"><div class="bed-fill" style="width:${pct}%;background:${pct > 30 ? '#16A34A' : pct > 10 ? '#EA580C' : '#DC2626'}"></div></div>
      </div>
      <div class="card-tags">${item.specialties.slice(0, 3).map(s => `<span class="card-tag">${s}</span>`).join('')}</div>`;
  } else if (category === 'police') {
    metaHTML = `<div class="card-meta"><span class="meta-item">Patrols Active: ${item.activePatrols}</span><span class="meta-item">Officers: ${item.officerCount}</span></div>`;
  } else if (category === 'firestation') {
    metaHTML = `<div class="card-meta"><span class="meta-item">Trucks: ${item.trucks}</span><span class="meta-item">Active Calls: ${item.activeCalls}</span></div>`;
  } else if (category === 'municipality') {
    metaHTML = `<div class="card-tags">${item.services.slice(0, 3).map(s => `<span class="card-tag">${s}</span>`).join('')}</div>`;
  } else if (category === 'court') {
    metaHTML = `<div class="card-meta"><span class="meta-item">${item.courtType}</span><span class="meta-item">Cases: ${item.activeCases.toLocaleString()}</span></div>`;
  }

  card.innerHTML = `
    <div class="card-accent" style="background:${cfg.color}"></div>
    <div class="card-content">
      <div class="card-top">
        <span class="card-cat" style="color:${cfg.color}">${cfg.label}</span>
        ${statusBadge(item.status)}
      </div>
      <h4 class="card-name">${item.name}</h4>
      <p class="card-address">${item.address}</p>
      <div class="card-distance">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
        ${formatDistance(item._distance)}
      </div>
      ${metaHTML}
      <div class="card-actions">
        <a href="tel:${item.phone}" class="card-btn card-btn-call" onclick="event.stopPropagation()" title="Call">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          Call
        </a>
        <button class="card-btn card-btn-map" onclick="event.stopPropagation()" data-fly="${item.id}" title="View on Map">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
          Map
        </button>
      </div>
    </div>
  `;

  // Handle the map button
  const mapBtn = card.querySelector('[data-fly]');
  if (mapBtn) {
    mapBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      flyToMarker(item.id);
      document.getElementById('city-map').scrollIntoView({ behavior: 'smooth' });
    });
  }

  return card;
}

// Re-render cards using whatever the filter buttons + search box currently say.
// Used by app.js (on user actions) and engine.js (on every simulation tick).
export function refreshCards() {
  const active = $$('.filter-btn.active').map(b => b.dataset.category).filter(c => c !== 'all');
  const input = $('#dashboard-search');
  renderAllCards(active.length ? active : null, input ? input.value.trim() : '');
}

export function getServiceData() {
  return serviceData;
}

export function updateServiceItem(id, updates) {
  for (const cat of Object.keys(serviceData)) {
    const item = serviceData[cat].find(s => s.id === id);
    if (item) {
      Object.assign(item, updates);
      return true;
    }
  }
  return false;
}

function saveRecentlyViewed(item) {
  let recent = load('recent_viewed') || [];
  recent = recent.filter(r => r.id !== item.id);
  recent.unshift({ id: item.id, name: item.name, category: item._category });
  if (recent.length > 10) recent.length = 10;
  save('recent_viewed', recent);
}