"use strict";

const Admin = (() => {
  function addRoute(data) {
    return Store.update(state => {
      const name = data.name.trim();
      const stops = data.stops.split(",").map(s => s.trim()).filter(Boolean);
      if (!name || stops.length < 2) throw new Error("Enter a route name and at least two stops.");
      if (state.routes.some(r => r.name.toLowerCase() === name.toLowerCase())) throw new Error("A route with this name already exists.");
      state.routes.push({ id: Store.id("RTE"), name, stops, active: true });
      return "Route added successfully.";
    });
  }
  function updateRoute(data) {
    return Store.update(state => {
      const route = state.routes.find(r => r.id === data.routeId);
      if (!route) throw new Error("Route not found.");
      if (state.routes.some(r => r.id !== route.id && r.name.toLowerCase() === data.name.toLowerCase())) throw new Error("Another route already uses this name.");
      const stops = data.stops.split(",").map(s => s.trim()).filter(Boolean);
      if (stops.length < 2) throw new Error("A route must contain at least two stops.");
      route.name = data.name;
      route.stops = stops;
      return "Route updated successfully.";
    });
  }
  function addBus(data) {
    return Store.update(state => {
      if (state.buses.some(b => b.id === data.id || b.plate.toLowerCase() === data.plate.toLowerCase())) throw new Error("Bus ID or registration already exists.");
      state.buses.push({ id: data.id, plate: data.plate, capacity: Number(data.capacity), status: "Active" });
      return "Bus added successfully.";
    });
  }
  function updateBus(data) {
    return Store.update(state => {
      const bus = state.buses.find(b => b.id === data.id);
      if (!bus) throw new Error("Bus not found.");
      if (state.buses.some(b => b.id !== bus.id && b.plate.toLowerCase() === data.plate.toLowerCase())) throw new Error("Another bus already uses this registration number.");
      if (state.trips.some(t => t.busId === bus.id && !["Completed", "Cancelled"].includes(t.status) && t.date >= Store.today()) && Number(data.capacity) < bus.capacity) {
        const occupied = Math.max(...state.trips.filter(t => t.busId === bus.id).map(t => Reservations.confirmed(state, t.id).length), 0);
        if (Number(data.capacity) < occupied) throw new Error("Capacity cannot be lower than the number of confirmed reservations.");
      }
      bus.plate = data.plate;
      bus.capacity = Number(data.capacity);
      bus.status = data.status;
      return "Bus details updated.";
    });
  }
  function addDriver(data) {
    return Store.update(state => {
      if (state.users.some(u => u.email.toLowerCase() === data.email.toLowerCase())) throw new Error("This email is already registered.");
      state.users.push({ id: Store.id("DRV"), name: data.name, email: data.email, phone: data.phone, password: "123456", role: "driver" });
      return "Driver account created. Temporary demo password: 123456.";
    });
  }
  function updateDriver(data) {
    return Store.update(state => {
      const driver = state.users.find(u => u.id === data.id && u.role === "driver");
      if (!driver) throw new Error("Driver account not found.");
      if (state.users.some(u => u.id !== driver.id && u.email.toLowerCase() === data.email.toLowerCase())) throw new Error("This email is already registered.");
      driver.name = data.name; driver.email = data.email; driver.phone = data.phone;
      return "Driver details updated.";
    });
  }
  function deleteDriver(id) {
    return Store.update(state => {
      if (state.trips.some(t => t.driverId === id && !["Completed", "Cancelled"].includes(t.status))) throw new Error("Cannot delete a driver assigned to an active or scheduled trip.");
      state.users = state.users.filter(u => u.id !== id || u.role !== "driver");
      return "Driver removed.";
    });
  }
  function addTrip(data) {
    return Store.update(state => {
      const bus = state.buses.find(b => b.id === data.busId && b.status === "Active");
      const driver = state.users.find(u => u.id === data.driverId && u.role === "driver");
      if (!state.routes.some(r => r.id === data.routeId) || !bus || !driver) throw new Error("Select a valid route, active bus and driver.");
      if (new Date(`${data.date}T${data.departure}:00`).getTime() <= Date.now()) throw new Error("Choose a future departure date and time.");
      if (state.trips.some(t => t.busId === data.busId && t.date === data.date && t.departure === data.departure && !["Cancelled", "Completed"].includes(t.status))) throw new Error("This bus already has a trip at that date and time.");
      if (state.trips.some(t => t.driverId === data.driverId && t.date === data.date && t.departure === data.departure && !["Cancelled", "Completed"].includes(t.status))) throw new Error("This driver is already assigned to a trip at that date and time.");
      state.trips.push({ id: Store.id("TRIP"), routeId: data.routeId, busId: data.busId, driverId: data.driverId, date: data.date, departure: data.departure, status: "Scheduled", latitude: 31.4180, longitude: 73.0790, updatedAt: Date.now() });
      return "Trip schedule created.";
    });
  }
  function updateTrip(data) {
    return Store.update(state => {
      const trip = state.trips.find(t => t.id === data.tripId && t.status === "Scheduled");
      if (!trip) throw new Error("Only a scheduled trip can be edited.");
      const bus = state.buses.find(b => b.id === data.busId && b.status === "Active");
      const driver = state.users.find(u => u.id === data.driverId && u.role === "driver");
      if (!state.routes.some(r => r.id === data.routeId) || !bus || !driver) throw new Error("Select a valid route, active bus and driver.");
      if (new Date(`${data.date}T${data.departure}:00`).getTime() <= Date.now()) throw new Error("Choose a future departure date and time.");
      if (state.trips.some(t => t.id !== trip.id && t.busId === data.busId && t.date === data.date && t.departure === data.departure && !["Cancelled", "Completed"].includes(t.status))) throw new Error("This bus already has a trip at that date and time.");
      if (state.trips.some(t => t.id !== trip.id && t.driverId === data.driverId && t.date === data.date && t.departure === data.departure && !["Cancelled", "Completed"].includes(t.status))) throw new Error("This driver is already assigned at that date and time.");
      Object.assign(trip, { routeId: data.routeId, busId: data.busId, driverId: data.driverId, date: data.date, departure: data.departure });
      return "Schedule updated successfully.";
    });
  }
  function csvReport() {
    const data = Store.read();
    const rows = [["Trip ID", "Date", "Departure", "Route", "Bus", "Driver", "Capacity", "Confirmed", "Waitlisted", "Status"]];
    data.trips.forEach(t => {
      const route = data.routes.find(r => r.id === t.routeId);
      const bus = data.buses.find(b => b.id === t.busId);
      const driver = data.users.find(u => u.id === t.driverId);
      rows.push([t.id, t.date, t.departure, route?.name || "", bus?.plate || "", driver?.name || "", bus?.capacity || 0, Reservations.confirmed(data, t.id).length, data.waitlist.filter(w => w.tripId === t.id && w.status === "Waiting").length, t.status]);
    });
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "campusride-transport-report.csv"; a.click(); URL.revokeObjectURL(url);
  }
  return { addRoute, updateRoute, addBus, updateBus, addDriver, updateDriver, deleteDriver, addTrip, updateTrip, csvReport };
})();
