"use strict";

const Store = (() => {
  const KEY = "campusride-data-v1";
  const SESSION_KEY = "campusride-session-v1";
  const today = () => new Date().toISOString().slice(0, 10);
  const plusDays = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };
  const seed = {
    users: [
      { id: "STU-1001", name: "Ayesha Khan", email: "student@campus.edu", password: "123456", role: "student", rollNo: "25F-1001" },
      { id: "DRV-2001", name: "Kamran Ali", email: "driver@campus.edu", password: "123456", role: "driver", phone: "03001234567" },
      { id: "ADM-3001", name: "Transport Admin", email: "admin@campus.edu", password: "123456", role: "admin" },
      { id: "STU-1002", name: "Hamza Ahmed", email: "hamza@campus.edu", password: "123456", role: "student", rollNo: "25F-1002" },
      { id: "STU-1003", name: "Ali Raza", email: "ali@campus.edu", password: "123456", role: "student", rollNo: "25F-1003" },
      { id: "DRV-2002", name: "Usman Raza", email: "usman.driver@campus.edu", password: "123456", role: "driver", phone: "03007654321" }
    ],
    routes: [
      { id: "R-01", name: "Canal Road Route", stops: ["University Main Gate", "Canal View", "Jinnah Colony", "D-Ground", "Peoples Colony"], active: true },
      { id: "R-02", name: "Sargodha Road Route", stops: ["University Main Gate", "Gulberg", "Susan Road", "Kohinoor", "Sargodha Road"], active: true },
      { id: "R-03", name: "Satiana Road Route", stops: ["University Main Gate", "Madina Town", "Abdullahpur", "Satiana Road"], active: true }
    ],
    buses: [
      { id: "BUS-101", plate: "FSD-1021", capacity: 30, status: "Active" },
      { id: "BUS-102", plate: "FSD-2045", capacity: 25, status: "Active" },
      { id: "BUS-103", plate: "FSD-3098", capacity: 2, status: "Active" }
    ],
    trips: [
      { id: "TRIP-501", routeId: "R-01", busId: "BUS-101", driverId: "DRV-2001", date: plusDays(1), departure: "08:00", status: "Scheduled", latitude: 31.4180, longitude: 73.0790, updatedAt: Date.now() },
      { id: "TRIP-502", routeId: "R-02", busId: "BUS-102", driverId: "DRV-2002", date: plusDays(1), departure: "08:30", status: "Scheduled", latitude: 31.4210, longitude: 73.0750, updatedAt: Date.now() },
      { id: "TRIP-503", routeId: "R-03", busId: "BUS-103", driverId: "DRV-2001", date: plusDays(2), departure: "07:45", status: "Scheduled", latitude: 31.4180, longitude: 73.0790, updatedAt: Date.now() }
    ],
    reservations: [
      { id: "RES-7001", studentId: "STU-1002", tripId: "TRIP-503", seatNo: 1, status: "Confirmed", createdAt: Date.now() - 50000 }
    ],
    waitlist: [],
    notifications: [],
    locationHistory: [],
    audit: []
  };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return clone(seed);
      const data = JSON.parse(raw);
      return { ...clone(seed), ...data };
    } catch (error) {
      console.error("Could not read saved data:", error);
      return clone(seed);
    }
  }
  function write(data) { localStorage.setItem(KEY, JSON.stringify(data)); }
  function update(callback) {
    const data = read();
    const result = callback(data);
    write(data);
    return result;
  }
  function reset() { localStorage.removeItem(KEY); sessionStorage.removeItem(SESSION_KEY); }
  function id(prefix) { return prefix + "-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(); }
  function getSession() {
    try {
      const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      if (session && session.expiresAt > Date.now()) return session;
    } catch (error) { console.warn("Invalid session", error); }
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
  function setSession(user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, name: user.name, role: user.role, expiresAt: Date.now() + 8 * 60 * 60 * 1000 }));
  }
  function clearSession() { sessionStorage.removeItem(SESSION_KEY); }
  return { read, write, update, reset, id, getSession, setSession, clearSession, today, plusDays };
})();
