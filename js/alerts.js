// alerts.js — Civic alert ticker system

import { fetchAlerts } from './api.js';
import { $ } from './ui.js';

let alerts = [];
let currentIndex = 0;
let tickerInterval = null;

const SEVERITY_CONFIG = {
  critical: { cls: 'alert-critical', label: 'CRITICAL' },
  warning:  { cls: 'alert-warning',  label: 'WARNING' },
  info:     { cls: 'alert-info',     label: 'INFO' }
};

export async function initAlerts() {
  try {
    alerts = await fetchAlerts();
    alerts = alerts.filter(a => a.active);
    if (alerts.length > 0) {
      renderTicker();
      startRotation();
    }
  } catch (e) {
    console.error('Failed to load alerts:', e);
  }
}

function renderTicker() {
  const ticker = $('#alert-ticker');
  if (!ticker) return;
  ticker.classList.add('active');
  showAlert(0);
}

function showAlert(index) {
  const ticker = $('#alert-ticker');
  if (!ticker || alerts.length === 0) return;

  const alert = alerts[index % alerts.length];
  const sev = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info;

  const content = ticker.querySelector('.ticker-content');
  if (!content) return;

  content.classList.remove('ticker-fade-in');
  content.classList.add('ticker-fade-out');

  setTimeout(() => {
    content.className = `ticker-content ${sev.cls}`;
    content.innerHTML = `
      <span class="ticker-severity">${sev.label}</span>
      <span class="ticker-type">${formatAlertType(alert.type)}</span>
      <span class="ticker-text">${alert.title}: ${alert.message}</span>
      <span class="ticker-location">${alert.location}</span>
    `;
    content.classList.add('ticker-fade-in');
  }, 400);
}

function startRotation() {
  tickerInterval = setInterval(() => {
    currentIndex = (currentIndex + 1) % alerts.length;
    showAlert(currentIndex);
  }, 6000);
}

export function addAlert(alert) {
  alerts.unshift(alert);
  currentIndex = 0;
  showAlert(0);
}

export function dismissAlert(id) {
  alerts = alerts.filter(a => a.id !== id);
  if (currentIndex >= alerts.length) currentIndex = 0;
}

export function getAlerts() {
  return alerts;
}

function formatAlertType(type) {
  const map = {
    flood: 'Flood',
    accident: 'Accident',
    roadClosure: 'Road Closure',
    powerOutage: 'Power Outage',
    announcement: 'Announcement'
  };
  return map[type] || type;
}
