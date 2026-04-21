// api.js — Centralized mock API layer
// All data fetching goes through here. Replace paths with real API URLs later.

const BASE = '';  // relative to index.html root

function randomDelay() {
  return 200 + Math.random() * 600; // 200-800ms
}

async function mockFetch(path) {
  await new Promise(r => setTimeout(r, randomDelay()));
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`API Error: ${res.status} for ${path}`);
  return res.json();
}

export async function fetchHospitals() {
  return mockFetch('mock-api/hospitals.json');
}

export async function fetchPolice() {
  return mockFetch('mock-api/police.json');
}

export async function fetchFirestations() {
  return mockFetch('mock-api/firestations.json');
}

export async function fetchMunicipality() {
  return mockFetch('mock-api/municipality.json');
}

export async function fetchCourts() {
  return mockFetch('mock-api/courts.json');
}

export async function fetchAlerts() {
  return mockFetch('mock-api/alerts.json');
}

// Simulated SOS submission
export async function submitSOS(data) {
  await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));

  const units = {
    medical: ['AIIMS Ambulance Unit-3', 'Capital Hospital EMT-7', 'SUM Ambulance A-12', '108 Emergency Response'],
    fire: ['Unit-1 Engine Bravo', 'Central Fire Truck Alpha', 'Rasulgarh Rescue-5', 'Khandagiri Ladder-2'],
    crime: ['PCR Van Delta-9', 'Patrol Unit Charlie-4', 'QRT Alpha-1', 'PCR Van Echo-6'],
    accident: ['Highway Rescue Team-3', 'Trauma Response Unit-8', 'Accident Recovery Van-2', 'Emergency Response Team-5']
  };

  const typeUnits = units[data.type] || units.medical;
  const assignedUnit = typeUnits[Math.floor(Math.random() * typeUnits.length)];
  const etaMinutes = 4 + Math.floor(Math.random() * 12);

  return {
    requestId: 'SOS-' + Date.now().toString(36).toUpperCase(),
    assignedUnit,
    etaMinutes,
    etaSeconds: etaMinutes * 60,
    status: 'dispatched',
    timestamp: new Date().toISOString(),
    emergencyType: data.type,
    location: data.location || { lat: 20.2961, lng: 85.8245 }
  };
}
