"use strict";

const Auth = (() => {
  function render() {
    const registering = location.hash === "#/register";
    if (registering) {
      UI.app.innerHTML = `<main class="auth-layout"><section class="auth-intro"><a class="brand light-brand" href="#/login"><span class="brand-mark">C</span><span>Campus<span class="brand-accent">Ride</span><small>TRANSPORT SYSTEM</small></span></a><div class="intro-copy"><span class="eyebrow">JOIN CAMPUSRIDE</span><h1>Start your campus journey,<br><em>the smarter way.</em></h1><p>Create an account to access university transport services.</p><div class="intro-points"><span>✓ Reserve campus bus seats</span><span>✓ Track your assigned journeys</span><span>✓ Receive transport notifications</span></div></div><div class="intro-footer">Campus Bus Tracking & Seat Reservation System</div></section><section class="auth-panel"><div class="auth-box"><span class="eyebrow">NEW ACCOUNT</span><h2>Create your account</h2><p class="muted">Register as a student or driver.</p><form data-form="register" class="auth-form"><label class="field"><span>Full name</span><input name="name" type="text" placeholder="Your full name" minlength="3" required></label><label class="field"><span>Email address</span><input name="email" type="email" placeholder="name@university.edu" required></label><label class="field"><span>Account type</span><select name="role" required><option value="student">Student</option><option value="driver">Driver</option></select></label><label class="field"><span>Roll number (students) / Phone (drivers)</span><input name="reference" type="text" placeholder="Optional"></label><label class="field"><span>Password</span><input name="password" type="password" minlength="6" placeholder="At least 6 characters" required></label><label class="field"><span>Confirm password</span><input name="confirmPassword" type="password" minlength="6" placeholder="Re-enter password" required></label><button class="btn primary full-width" type="submit">Create account <span>→</span></button></form><p class="auth-switch">Already have an account? <a href="#/login">Sign in</a></p><p class="security-note">Admin accounts are created by the transport administrator, not through public registration.</p></div></section></main>`;
      return;
    }
    UI.app.innerHTML = `<main class="auth-layout"><section class="auth-intro"><a class="brand light-brand" href="#/"><span class="brand-mark">C</span><span>Campus<span class="brand-accent">Ride</span><small>TRANSPORT SYSTEM</small></span></a><div class="intro-copy"><span class="eyebrow">SMART UNIVERSITY MOBILITY</span><h1>Your campus journey,<br><em>made simpler.</em></h1><p>Track university buses, reserve your seat and stay updated throughout your journey.</p><div class="intro-points"><span>✓ Real-time trip status</span><span>✓ Simple seat reservations</span><span>✓ Timely service notifications</span></div></div><div class="intro-footer">Campus Bus Tracking & Seat Reservation System</div></section><section class="auth-panel"><div class="auth-box"><span class="eyebrow">WELCOME BACK</span><h2>Sign in to CampusRide</h2><p class="muted">Use your university account to continue.</p><form data-form="login" class="auth-form"><label class="field"><span>Email address</span><input name="email" type="email" placeholder="name@university.edu" required></label><label class="field"><span>Password</span><input name="password" type="password" placeholder="Enter your password" required></label><button class="btn primary full-width" type="submit">Sign in <span>→</span></button></form><p class="auth-switch">New to CampusRide? <a href="#/register">Create an account</a></p><div class="demo-box"><strong>Demo accounts</strong><p>All demo passwords: <b>123456</b></p><div class="demo-accounts"><button data-action="demo-login" data-id="student@campus.edu">Student</button><button data-action="demo-login" data-id="driver@campus.edu">Driver</button><button data-action="demo-login" data-id="admin@campus.edu">Admin</button></div></div><p class="security-note">Academic demo: authentication is simulated in browser storage. Do not use real passwords.</p></div></section></main>`;
  }
  function login(email, password) {
    const user = Store.read().users.find(item => item.email.toLowerCase() === email.toLowerCase() && item.password === password);
    if (!user) throw new Error("Email or password is incorrect.");
    Store.setSession(user);
    return user;
  }
  function register(details) {
    const name = details.name.trim();
    const email = details.email.trim().toLowerCase();
    if (name.length < 3) throw new Error("Please enter your full name.");
    if (!email) throw new Error("Please enter a valid email address.");
    if (!/^(student|driver)$/.test(details.role)) throw new Error("Choose a valid account type.");
    if (details.password.length < 6) throw new Error("Password must contain at least 6 characters.");
    if (details.password !== details.confirmPassword) throw new Error("Passwords do not match.");
    let created;
    Store.update(data => {
      if (data.users.some(user => user.email.toLowerCase() === email)) throw new Error("An account with this email already exists.");
      const prefix = details.role === "student" ? "STU" : "DRV";
      created = { id: Store.id(prefix), name, email, password: details.password, role: details.role };
      if (details.role === "student") created.rollNo = details.reference.trim();
      else created.phone = details.reference.trim();
      data.users.push(created);
    });
    Store.setSession(created);
    return created;
  }
  function logout() { Store.clearSession(); location.hash = "#/login"; render(); }
  return { render, login, register, logout };
})();
