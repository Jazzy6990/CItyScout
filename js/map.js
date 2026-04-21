// map.js — Interactive map using Leaflet.js (OpenStreetMap tiles, free, no API key)

import { $, showDetailPanel, statusBadge, formatDistance } from './ui.js';

let map = null;
let markerLayers = {};
let allMarkers = {};
const USER_LOCATION = { lat: 20.2961, lng: 85.8245 }; // Bhubaneswar center

const CATEGORY_STYLES = {
  hospital:     { color: '#DC2626', icon: 'H',  label: 'Hospital' },
  police:       { color: '#2563EB', icon: 'P',  label: 'Police' },
  firestation:  { color: '#EA580C', icon: 'F',  label: 'Fire Station' },
  municipality: { color: '#16A34A', icon: 'M',  label: 'Municipality' },
  court:        { color: '#7C3AED', icon: 'C',  label: 'Court' }
};

function createMarkerIcon(category) {
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.hospital;
  return L.divIcon({
    className: 'cs-marker',
    html: `<div class="cs-marker-pin" style="--marker-color:${style.color}">
             <span>${style.icon}</span>
           </div>`,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -44]
  });
}

export function initMap() {
  map = L.map('city-map', {
    zoomControl: false,
    minZoom: 11
  }).setView([USER_LOCATION.lat, USER_LOCATION.lng], 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  L.control.zoom({ position: 'topright' }).addTo(map);

  // User location marker
  const userIcon = L.divIcon({
    className: 'cs-marker',
    html: `<div class="cs-user-marker"><div class="cs-user-pulse"></div></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
  L.marker([USER_LOCATION.lat, USER_LOCATION.lng], { icon: userIcon })
    .addTo(map)
    .bindPopup('<strong>Your Location</strong><br>Bhubaneswar City Center');

  // Initialize layer groups for each category
  Object.keys(CATEGORY_STYLES).forEach(cat => {
    markerLayers[cat] = L.layerGroup().addTo(map);
  });

  return map;
}

export function plotServices(items, category) {
  if (!markerLayers[category]) return;
  markerLayers[category].clearLayers();

  items.forEach(item => {
    const icon = createMarkerIcon(category);
    const marker = L.marker([item.lat, item.lng], { icon })
      .addTo(markerLayers[category]);

    // Tooltip on hover
    marker.bindTooltip(item.name, {
      className: 'cs-tooltip',
      direction: 'top',
      offset: [0, -44]
    });

    // Click to open detail panel
    marker.on('click', () => openServiceDetail(item, category));

    allMarkers[item.id] = marker;
  });
}

export function toggleCategory(category, visible) {
  if (!markerLayers[category]) return;
  if (visible) {
    map.addLayer(markerLayers[category]);
  } else {
    map.removeLayer(markerLayers[category]);
  }
}

export function flyToMarker(id) {
  const marker = allMarkers[id];
  if (marker && map) {
    map.flyTo(marker.getLatLng(), 16, { duration: 1 });
    marker.openTooltip();
  }
}

export function highlightMarker(id) {
  const marker = allMarkers[id];
  if (marker) {
    marker.openPopup();
  }
}

export function getUserLocation() {
  return USER_LOCATION;
}

export function invalidateMapSize() {
  if (map) {
    setTimeout(() => {
      map.invalidateSize();
      // Fit bounds to all markers
      const allLatLngs = Object.values(allMarkers).map(m => m.getLatLng());
      if (allLatLngs.length > 0) {
        const bounds = L.latLngBounds(allLatLngs);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
    }, 600);
  }
}

function openServiceDetail(item, category) {
  const style = CATEGORY_STYLES[category];
  let detailHTML = `
    <div class="detail-header" style="--cat-color:${style.color}">
      <button class="detail-close" id="detail-close-btn" aria-label="Close panel">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
      <div class="detail-cat-badge" style="background:${style.color}">${style.label}</div>
      <h3>${item.name}</h3>
      ${statusBadge(item.status)}
    </div>
    <div class="detail-body">
      <div class="detail-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
        <span>${item.address}</span>
      </div>
      <div class="detail-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
        <a href="tel:${item.phone}">${item.phone}</a>
      </div>`;

  // Category-specific details
  if (category === 'hospital') {
    detailHTML += `
      <div class="detail-stats">
        <div class="stat-box">
          <span class="stat-val">${item.availableBeds}</span>
          <span class="stat-label">Available Beds</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.totalBeds}</span>
          <span class="stat-label">Total Beds</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.rating}</span>
          <span class="stat-label">Rating</span>
        </div>
      </div>
      <div class="detail-tags">
        ${item.specialties.map(s => `<span class="detail-tag">${s}</span>`).join('')}
      </div>`;
  } else if (category === 'police') {
    detailHTML += `
      <div class="detail-stats">
        <div class="stat-box">
          <span class="stat-val">${item.activePatrols}</span>
          <span class="stat-label">Active Patrols</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.officerCount}</span>
          <span class="stat-label">Officers</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.rating}</span>
          <span class="stat-label">Rating</span>
        </div>
      </div>
      <p class="detail-meta"><strong>Jurisdiction:</strong> ${item.jurisdiction}</p>`;
  } else if (category === 'firestation') {
    detailHTML += `
      <div class="detail-stats">
        <div class="stat-box">
          <span class="stat-val">${item.trucks}</span>
          <span class="stat-label">Trucks</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.activeCalls}</span>
          <span class="stat-label">Active Calls</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.rating}</span>
          <span class="stat-label">Rating</span>
        </div>
      </div>
      <p class="detail-meta"><strong>Coverage:</strong> ${item.coverageZone}</p>`;
  } else if (category === 'municipality') {
    detailHTML += `
      <div class="detail-stats">
        <div class="stat-box">
          <span class="stat-val">${item.rating}</span>
          <span class="stat-label">Rating</span>
        </div>
      </div>
      <div class="detail-tags">
        ${item.services.map(s => `<span class="detail-tag">${s}</span>`).join('')}
      </div>`;
  } else if (category === 'court') {
    detailHTML += `
      <div class="detail-stats">
        <div class="stat-box">
          <span class="stat-val">${item.activeCases.toLocaleString()}</span>
          <span class="stat-label">Active Cases</span>
        </div>
        <div class="stat-box">
          <span class="stat-val">${item.rating}</span>
          <span class="stat-label">Rating</span>
        </div>
      </div>
      <p class="detail-meta"><strong>Type:</strong> ${item.courtType}</p>`;
  }

  detailHTML += `</div>`;

  showDetailPanel(detailHTML);
  setTimeout(() => {
    const closeBtn = document.getElementById('detail-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        const { hideDetailPanel } = await_import_workaround();
        $('#detail-panel').classList.remove('open');
        document.body.classList.remove('panel-open');
      });
    }
  }, 50);
}

// Workaround since we can't dynamically import inside event listener easily
function await_import_workaround() {
  return { hideDetailPanel: () => {
    const panel = document.querySelector('#detail-panel');
    if (panel) { panel.classList.remove('open'); document.body.classList.remove('panel-open'); }
  }};
}
