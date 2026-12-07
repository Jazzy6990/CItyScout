// sos.js — SOS Emergency simulation system

import { submitSOS } from './api.js';
import { $, showToast } from './ui.js';
import { save, load } from './storage.js';
import { getUserLocation } from './map.js';

let activeRequest = null;
let countdownInterval = null;

const EMERGENCY_TYPES = [
  { id: 'medical', label: 'Medical Emergency', icon: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>', color: '#DC2626' },
  { id: 'fire',    label: 'Fire Emergency',    icon: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z"/><path d="M12 18a2 2 0 0 1-2-2c0-2 2-3 2-5 0 2 2 3 2 5a2 2 0 0 1-2 2z"/></svg>', color: '#EA580C' },
  { id: 'crime',   label: 'Crime / Threat',     icon: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>', color: '#2563EB' },
  { id: 'accident',label: 'Road Accident',      icon: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>', color: '#F59E0B' }
];

const STATUS_SEQUENCE = [
  { status: 'dispatched', label: 'Unit Dispatched', progress: 25 },
  { status: 'en-route',   label: 'En Route',        progress: 50 },
  { status: 'nearby',     label: 'Nearby',           progress: 75 },
  { status: 'arrived',    label: 'Unit Arrived',     progress: 100 }
];

export function initSOS() {
  const sosBtn = $('#sos-btn');
  if (sosBtn) {
    sosBtn.addEventListener('click', openSOSModal);
  }

  // Restore last request
  const lastReq = load('last_sos');
  if (lastReq && lastReq.status !== 'arrived') {
    // Account for time that passed while the page was closed
    const elapsed = lastReq._savedAt ? Math.floor((Date.now() - lastReq._savedAt) / 1000) : 0;
    lastReq.etaSeconds = Math.max(0, lastReq.etaSeconds - elapsed);
    if (lastReq.etaSeconds > 0) {
      activeRequest = lastReq;
      updateSOSBadge();
      startCountdown();   // resume quietly: the modal only opens when the user taps SOS
    } else {
      lastReq.status = 'arrived';
      save('last_sos', lastReq);
    }
  }
}

function openSOSModal() {
  const overlay = $('#sos-overlay');
  if (!overlay) return;

  if (activeRequest && activeRequest.status !== 'arrived') {
    showTrackingView();
    overlay.classList.add('open');
    return;
  }

  // Step 1: Select emergency type
  const modal = $('#sos-modal');
  modal.innerHTML = `
    <div class="sos-step">
      <h2 class="sos-title">Emergency Type</h2>
      <p class="sos-subtitle">Select the type of emergency</p>
      <div class="sos-type-grid">
        ${EMERGENCY_TYPES.map(t => `
          <button class="sos-type-btn" data-type="${t.id}" style="--type-color:${t.color}">
            <span class="sos-type-icon">${t.icon}</span>
            <span class="sos-type-label">${t.label}</span>
          </button>
        `).join('')}
      </div>
      ${DEMO_NOTE}
      <button class="sos-cancel" id="sos-cancel">Cancel</button>
    </div>
  `;

  overlay.classList.add('open');

  // Bind type selection
  modal.querySelectorAll('.sos-type-btn').forEach(btn => {
    btn.addEventListener('click', () => selectType(btn.dataset.type));
  });
  modal.querySelector('#sos-cancel').addEventListener('click', closeSOSModal);
}

function selectType(type) {
  const t = EMERGENCY_TYPES.find(e => e.id === type);
  const modal = $('#sos-modal');
  const loc = getUserLocation();

  modal.innerHTML = `
    <div class="sos-step">
      <h2 class="sos-title">Confirm Emergency</h2>
      <div class="sos-confirm-card">
        <div class="sos-confirm-type" style="color:${t.color}">${t.icon} ${t.label}</div>
        <div class="sos-confirm-loc">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          Location: ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}
        </div>
        <div class="sos-confirm-time">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          ${new Date().toLocaleTimeString()}
        </div>
      </div>
      ${DEMO_NOTE}
      <div class="sos-actions">
        <button class="sos-submit" id="sos-submit">Send Demo SOS</button>
        <button class="sos-cancel" id="sos-back">Go Back</button>
      </div>
    </div>
  `;

  modal.querySelector('#sos-submit').addEventListener('click', () => submitSOSRequest(type));
  modal.querySelector('#sos-back').addEventListener('click', openSOSModal);
}

async function submitSOSRequest(type) {
  const modal = $('#sos-modal');
  modal.innerHTML = `
    <div class="sos-step sos-loading">
      <div class="sos-spinner"></div>
      <p>Connecting to Emergency Services...</p>
    </div>
  `;

  try {
    const loc = getUserLocation();
    const response = await submitSOS({ type, location: loc, timestamp: Date.now() });
    activeRequest = response;
    activeRequest._statusIndex = 0;
    persist();
    showTrackingView();
    showToast(`Demo SOS sent (simulation): ${response.assignedUnit} assigned.`, 'warning', 6000);
  } catch (e) {
    modal.innerHTML = `
      <div class="sos-step">
        <h2 class="sos-title" style="color:#DC2626">Connection Failed</h2>
        <p>Unable to reach emergency services. Please try again or call 112 directly.</p>
        <button class="sos-submit" id="sos-retry">Retry</button>
        <button class="sos-cancel" id="sos-close-err">Close</button>
      </div>
    `;
    modal.querySelector('#sos-retry').addEventListener('click', () => submitSOSRequest(type));
    modal.querySelector('#sos-close-err').addEventListener('click', closeSOSModal);
  }
}

function showTrackingView() {
  const modal = $('#sos-modal');
  const overlay = $('#sos-overlay');
  if (!modal || !activeRequest) return;
  overlay.classList.add('open');

  const statusInfo = STATUS_SEQUENCE[activeRequest._statusIndex || 0];
  const t = EMERGENCY_TYPES.find(e => e.id === activeRequest.emergencyType);

  modal.innerHTML = `
    <div class="sos-step sos-tracking">
      <div class="sos-track-header">
        <span class="sos-track-id">${activeRequest.requestId}</span>
        <span class="sos-track-type" style="color:${t?.color || '#DC2626'}">${t?.label || 'Emergency'}</span>
      </div>
      <div class="sos-track-unit">
        <h3>${activeRequest.assignedUnit}</h3>
        <span class="sos-track-status">${statusInfo.label}</span>
      </div>
      <div class="sos-track-progress">
        <div class="sos-progress-bar">
          <div class="sos-progress-fill" style="width:${statusInfo.progress}%"></div>
        </div>
        <div class="sos-progress-steps">
          ${STATUS_SEQUENCE.map((s, i) => `<span class="${i <= (activeRequest._statusIndex || 0) ? 'active' : ''}">${s.label}</span>`).join('')}
        </div>
      </div>
      <div class="sos-eta">
        <span class="sos-eta-label">Estimated Arrival</span>
        <span class="sos-eta-time" id="sos-eta-countdown">${formatETA(activeRequest.etaSeconds)}</span>
      </div>
      ${DEMO_NOTE}
      <button class="sos-cancel" id="sos-minimize">Minimize</button>
    </div>
  `;

  modal.querySelector('#sos-minimize').addEventListener('click', closeSOSModal);

  // Start countdown
  startCountdown();
}

function startCountdown() {
  if (countdownInterval) clearInterval(countdownInterval);

  countdownInterval = setInterval(() => {
    if (!activeRequest) { clearInterval(countdownInterval); return; }

    activeRequest.etaSeconds = Math.max(0, activeRequest.etaSeconds - 1);

    // Progress through statuses
    const totalSeconds = activeRequest.etaMinutes * 60;
    const elapsed = totalSeconds - activeRequest.etaSeconds;
    const pct = (elapsed / totalSeconds) * 100;

    if (pct >= 95) activeRequest._statusIndex = 3;
    else if (pct >= 65) activeRequest._statusIndex = 2;
    else if (pct >= 30) activeRequest._statusIndex = 1;
    else activeRequest._statusIndex = 0;

    // Update UI elements if visible
    const etaEl = document.getElementById('sos-eta-countdown');
    if (etaEl) etaEl.textContent = formatETA(activeRequest.etaSeconds);

    const fillEl = document.querySelector('.sos-progress-fill');
    if (fillEl) fillEl.style.width = STATUS_SEQUENCE[activeRequest._statusIndex].progress + '%';

    const statusEl = document.querySelector('.sos-track-status');
    if (statusEl) statusEl.textContent = STATUS_SEQUENCE[activeRequest._statusIndex].label;

    // Update step indicators
    const steps = document.querySelectorAll('.sos-progress-steps span');
    steps.forEach((s, i) => {
      s.classList.toggle('active', i <= activeRequest._statusIndex);
    });

    // Update SOS button badge
    updateSOSBadge();

    persist();

    if (activeRequest.etaSeconds <= 0) {
      activeRequest.status = 'arrived';
      activeRequest._statusIndex = 3;
      persist();
      clearInterval(countdownInterval);
      showToast('Emergency unit has arrived at your location!', 'success', 8000);
      updateSOSBadge();
    }
  }, 1000);
}

function updateSOSBadge() {
  const badge = $('#sos-badge');
  if (!badge) return;
  if (activeRequest && activeRequest.status !== 'arrived') {
    badge.textContent = formatETA(activeRequest.etaSeconds);
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
}

function closeSOSModal() {
  const overlay = $('#sos-overlay');
  if (overlay) overlay.classList.remove('open');
}

function formatETA(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// Save the active request together with a timestamp, so the ETA can be resumed correctly
function persist() {
  if (activeRequest) save('last_sos', { ...activeRequest, _savedAt: Date.now() });
}

const DEMO_NOTE = '<p class="sos-demo-note">Demo simulation only. No real emergency service is contacted. In a real emergency, call 112.</p>';

export function getActiveRequest() {
  return activeRequest;
}