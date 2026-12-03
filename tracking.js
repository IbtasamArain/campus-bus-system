"use strict";

const Tracking = (() => {
  const points = [
    { lat: 31.4180, lng: 73.0790, name: "University Main Gate" },
    { lat: 31.4205, lng: 73.0820, name: "Canal View" },
    { lat: 31.4235, lng: 73.0860, name: "Jinnah Colony" },
    { lat: 31.4260, lng: 73.0900, name: "D-Ground" },
    { lat: 31.4290, lng: 73.0940, name: "Peoples Colony" }
  ];
  // Advance the demo bus marker along the route. A production system would read authenticated GPS updates instead.
  function advance() {
    Store.update(data => {
      data.trips.filter(t => t.status === "Started" || t.status === "Delayed").forEach(trip => {
        const index = Number(trip.positionIndex || 0);
        const next = points[(index + 1) % points.length];
        trip.positionIndex = (index + 1) % points.length;
        trip.latitude = next.lat;
        trip.longitude = next.lng;
        trip.currentStop = next.name;
        trip.updatedAt = Date.now();
        data.locationHistory.unshift({ tripId: trip.id, latitude: next.lat, longitude: next.lng, timestamp: Date.now() });
      });
    });
  }
  function map(trip, route) {
    const stops = route?.stops || points.map(p => p.name);
    const index = Math.min(Number(trip.positionIndex || 0), stops.length - 1);
    const x = 70 + index * (250 / Math.max(1, stops.length - 1));
    return `<div class="map-panel"><div class="map-topline"><span><i class="live-dot"></i> SIMULATED GPS FEED</span><small>Updated ${UI.time(trip.updatedAt)}</small></div><svg viewBox="0 0 360 190" role="img" aria-label="Schematic bus route and simulated bus position"><rect width="360" height="190" rx="14" fill="#edf3f5"/><path d="M0 45H360M0 145H360M55 0V190M170 0V190M290 0V190" stroke="#fff" stroke-width="12"/><path d="M42 112 C90 112 90 55 145 55 S205 135 255 112 S300 75 325 75" fill="none" stroke="#c4d3dc" stroke-width="8" stroke-linecap="round"/><path d="M42 112 C90 112 90 55 145 55 S205 135 255 112 S300 75 325 75" fill="none" stroke="#167d8d" stroke-width="3" stroke-dasharray="5 6"/><circle cx="${x}" cy="${index % 2 ? 57 : 112}" r="13" fill="#102a43" stroke="#fff" stroke-width="4"/><text x="${Math.min(x + 13, 300)}" y="${index % 2 ? 38 : 94}" fill="#102a43" font-size="10" font-weight="700">BUS</text><circle cx="42" cy="112" r="5" fill="#167d8d"/><circle cx="325" cy="75" r="5" fill="#167d8d"/></svg><div class="map-stop-list">${stops.map((stop, i) => `<span class="${i <= index ? "passed" : ""}"><i></i>${UI.escapeHTML(stop)}</span>`).join("")}</div></div>`;
  }
  function eta(trip, route) {
    const stops = route?.stops || [];
    const current = Number(trip.positionIndex || 0);
    const remaining = Math.max(0, stops.length - current - 1);
    return remaining === 0 ? "Arriving / at final stop" : `${remaining * 4}–${remaining * 5} min (estimated)`;
  }
  return { advance, map, eta };
})();
