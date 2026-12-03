"use strict";

const UI = (() => {
  const app = document.querySelector("#app");
  let toastTimer;
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const money = value => "PKR " + Number(value || 0).toLocaleString("en-PK");
  const date = value => new Date(value + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const time = value => value ? new Date(value).toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" }) : "—";
  const toast = message => {
    const el = document.querySelector("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  };
  const button = (label, action, id = "", style = "primary", disabled = false) => `<button class="btn ${style}" type="button" data-action="${escapeHTML(action)}" data-id="${escapeHTML(id)}" ${disabled ? "disabled" : ""}>${escapeHTML(label)}</button>`;
  const link = (label, page, style = "") => `<a class="nav-link ${style}" href="#/${escapeHTML(page)}">${escapeHTML(label)}</a>`;
  const badge = status => `<span class="status status-${escapeHTML(String(status).toLowerCase().replace(/[^a-z]+/g, "-"))}">${escapeHTML(status)}</span>`;
  const field = (name, label, type = "text", value = "", required = true, extra = "") => `<label class="field"><span>${escapeHTML(label)}</span><input name="${escapeHTML(name)}" type="${escapeHTML(type)}" value="${escapeHTML(value)}" ${required ? "required" : ""} ${extra}></label>`;
  const select = (name, label, options, required = true) => `<label class="field"><span>${escapeHTML(label)}</span><select name="${escapeHTML(name)}" ${required ? "required" : ""}>${options.map(o => `<option value="${escapeHTML(o.value)}">${escapeHTML(o.label)}</option>`).join("")}</select></label>`;
  const form = (name, contents, submit, note = "") => `<form class="form-grid" data-form="${escapeHTML(name)}">${contents}<div class="form-actions"><button class="btn primary" type="submit">${escapeHTML(submit)}</button>${note ? `<span class="muted small">${escapeHTML(note)}</span>` : ""}</div></form>`;
  const empty = (title, detail) => `<div class="empty-state"><div class="empty-icon">⌁</div><h3>${escapeHTML(title)}</h3><p>${escapeHTML(detail)}</p></div>`;
  const card = (title, value, detail, icon = "•") => `<article class="stat-card"><span class="stat-icon">${icon}</span><div><p>${escapeHTML(title)}</p><strong>${escapeHTML(value)}</strong><small>${escapeHTML(detail)}</small></div></article>`;
  const row = (title, detail, right = "") => `<div class="data-row"><div><strong>${escapeHTML(title)}</strong><p>${escapeHTML(detail)}</p></div>${right}</div>`;
  function shell(user, active, content) {
    const nav = user.role === "student"
      ? [["dashboard", "Overview", "⌂"], ["trips", "Find a Trip", "▤"], ["reservations", "My Reservations", "▣"], ["tracking", "Track Bus", "⌖"], ["notifications", "Notifications", "♧"]]
      : user.role === "driver"
        ? [["dashboard", "Overview", "⌂"], ["mytrips", "Assigned Trips", "▤"], ["tracking", "Trip Location", "⌖"], ["notifications", "Notifications", "♧"]]
        : [["dashboard", "Overview", "⌂"], ["routes", "Routes & Stops", "⌖"], ["buses", "Buses", "▣"], ["schedules", "Schedules", "◷"], ["users", "Users & Drivers", "♙"], ["reports", "Reports", "▥"], ["notifications", "Notifications", "♧"]];
    app.innerHTML = `<div class="app-shell"><aside class="sidebar"><a class="brand" href="#/dashboard"><span class="brand-mark">C</span><span>Campus<span class="brand-accent">Ride</span><small>TRANSPORT SYSTEM</small></span></a><div class="profile-mini"><div class="avatar">${escapeHTML(user.name.split(" ").map(x => x[0]).slice(0, 2).join(""))}</div><div><strong>${escapeHTML(user.name)}</strong><small>${escapeHTML(user.role === "admin" ? "Transport Admin" : user.role[0].toUpperCase() + user.role.slice(1))}</small></div></div><p class="nav-caption">WORKSPACE</p><nav>${nav.map(([page, label, icon]) => `<a class="side-link ${active === page ? "active" : ""}" href="#/${page}"><span>${icon}</span>${label}</a>`).join("")}</nav><div class="sidebar-bottom"><div class="help-card"><strong>Need assistance?</strong><p>Contact the university transport office.</p></div><button class="side-link signout" data-action="logout"><span>↪</span>Sign out</button></div></aside><main id="main" class="main-area"><header class="topbar"><div><span class="eyebrow">UNIVERSITY TRANSPORT</span><h1>${escapeHTML(pageTitle(active))}</h1></div><div class="top-actions"><span class="today-label">${date(Store.today())}</span><button class="icon-button" data-action="notifications" aria-label="Open notifications">♧</button><div class="avatar small-avatar">${escapeHTML(user.name.split(" ").map(x => x[0]).slice(0, 2).join(""))}</div><button class="btn outline header-signout" data-action="logout" type="button">↪ Sign out</button></div></header><section class="page-content">${content}</section><footer class="footer">CampusRide · Academic demonstration · Data stored in this browser</footer></main></div>`;
  }
  function pageTitle(page) { return ({ dashboard: "Dashboard", trips: "Find a Trip", reservations: "My Reservations", tracking: "Live Bus Tracking", mytrips: "Assigned Trips", routes: "Routes & Stops", buses: "Bus Management", schedules: "Trip Schedules", users: "Users & Drivers", reports: "Transport Reports", notifications: "Notifications" })[page] || "CampusRide"; }
  return { app, escapeHTML, money, date, time, toast, button, link, badge, field, select, form, empty, card, row, shell };
})();
