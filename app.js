"use strict";

const App = (() => {
  let trackingTimer = null;
  const currentUser = () => {
    const session = Store.getSession();
    return session ? Store.read().users.find(u => u.id === session.id) : null;
  };
  const routeName = (data, id) => data.routes.find(r => r.id === id)?.name || "Unknown route";
  const busName = (data, id) => data.buses.find(b => b.id === id)?.plate || id;
  const driverName = (data, id) => data.users.find(u => u.id === id)?.name || "Unassigned";
  const page = () => location.hash.replace(/^#\/?/, "") || "dashboard";
  const section = (title, subtitle, right = "") => `<div class="section-heading"><div><h2>${UI.escapeHTML(title)}</h2><p>${UI.escapeHTML(subtitle)}</p></div>${right}</div>`;
  const table = (headers, rows) => `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${UI.escapeHTML(h)}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td colspan="${headers.length}" class="table-empty">No records found.</td></tr>`}</tbody></table></div>`;
  const tripCard = (data, trip, student = false) => {
    const bus = data.buses.find(b => b.id === trip.busId);
    const route = data.routes.find(r => r.id === trip.routeId);
    const free = Reservations.available(data, trip);
    const waitCount = data.waitlist.filter(w => w.tripId === trip.id && w.status === "Waiting").length;
    return `<article class="trip-card"><div class="trip-card-top"><span class="route-code">${UI.escapeHTML(trip.id)}</span>${UI.badge(trip.status)}</div><h3>${UI.escapeHTML(route?.name || "Route")}</h3><p class="trip-path">${UI.escapeHTML(route?.stops[0] || "")} <span>→</span> ${UI.escapeHTML(route?.stops.at(-1) || "")}</p><div class="trip-meta"><span>◷ ${UI.escapeHTML(trip.departure)}</span><span>▣ ${UI.escapeHTML(bus?.plate || "")}</span><span>♙ ${UI.escapeHTML(driverName(data, trip.driverId))}</span></div><div class="trip-bottom"><div><strong>${free}</strong><small>seats available</small><small>${waitCount} waiting</small></div>${student ? UI.button(free > 0 ? "Reserve seat" : "Join waitlist", "reserve", trip.id, free > 0 ? "primary" : "outline", ["Cancelled", "Completed"].includes(trip.status)) : UI.link("View trip", "tracking")}</div></article>`;
  };
  function dashboard(user) {
    const data = Store.read();
    if (user.role === "student") {
      const mine = data.reservations.filter(r => r.studentId === user.id && r.status === "Confirmed");
      const waiting = data.waitlist.filter(w => w.studentId === user.id && w.status === "Waiting");
      const upcoming = data.trips.filter(t => t.date >= Store.today() && mine.some(r => r.tripId === t.id)).sort((a, b) => (a.date + a.departure).localeCompare(b.date + b.departure));
      const notices = data.notifications.filter(n => n.userId === user.id).slice(0, 3);
      return `<div class="welcome-banner"><div><span class="eyebrow">STUDENT PORTAL</span><h2>Welcome back, ${UI.escapeHTML(user.name.split(" ")[0])}.</h2><p>Plan your journey and keep track of your campus bus.</p><div class="banner-actions">${UI.link("Explore available trips", "trips", "btn-light")}</div></div><div class="banner-art">↗</div></div><div class="stats-grid">${UI.card("Confirmed seats", String(mine.length), "Your active reservations", "▣")}${UI.card("Waitlist entries", String(waiting.length), "Trips you are waiting for", "◷")}${UI.card("Available routes", String(data.routes.filter(r => r.active).length), "University transport routes", "⌖")}</div><div class="content-grid"><section class="panel">${section("Your upcoming trips", "Your confirmed campus journeys", UI.link("Find a trip", "trips", "text-link"))}${upcoming.length ? upcoming.map(t => tripCard(data, t)).join("") : UI.empty("No upcoming trips", "Find a route and reserve your seat to see it here.")}</section><section class="panel">${section("Recent notifications", "Important transport updates")}${notices.length ? notices.map(n => `<div class="notice-item"><span class="notice-dot"></span><div><strong>${UI.escapeHTML(n.title)}</strong><p>${UI.escapeHTML(n.message)}</p><small>${UI.time(n.createdAt)}</small></div></div>`).join("") : UI.empty("All caught up", "Your transport notifications will appear here.")}</section></div>`;
    }
    if (user.role === "driver") {
      const trips = data.trips.filter(t => t.driverId === user.id && t.date >= Store.today());
      const active = trips.filter(t => ["Started", "Delayed"].includes(t.status));
      return `<div class="welcome-banner driver-banner"><div><span class="eyebrow">DRIVER PORTAL</span><h2>Good day, ${UI.escapeHTML(user.name.split(" ")[0])}.</h2><p>Review your assigned trips and keep students informed.</p></div><div class="banner-art">⌖</div></div><div class="stats-grid">${UI.card("Assigned trips", String(trips.length), "Today and upcoming", "▤")}${UI.card("Active trips", String(active.length), "Currently on the road", "⌖")}${UI.card("Completed trips", String(data.trips.filter(t => t.driverId === user.id && t.status === "Completed").length), "Trip history", "✓")}</div>${section("Your assigned trips", "Only trips assigned to your driver account are shown")}${trips.length ? `<div class="trip-grid">${trips.map(t => tripCard(data, t)).join("")}</div>` : UI.empty("No assigned trips", "The transport admin has not assigned a trip to you yet.")}`;
    }
    const todayTrips = data.trips.filter(t => t.date === Store.today());
    const confirmedCount = data.reservations.filter(r => r.status === "Confirmed").length;
    const waitCount = data.waitlist.filter(w => w.status === "Waiting").length;
    return `<div class="welcome-banner admin-banner"><div><span class="eyebrow">TRANSPORT CONTROL CENTER</span><h2>Good day, ${UI.escapeHTML(user.name.split(" ")[0])}.</h2><p>Manage university transport operations from one place.</p><div class="banner-actions">${UI.link("Manage schedules", "schedules", "btn-light")}</div></div><div class="banner-art">▥</div></div><div class="stats-grid">${UI.card("Buses", String(data.buses.length), "Registered vehicles", "▣")}${UI.card("Today's trips", String(todayTrips.length), "Scheduled for today", "◷")}${UI.card("Confirmed seats", String(confirmedCount), "Across all trips", "✓")}${UI.card("Waitlist", String(waitCount), "Students waiting", "≋")}</div><div class="content-grid"><section class="panel">${section("Today's operations", "Current scheduled and active trips", UI.link("All schedules", "schedules", "text-link"))}${todayTrips.length ? todayTrips.map(t => UI.row(t.id + " · " + routeName(data, t.routeId), `${t.departure} · ${busName(data, t.busId)} · ${driverName(data, t.driverId)}`, UI.badge(t.status))).join("") : UI.empty("No trips today", "Create a schedule to begin.")}</section><section class="panel">${section("Quick actions", "Manage the transport service") }<div class="quick-actions">${UI.link("Add a route", "routes", "quick-link")}${UI.link("Register a bus", "buses", "quick-link")}${UI.link("Create a schedule", "schedules", "quick-link")}${UI.link("View reports", "reports", "quick-link")}</div></section></div>`;
  }
  function studentTrips(user) {
    const data = Store.read();
    const trips = data.trips.filter(t => t.date >= Store.today() && !["Cancelled", "Completed"].includes(t.status)).sort((a, b) => (a.date + a.departure).localeCompare(b.date + b.departure));
    return `${section("Available campus trips", "Choose a route and reserve a seat. If a bus is full, you can join its waitlist.")}<div class="filter-bar"><label class="field"><span>Travel date</span><input type="date" id="trip-date" value="${Store.today()}" min="${Store.today()}"></label><label class="field"><span>Search route or stop</span><input type="search" id="trip-search" placeholder="e.g. Canal Road"></label></div><div class="trip-grid" id="trip-results">${trips.length ? trips.map(t => tripCard(data, t, true)).join("") : UI.empty("No trips available", "Please check again later or contact transport administration.")}</div>`;
  }
  function reservationsPage(user) {
    const data = Store.read();
    const mine = data.reservations.filter(r => r.studentId === user.id).sort((a, b) => b.createdAt - a.createdAt);
    const waits = data.waitlist.filter(w => w.studentId === user.id).sort((a, b) => b.createdAt - a.createdAt);
    const rows = mine.map(r => {
      const t = data.trips.find(x => x.id === r.tripId);
      const cancelAllowed = r.status === "Confirmed" && t && new Date(`${t.date}T${t.departure}:00`).getTime() - Date.now() >= 30 * 60 * 1000;
      return `<tr><td><strong>${UI.escapeHTML(r.id)}</strong><small>${UI.escapeHTML(t?.date || "")}</small></td><td>${UI.escapeHTML(routeName(data, t?.routeId))}</td><td>${UI.escapeHTML(t?.departure || "—")}</td><td>${r.seatNo ? "Seat " + r.seatNo : "—"}</td><td>${UI.badge(r.status)}</td><td>${cancelAllowed ? UI.button("Cancel", "cancel-reservation", r.id, "danger small-btn") : "—"}</td></tr>`;
    }).join("");
    return `${section("Reservation history", "Review confirmed, cancelled and waitlisted journeys", UI.link("Find a trip", "trips", "text-link"))}<div class="panel">${table(["Reservation", "Route", "Departure", "Seat", "Status", "Action"], rows)}</div><div class="panel section-gap">${section("Waitlist entries", "First-come-first-served queue")}${waits.length ? waits.map(w => UI.row(w.tripId, `Queue position ${w.position || "—"} · ${UI.date(new Date(w.createdAt).toISOString().slice(0, 10))}`, UI.badge(w.status))).join("") : UI.empty("No waitlist entries", "If a trip is full, you can join its waitlist.")}</div>`;
  }
  function trackingPage(user) {
    const data = Store.read();
    let trips = user.role === "student" ? data.trips.filter(t => data.reservations.some(r => r.studentId === user.id && r.tripId === t.id && r.status === "Confirmed")) : data.trips.filter(t => t.driverId === user.id);
    trips = trips.filter(t => ["Started", "Delayed"].includes(t.status));
    if (!trips.length) return `${section("Bus tracking", "Location is shown for trips that have started.")}${UI.empty("No active trip to track", user.role === "student" ? "Your reserved bus will appear here after the driver starts the trip." : "Start an assigned trip to activate its simulated location feed.")}`;
    const trip = trips[0];
    const route = data.routes.find(r => r.id === trip.routeId);
    return `${section("Bus tracking", "A simulated GPS position is refreshed every five seconds.", UI.badge(trip.status))}<div class="tracking-grid"><section class="panel tracking-main">${Tracking.map(trip, route)}<div class="tracking-disclaimer">Demo location only. A real deployment requires a GPS-enabled bus device and a connected location service.</div></section><section class="panel trip-info"><span class="eyebrow">CURRENT TRIP</span><h2>${UI.escapeHTML(trip.id)}</h2><p>${UI.escapeHTML(route?.name || "")}</p><div class="info-block"><small>Bus</small><strong>${UI.escapeHTML(busName(data, trip.busId))}</strong></div><div class="info-block"><small>Current stop (simulated)</small><strong>${UI.escapeHTML(trip.currentStop || route?.stops[0] || "University Main Gate")}</strong></div><div class="info-block"><small>Estimated time to final stop</small><strong>${UI.escapeHTML(Tracking.eta(trip, route))}</strong></div><div class="info-block"><small>Last update</small><strong>${UI.time(trip.updatedAt)}</strong></div></section></div>`;
  }
  function driverTrips(user) {
    const data = Store.read();
    const trips = data.trips.filter(t => t.driverId === user.id).sort((a, b) => (b.date + b.departure).localeCompare(a.date + a.departure));
    const cards = trips.map(t => {
      const roster = data.reservations.filter(r => r.tripId === t.id && r.status === "Confirmed");
      const controls = t.status === "Scheduled" ? UI.button("Start trip", "trip-status", t.id, "primary") : ["Started", "Delayed", "Breakdown"].includes(t.status) ? `${UI.button("Mark delayed", "trip-status", t.id + "|Delayed", "outline")}${UI.button("Report breakdown", "trip-status", t.id + "|Breakdown", "danger")}${UI.button("Complete trip", "trip-status", t.id + "|Completed", "primary")}` : "";
      return `<article class="panel driver-trip"><div class="trip-card-top"><strong>${UI.escapeHTML(t.id)}</strong>${UI.badge(t.status)}</div><h3>${UI.escapeHTML(routeName(data, t.routeId))}</h3><p>${UI.escapeHTML(t.date)} · ${UI.escapeHTML(t.departure)} · ${UI.escapeHTML(busName(data, t.busId))}</p><p class="muted">${roster.length} confirmed passenger(s)</p><div class="driver-controls">${controls}</div>${roster.length ? `<details><summary>Passenger roster</summary>${roster.map(r => UI.row(data.users.find(u => u.id === r.studentId)?.name || "Student", `Seat ${r.seatNo}`)).join("")}</details>` : ""}</article>`;
    }).join("");
    return `${section("Assigned trips", "Update trip status only when it is safe and lawful to do so.")}<div class="safety-note">Safety reminder: Do not use this interface while driving. Stop in a safe place before updating trip status.</div><div class="trip-grid">${cards || UI.empty("No assigned trips", "Contact the transport administrator for trip assignment.")}</div>`;
  }
  function routesPage() {
    const data = Store.read();
    const routeRows = data.routes.map(r => `<tr><td><strong>${UI.escapeHTML(r.id)}</strong></td><td>${UI.escapeHTML(r.name)}</td><td>${r.stops.map(UI.escapeHTML).join(" → ")}</td><td>${UI.badge(r.active ? "Active" : "Inactive")}</td><td>${UI.button("Delete", "delete-route", r.id, "danger small-btn")}</td></tr>`).join("");
    const routeOptions = data.routes.map(r => ({ value: r.id, label: `${r.name} (${r.id})` }));
    return `${section("Routes and stops", "Create, update and maintain university transport routes.")}<div class="content-grid"><section class="panel">${section("Add a route", "Enter stops in travel order")}${UI.form("add-route", UI.field("name", "Route name") + `<label class="field full-field"><span>Stops (comma-separated)</span><textarea name="stops" rows="3" required placeholder="University Main Gate, Stop 1, Stop 2"></textarea></label>`, "Add route")}</section><section class="panel">${section("Update a route", "Edit route name and ordered stops")}${routeOptions.length ? UI.form("update-route", UI.select("routeId", "Route", routeOptions) + UI.field("name", "New route name") + `<label class="field full-field"><span>Updated stops (comma-separated)</span><textarea name="stops" rows="3" required placeholder="University Main Gate, Stop 1, Stop 2"></textarea></label>`, "Save changes") : UI.empty("No routes", "Add a route first.")}</section></div><section class="panel section-gap">${section("Registered routes", `${data.routes.length} route(s)`)}${table(["Route ID", "Route", "Ordered stops", "Status", "Action"], routeRows)}</section>`;
  }
  function busesPage() {
    const data = Store.read();
    const rows = data.buses.map(b => `<tr><td><strong>${UI.escapeHTML(b.id)}</strong></td><td>${UI.escapeHTML(b.plate)}</td><td>${b.capacity}</td><td>${UI.badge(b.status)}</td><td>${UI.button("Remove", "delete-bus", b.id, "danger small-btn")}</td></tr>`).join("");
    const busOptions = data.buses.map(b => ({ value: b.id, label: `${b.id} · ${b.plate}` }));
    return `${section("Bus management", "Register vehicles and maintain seat capacity.")}<div class="content-grid"><section class="panel">${section("Register a bus", "Bus IDs and registration numbers must be unique")}${UI.form("add-bus", UI.field("id", "Bus ID", "text", "", true, "placeholder=BUS-104") + UI.field("plate", "Registration number", "text", "", true, "placeholder=FSD-0000") + UI.field("capacity", "Seat capacity", "number", "", true, "min=1 max=100"), "Register bus")}</section><section class="panel">${section("Update bus details", "Change registration, capacity or active status")}${busOptions.length ? UI.form("update-bus", UI.select("id", "Bus", busOptions) + UI.field("plate", "Registration number") + UI.field("capacity", "Seat capacity", "number", "", true, "min=1 max=100") + UI.select("status", "Status", [{value:"Active",label:"Active"},{value:"Inactive",label:"Inactive"}]), "Save changes") : UI.empty("No buses", "Register a bus first.")}</section></div><section class="panel section-gap">${section("Registered buses", `${data.buses.length} vehicle(s)`)}${table(["Bus ID", "Registration", "Capacity", "Status", "Action"], rows)}</section>`;
  }
  function schedulesPage() {
    const data = Store.read();
    const routes = data.routes.filter(r => r.active).map(r => ({ value: r.id, label: r.name }));
    const buses = data.buses.filter(b => b.status === "Active").map(b => ({ value: b.id, label: `${b.id} · ${b.plate} (${b.capacity} seats)` }));
    const drivers = data.users.filter(u => u.role === "driver").map(u => ({ value: u.id, label: u.name }));
    const rows = data.trips.slice().sort((a, b) => (a.date + a.departure).localeCompare(b.date + b.departure)).map(t => `<tr><td><strong>${UI.escapeHTML(t.id)}</strong></td><td>${UI.escapeHTML(t.date)} · ${UI.escapeHTML(t.departure)}</td><td>${UI.escapeHTML(routeName(data, t.routeId))}</td><td>${UI.escapeHTML(busName(data, t.busId))}</td><td>${UI.escapeHTML(driverName(data, t.driverId))}</td><td>${UI.badge(t.status)}</td><td>${t.status === "Scheduled" ? UI.button("Cancel", "cancel-trip", t.id, "danger small-btn") : "—"}</td></tr>`).join("");
    const editableTrips = data.trips.filter(t => t.status === "Scheduled").map(t => ({value:t.id,label:`${t.id} · ${t.date} ${t.departure}`}));
    return `${section("Trip schedules", "Assign routes, buses, drivers and departure times.")}<div class="content-grid"><section class="panel">${section("Create a trip", "A bus and driver cannot be double-booked")}${routes.length && buses.length && drivers.length ? UI.form("add-trip", UI.select("routeId", "Route", routes) + UI.select("busId", "Bus", buses) + UI.select("driverId", "Driver", drivers) + UI.field("date", "Travel date", "date", Store.plusDays(1), true, `min="${Store.today()}"`) + UI.field("departure", "Departure time", "time") , "Create schedule") : UI.empty("Setup required", "Add at least one active route, bus and driver before creating a schedule.")}</section><section class="panel">${section("Update a scheduled trip", "Only trips that have not started can be edited")}${editableTrips.length ? UI.form("update-trip", UI.select("tripId", "Trip", editableTrips) + UI.select("routeId", "Route", routes) + UI.select("busId", "Bus", buses) + UI.select("driverId", "Driver", drivers) + UI.field("date", "New travel date", "date", Store.plusDays(1), true, `min="${Store.today()}"`) + UI.field("departure", "New departure time", "time"), "Save schedule changes") : UI.empty("No editable trips", "Create a scheduled trip first.")}</section></div><section class="panel section-gap">${section("All scheduled trips", `${data.trips.length} trip(s)`)}${table(["Trip ID", "Date / Time", "Route", "Bus", "Driver", "Status", "Action"], rows)}</section>`;
  }
  function usersPage() {
    const data = Store.read();
    const rows = data.users.map(u => `<tr><td><strong>${UI.escapeHTML(u.name)}</strong><small>${UI.escapeHTML(u.id)}</small></td><td>${UI.escapeHTML(u.email)}</td><td>${UI.badge(u.role)}</td><td>${UI.escapeHTML(u.rollNo || u.phone || "—")}</td>${u.role === "driver" ? `<td>${UI.button("Delete", "delete-driver", u.id, "danger small-btn")}</td>` : `<td>—</td>`}</tr>`).join("");
    const driverOptions = data.users.filter(u => u.role === "driver").map(u => ({value:u.id,label:`${u.name} (${u.id})`}));
    return `${section("Users and drivers", "View student accounts and manage driver records.")}<div class="content-grid"><section class="panel">${section("Add driver", "Create a driver demo account")}${UI.form("add-driver", UI.field("name", "Driver full name") + UI.field("email", "Email address", "email") + UI.field("phone", "Phone number", "tel"), "Create driver")}</section><section class="panel">${section("Update driver", "Edit an existing driver's details")}${driverOptions.length ? UI.form("update-driver", UI.select("id", "Driver", driverOptions) + UI.field("name", "Full name") + UI.field("email", "Email address", "email") + UI.field("phone", "Phone number", "tel"), "Save changes") : UI.empty("No drivers", "Create a driver account first.")}</section></div><div class="stats-grid">${UI.card("Students", String(data.users.filter(u => u.role === "student").length), "Registered student accounts", "♙")}${UI.card("Drivers", String(data.users.filter(u => u.role === "driver").length), "Available driver accounts", "♧")}${UI.card("Admins", String(data.users.filter(u => u.role === "admin").length), "Transport administrators", "⌑")}</div><section class="panel">${table(["User", "Email", "Role", "Reference", "Action"], rows)}</section><p class="muted small">For this frontend demonstration, demo accounts are preloaded. Production account approval and secure authentication require a backend service.</p>`;
  }
  function reportsPage() {
    const data = Store.read();
    const rows = data.trips.map(t => {
      const bus = data.buses.find(b => b.id === t.busId);
      const confirmed = Reservations.confirmed(data, t.id).length;
      const wait = data.waitlist.filter(w => w.tripId === t.id && w.status === "Waiting").length;
      return `<tr><td>${UI.escapeHTML(t.id)}</td><td>${UI.escapeHTML(t.date)}</td><td>${UI.escapeHTML(routeName(data, t.routeId))}</td><td>${confirmed}/${bus?.capacity || 0}</td><td>${wait}</td><td>${UI.badge(t.status)}</td></tr>`;
    }).join("");
    return `${section("Transport reports", "Review ridership, occupancy and waitlist data.", UI.button("Download CSV report", "download-report", "", "primary"))}<div class="stats-grid">${UI.card("Total reservations", String(data.reservations.length), "Including cancelled records", "▣")}${UI.card("Confirmed seats", String(data.reservations.filter(r => r.status === "Confirmed").length), "Current allocations", "✓")}${UI.card("Waitlist entries", String(data.waitlist.filter(w => w.status === "Waiting").length), "Currently waiting", "≋")}</div><section class="panel">${section("Trip occupancy report", "Confirmed reservations compared with bus capacity")}${table(["Trip", "Date", "Route", "Occupancy", "Waitlist", "Status"], rows)}</section><p class="muted small">CSV export is generated from the data stored in this browser.</p>`;
  }
  function notificationsPage(user) {
    const data = Store.read();
    const notices = data.notifications.filter(n => n.userId === user.id);
    return `${section("Notifications", "Reservation confirmations, waitlist updates and trip alerts", UI.button("Mark all read", "mark-read", "", "outline"))}<section class="panel">${notices.length ? notices.map(n => `<div class="notice-item ${n.read ? "read" : ""}"><span class="notice-dot"></span><div><strong>${UI.escapeHTML(n.title)}</strong><p>${UI.escapeHTML(n.message)}</p><small>${UI.time(n.createdAt)} ${n.read ? "· Read" : "· New"}</small></div></div>`).join("") : UI.empty("No notifications", "System updates will appear here.")}</section>`;
  }
  function render() {
    clearInterval(trackingTimer);
    const user = currentUser();
    if (!user) { Auth.render(); return; }
    let active = page();
    const allowed = user.role === "student" ? ["dashboard", "trips", "reservations", "tracking", "notifications"] : user.role === "driver" ? ["dashboard", "mytrips", "tracking", "notifications"] : ["dashboard", "routes", "buses", "schedules", "users", "reports", "notifications"];
    if (!allowed.includes(active)) active = "dashboard";
    let content = "";
    if (active === "dashboard") content = dashboard(user);
    if (active === "trips") content = studentTrips(user);
    if (active === "reservations") content = reservationsPage(user);
    if (active === "tracking") content = trackingPage(user);
    if (active === "mytrips") content = driverTrips(user);
    if (active === "routes") content = routesPage();
    if (active === "buses") content = busesPage();
    if (active === "schedules") content = schedulesPage();
    if (active === "users") content = usersPage();
    if (active === "reports") content = reportsPage();
    if (active === "notifications") content = notificationsPage(user);
    UI.shell(user, active, content);
    if (active === "tracking") trackingTimer = setInterval(() => { Tracking.advance(); if (page() === "tracking") render(); }, 5000);
  }
  function handleAction(action, id) {
    const user = currentUser();
    if (action === "logout") return Auth.logout();
    if (action === "notifications") { location.hash = "#/notifications"; return; }
    if (action === "demo-login") {
      try { Auth.login(id, "123456"); location.hash = "#/dashboard"; render(); } catch (error) { UI.toast(error.message); }
      return;
    }
    try {
      if (action === "reserve") UI.toast(Reservations.reserve(user, id));
      else if (action === "cancel-reservation") UI.toast(Reservations.cancel(user, id));
      else if (action === "trip-status") {
        // Drivers may update only trips assigned to their own account.
        const [tripId, status] = id.includes("|") ? id.split("|") : [id, "Started"];
        Store.update(data => {
          const trip = data.trips.find(t => t.id === tripId && t.driverId === user.id);
          if (!trip) throw new Error("Assigned trip not found.");
          trip.status = status; trip.updatedAt = Date.now();
          const audience = data.reservations.filter(r => r.tripId === tripId && r.status === "Confirmed");
          audience.forEach(r => Reservations.notify(data, r.studentId, status === "Started" ? "Bus trip started" : `Trip ${status.toLowerCase()}`, `${tripId} is now ${status.toLowerCase()}.`));
        });
        UI.toast(`Trip status updated: ${status}.`);
      } else if (action === "delete-route") {
        Store.update(data => { if (data.trips.some(t => t.routeId === id && !["Completed", "Cancelled"].includes(t.status))) throw new Error("Cannot delete a route used by an active or scheduled trip."); data.routes = data.routes.filter(r => r.id !== id); });
        UI.toast("Route removed.");
      } else if (action === "delete-bus") {
        Store.update(data => { if (data.trips.some(t => t.busId === id && !["Completed", "Cancelled"].includes(t.status))) throw new Error("Cannot remove a bus assigned to an active or scheduled trip."); data.buses = data.buses.filter(b => b.id !== id); });
        UI.toast("Bus removed.");
      } else if (action === "delete-driver") {
        UI.toast(Admin.deleteDriver(id));
      } else if (action === "cancel-trip") {
        Store.update(data => { const trip = data.trips.find(t => t.id === id); if (!trip) throw new Error("Trip not found."); trip.status = "Cancelled"; data.reservations.filter(r => r.tripId === id && r.status === "Confirmed").forEach(r => Reservations.notify(data, r.studentId, "Trip cancelled", `${id} has been cancelled by transport administration.`)); });
        UI.toast("Trip cancelled and affected students notified.");
      } else if (action === "download-report") Admin.csvReport();
      else if (action === "mark-read") Store.update(data => data.notifications.filter(n => n.userId === user.id).forEach(n => n.read = true));
    } catch (error) { UI.toast(error.message); }
    render();
  }
  function handleForm(form) {
    const user = currentUser();
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      if (form.dataset.form === "login") {
        Auth.login(data.email.trim(), data.password);
        location.hash = "#/dashboard";
      } else if (form.dataset.form === "register") {
        Auth.register(data);
        location.hash = "#/dashboard";
        UI.toast("Account created successfully. Welcome to CampusRide!");
      } else if (form.dataset.form === "add-route") UI.toast(Admin.addRoute(data));
      else if (form.dataset.form === "add-bus") {
        if (!Number.isInteger(Number(data.capacity)) || Number(data.capacity) < 1 || Number(data.capacity) > 100) throw new Error("Seat capacity must be between 1 and 100.");
        UI.toast(Admin.addBus(data));
      } else if (form.dataset.form === "add-trip") UI.toast(Admin.addTrip(data));
      else if (form.dataset.form === "update-trip") UI.toast(Admin.updateTrip(data));
    } catch (error) { UI.toast(error.message); }
    render();
  }
  function bind() {
    UI.app.addEventListener("submit", event => {
      const form = event.target.closest("form[data-form]");
      if (!form) return;
      event.preventDefault();
      handleForm(form);
    });
    UI.app.addEventListener("click", event => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      handleAction(button.dataset.action, button.dataset.id || "");
    });
    UI.app.addEventListener("change", event => {
      if (event.target.id === "trip-date" || event.target.id === "trip-search") filterTrips();
    });
    window.addEventListener("hashchange", render);
    window.addEventListener("storage", render);
  }
  function filterTrips() {
    const data = Store.read();
    const dateInput = document.querySelector("#trip-date");
    const searchInput = document.querySelector("#trip-search");
    const container = document.querySelector("#trip-results");
    if (!container) return;
    const date = dateInput?.value || Store.today();
    const query = (searchInput?.value || "").toLowerCase();
    const trips = data.trips.filter(t => t.date === date && !["Cancelled", "Completed"].includes(t.status) && (routeName(data, t.routeId) + " " + (data.routes.find(r => r.id === t.routeId)?.stops.join(" ") || "")).toLowerCase().includes(query));
    container.innerHTML = trips.length ? trips.map(t => tripCard(data, t, true)).join("") : UI.empty("No matching trips", "Try another date or search term.");
  }
  function start() {
    bind();
    if (!location.hash) location.hash = "#/login";
    render();
  }
  return { start };
})();

window.addEventListener("DOMContentLoaded", App.start);
