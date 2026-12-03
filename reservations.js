"use strict";

const Reservations = (() => {
  function getCapacity(data, trip) { return data.buses.find(b => b.id === trip.busId)?.capacity || 0; }
  function confirmed(data, tripId) { return data.reservations.filter(r => r.tripId === tripId && r.status === "Confirmed"); }
  function available(data, trip) { return Math.max(0, getCapacity(data, trip) - confirmed(data, trip.id).length); }
  function notify(data, userId, title, message) {
    data.notifications.unshift({ id: Store.id("NTF"), userId, title, message, createdAt: Date.now(), read: false });
  }
  function refreshQueue(data, tripId) {
    data.waitlist.filter(w => w.tripId === tripId && w.status === "Waiting")
      .sort((a, b) => a.createdAt - b.createdAt)
      .forEach((entry, index) => { entry.position = index + 1; });
  }
  function reserve(student, tripId) {
    return Store.update(data => {
      const trip = data.trips.find(t => t.id === tripId);
      if (!trip || trip.status !== "Scheduled") throw new Error("Only scheduled trips are open for reservation.");
      if (new Date(`${trip.date}T${trip.departure}:00`).getTime() <= Date.now()) throw new Error("The departure time has passed.");
      if (data.reservations.some(r => r.studentId === student.id && r.tripId === tripId && r.status === "Confirmed")) throw new Error("You already have a confirmed seat on this trip.");
      if (data.waitlist.some(w => w.studentId === student.id && w.tripId === tripId && w.status === "Waiting")) throw new Error("You are already on this trip's waitlist.");
      const free = available(data, trip);
      if (free > 0) {
        const seatNo = Array.from({ length: getCapacity(data, trip) }, (_, i) => i + 1).find(n => !confirmed(data, tripId).some(r => r.seatNo === n));
        data.reservations.push({ id: Store.id("RES"), studentId: student.id, tripId, seatNo, status: "Confirmed", createdAt: Date.now() });
        notify(data, student.id, "Seat confirmed", `Your seat ${seatNo} is confirmed for ${tripId}.`);
        return "Your seat has been confirmed.";
      }
      data.waitlist.push({ id: Store.id("WAIT"), studentId: student.id, tripId, status: "Waiting", createdAt: Date.now(), position: data.waitlist.filter(w => w.tripId === tripId && w.status === "Waiting").length + 1 });
      refreshQueue(data, tripId);
      notify(data, student.id, "Added to waitlist", `The trip is full. You have been added to the waitlist for ${tripId}.`);
      return "The bus is full. You have been added to the waitlist.";
    });
  }
  function cancel(student, reservationId) {
    return Store.update(data => {
      const reservation = data.reservations.find(r => r.id === reservationId && r.studentId === student.id && r.status === "Confirmed");
      if (!reservation) throw new Error("Confirmed reservation not found.");
      const trip = data.trips.find(t => t.id === reservation.tripId);
      const departure = new Date(`${trip.date}T${trip.departure}:00`);
      if (departure.getTime() - Date.now() < 30 * 60 * 1000) throw new Error("Cancellation closes 30 minutes before departure.");
      reservation.status = "Cancelled";
      reservation.cancelledAt = Date.now();
      notify(data, student.id, "Reservation cancelled", `Your reservation for ${trip.id} has been cancelled.`);
      // Promote the oldest eligible waitlist entry so allocation remains first-come-first-served.
      const next = data.waitlist.filter(w => w.tripId === trip.id && w.status === "Waiting").sort((a, b) => a.createdAt - b.createdAt)[0];
      if (next) {
        const seatNo = reservation.seatNo;
        reservation.seatNo = null;
        data.reservations.push({ id: Store.id("RES"), studentId: next.studentId, tripId: trip.id, seatNo, status: "Confirmed", createdAt: Date.now(), promotedFromWaitlist: true });
        next.status = "Promoted";
        next.promotedAt = Date.now();
        notify(data, next.studentId, "Waitlist seat confirmed", `A seat is now available on ${trip.id}. Your seat ${seatNo} is confirmed.`);
      }
      refreshQueue(data, trip.id);
      return next ? "Reservation cancelled. The first eligible waitlisted student received the seat." : "Reservation cancelled successfully.";
    });
  }
  return { available, confirmed, reserve, cancel, notify };
})();
