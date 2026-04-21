// engine.js — City state simulation engine

import { getServiceData, updateServiceItem, renderAllCards } from './services.js';
import { addAlert } from './alerts.js';
import { plotServices } from './map.js';

let engineInterval = null;
let tickCount = 0;
const listeners = [];

const RANDOM_EVENTS = [
  { type: 'accident', title: 'Minor Collision - AG Square', message: 'Two-wheeler collision reported at AG Square. Traffic police on site.', severity: 'warning', location: 'AG Square' },
  { type: 'powerOutage', title: 'Transformer Repair - Patia', message: 'CESU crew repairing faulty transformer near Patia Big Bazaar. Power restoration in 1 hour.', severity: 'info', location: 'Patia' },
  { type: 'flood', title: 'Street Flooding - IRC Village', message: 'Low-lying areas near IRC Village experiencing waterlogging after heavy rain.', severity: 'warning', location: 'IRC Village' },
  { type: 'announcement', title: 'Traffic Advisory', message: 'Heavy traffic expected near Kalinga Stadium due to evening event. Use Nayapalli bypass.', severity: 'info', location: 'Kalinga Stadium' },
  { type: 'roadClosure', title: 'Lane Closure - Ring Road', message: 'Left lane of Ring Road near Palasuni closed for pothole repair. Expect 15 min delay.', severity: 'info', location: 'Ring Road, Palasuni' },
  { type: 'accident', title: 'Fire Alarm - Esplanade Mall', message: 'Fire alarm triggered at Esplanade One Mall. Evacuation in progress. Fire brigade dispatched.', severity: 'critical', location: 'Esplanade One Mall' },
  { type: 'announcement', title: 'COVID Vaccination Drive', message: 'Free vaccination camp at Sahid Nagar community center this weekend. All age groups welcome.', severity: 'info', location: 'Sahid Nagar' },
  { type: 'powerOutage', title: 'Grid Fluctuation', message: 'Voltage fluctuations reported in Chandrasekharpur area. CESU investigating.', severity: 'warning', location: 'Chandrasekharpur' }
];

export function startEngine() {
  if (engineInterval) return;

  engineInterval = setInterval(() => {
    tickCount++;
    simulateTick();
  }, 15000); // Every 15 seconds
}

export function stopEngine() {
  if (engineInterval) {
    clearInterval(engineInterval);
    engineInterval = null;
  }
}

function simulateTick() {
  const data = getServiceData();

  // Fluctuate hospital beds
  if (data.hospital) {
    data.hospital.forEach(h => {
      const change = Math.floor(Math.random() * 7) - 3; // -3 to +3
      h.availableBeds = Math.max(0, Math.min(h.totalBeds, h.availableBeds + change));
      if (h.availableBeds === 0) h.status = 'full';
      else if (h.availableBeds < h.totalBeds * 0.1) h.status = 'busy';
      else h.status = 'open';
    });
  }

  // Fluctuate fire station calls
  if (data.firestation) {
    data.firestation.forEach(f => {
      if (Math.random() > 0.7) {
        f.activeCalls = Math.max(0, f.activeCalls + (Math.random() > 0.5 ? 1 : -1));
        f.status = f.activeCalls >= f.trucks ? 'busy' : 'available';
      }
    });
  }

  // Fluctuate police patrols
  if (data.police) {
    data.police.forEach(p => {
      if (Math.random() > 0.8) {
        p.activePatrols = Math.max(1, Math.min(p.officerCount / 3, p.activePatrols + (Math.random() > 0.5 ? 1 : -1)));
      }
    });
  }

  // Randomly generate a civic event (every 3-5 ticks)
  if (tickCount % (3 + Math.floor(Math.random() * 3)) === 0) {
    const evt = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    addAlert({
      ...evt,
      id: 'eng-' + Date.now(),
      timestamp: new Date().toISOString(),
      active: true
    });
  }

  // Notify listeners
  emit('tick', { tickCount, data });

  // Re-render cards (subtle update)
  renderAllCards(
    document.querySelector('.filter-btn.active')?.dataset?.category || null
  );
}

export function onStateChange(callback) {
  listeners.push(callback);
}

function emit(event, data) {
  listeners.forEach(fn => {
    try { fn(event, data); } catch (e) { console.error('Engine listener error:', e); }
  });
}

export function getCityState() {
  return {
    tickCount,
    services: getServiceData()
  };
}
