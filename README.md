# CampusRide — Campus Bus Tracking & Seat Reservation System

A responsive, browser-based academic demonstration of the Campus Bus Tracking & Seat Reservation System described in the project's SRS. It uses HTML, external CSS and modular JavaScript. Application data is stored in the browser's Local Storage.

## Run the project

1. Download or clone this repository.
2. Open `index.html` in a modern browser. For the best development experience, use VS Code Live Server.
3. Sign in with one of the demo accounts below.

## Demo accounts

All demo accounts use password `123456`.

| Role | Email |
|---|---|
| Student | `student@campus.edu` |
| Student (second account) | `hamza@campus.edu` |
| Student (third account) | `ali@campus.edu` |
| Driver | `driver@campus.edu` |
| Driver (second account) | `usman.driver@campus.edu` |
| Transport Admin | `admin@campus.edu` |

## Main features

- Role-based Student, Driver and Transport Admin dashboards.
- Student trip search, seat reservation, cancellation and first-come-first-served waitlist.
- Automatic waitlist promotion when a confirmed reservation is cancelled in time.
- 30-minute pre-departure cancellation cutoff.
- Driver trip status updates: Started, Delayed, Breakdown and Completed.
- Five-second simulated GPS position updates, route-stop display and estimated arrival information.
- Admin route and stop management, bus registration and updates, driver management, and trip scheduling.
- Reservation/trip notifications and CSV ridership/occupancy report export.
- Responsive layout for desktop and mobile.

## Project structure

```text
CampusRide/
├── index.html
├── styles.css
├── README.md
└── js/
    ├── app.js
    ├── admin.js
    ├── auth.js
    ├── reservations.js
    ├── storage.js
    ├── tracking.js
    └── ui.js
```

## Important academic-demo limitations

- GPS tracking is simulated in the browser. Genuine live tracking requires a GPS-enabled bus device, location permission, network connectivity and a server/API. The interface labels the feed as simulated so it is not misrepresented as real GPS.
- Authentication and demo passwords are stored client-side for demonstration only. This is not production-grade security. A real deployment needs a backend, secure password hashing, authorization on the server and a database.
- Browser Local Storage is local to the browser/device. Different users or devices do not share records automatically.
- Map display is a schematic route illustration, not a live map-provider integration.
- Notifications are in-app notifications, not SMS or email delivery.

## Reset demo data

Open the browser developer console and run:

```js
localStorage.removeItem("campusride-data-v1");
sessionStorage.removeItem("campusride-session-v1");
location.reload();
```

## Suggested verification checklist

1. Sign in with each of the three roles and confirm the correct dashboard appears.
2. Reserve a seat on `TRIP-501` as a student and verify the reservation appears in My Reservations.
3. Sign in as another student and reserve a seat on `TRIP-503` until its two-seat capacity is full; use the third student account to join its waitlist.
4. Cancel a confirmed reservation more than 30 minutes before departure and verify that the first waiting student is promoted.
5. Attempt cancellation within 30 minutes of departure and verify that the system blocks it.
6. As a driver, start an assigned trip, mark it delayed, report a breakdown and complete it; verify that the status changes and students receive notifications.
7. Open Track Bus for an active trip and verify that the simulated location refreshes every five seconds.
8. As admin, add/update/delete a route, add/update/remove a bus, add/update/remove a driver, and create/cancel a trip.
9. Verify that the system prevents deleting routes, buses or drivers used by active/scheduled trips.
10. Download the CSV report and check that trip occupancy and waitlist counts are included.

Record Actual Result and Pass/Fail only after executing each test on the application, as required by the course project guidelines.


## New user registration and sign out

Visitors can select **Create an account** on the sign-in screen and register as a Student or Driver. The form checks required fields, email uniqueness, password length, and password confirmation. New accounts are saved in browser Local Storage and signed in immediately. Admin registration is intentionally restricted; administrator accounts should be created by the transport administrator.

A **Sign out** button is available in the sidebar and the top navigation for Student, Driver, and Admin accounts. Signing out clears the active browser session without deleting saved account or project data.

Note: This is a frontend academic demonstration. Passwords are stored in browser Local Storage and this is not suitable for production authentication.
