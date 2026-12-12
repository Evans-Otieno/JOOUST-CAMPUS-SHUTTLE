"use strict";

document.addEventListener("DOMContentLoaded", function () {
    const Shuttle = window.Shuttle;

    if (!Shuttle) {
        console.error("Shuttle application has not been initialized.");
        return;
    }

    const searchForm = document.getElementById("reservationSearchForm");
    const referenceInput = document.getElementById("bookingReference");
    const resultContainer = document.getElementById("reservation-result");

    if (!searchForm || !referenceInput || !resultContainer) {
        console.error("Reservation page elements were not found.");
        return;
    }

    function safe(value) {
        return Shuttle.escapeHTML(
            value === undefined || value === null
                ? ""
                : String(value)
        );
    }

    function getReference(booking) {
        return booking.reference ||
            booking.bookingReference ||
            booking.id ||
            "";
    }

    function getPassengerName(booking) {
        return booking.passengerName ||
            booking.customerName ||
            booking.name ||
            "Not provided";
    }

    function getSeats(booking) {
        if (Array.isArray(booking.seats)) {
            return booking.seats.join(", ");
        }

        return booking.seatNumber || "Not specified";
    }

    function getRouteDetails(booking) {
        const routes = Shuttle.getCollection("routes");

        if (!Array.isArray(routes)) {
            return null;
        }

        return routes.find(function (route) {
            return String(route.id) === String(booking.routeId);
        });
    }

    function renderReservation(booking) {
        const route = getRouteDetails(booking);

        const origin = route
            ? route.origin
            : booking.origin || "Not available";

        const destination = route
            ? route.destination
            : booking.destination || "Not available";

        const status = booking.status || "Confirmed";

        const total = Number(
            booking.totalFare !== undefined
                ? booking.totalFare
                : booking.totalAmount || 0
        );

        const reference = getReference(booking);

        resultContainer.innerHTML = `
            <article class="reservation-card">
                <div class="reservation-header">
                    <div>
                        <span class="route-label">BOOKING REFERENCE</span>
                        <h2>${safe(reference)}</h2>
                    </div>

                    <span class="reservation-status">
                        ${safe(status)}
                    </span>
                </div>

                <div class="reservation-details">
                    <h3>Passenger Information</h3>

                    <p>
                        <strong>Passenger:</strong>
                        ${safe(getPassengerName(booking))}
                    </p>

                    <p>
                        <strong>Email:</strong>
                        ${safe(booking.passengerEmail || "Not provided")}
                    </p>

                    <p>
                        <strong>Phone:</strong>
                        ${safe(booking.passengerPhone || "Not provided")}
                    </p>

                    <h3>Journey Information</h3>

                    <p>
                        <strong>From:</strong>
                        ${safe(origin)}
                    </p>

                    <p>
                        <strong>To:</strong>
                        ${safe(destination)}
                    </p>

                    <p>
                        <strong>Travel date:</strong>
                        ${safe(booking.travelDate || booking.date || "Not specified")}
                    </p>

                    <p>
                        <strong>Departure:</strong>
                        ${safe(booking.departureTime || "Not specified")}
                    </p>

                    <p>
                        <strong>Seats:</strong>
                        ${safe(getSeats(booking))}
                    </p>

                    <p>
                        <strong>Passengers:</strong>
                        ${safe(booking.numberOfPassengers || booking.seats?.length || 1)}
                    </p>

                    <p>
                        <strong>Total fare:</strong>
                        ${safe(Shuttle.formatCurrency(total))}
                    </p>
                </div>

                <div class="reservation-actions">
                    ${
                        status.toLowerCase() === "cancelled"
                            ? '<p class="notice">This reservation has been cancelled.</p>'
                            : `<button
                                type="button"
                                class="btn btn-danger"
                                id="cancelReservation"
                            >
                                Cancel Reservation
                            </button>`
                    }
                </div>
            </article>
        `;

        const cancelButton = document.getElementById("cancelReservation");

        if (cancelButton) {
            cancelButton.addEventListener("click", function () {
                cancelReservation(reference);
            });
        }
    }

    function searchReservation(reference) {
        const booking = Shuttle.findBooking(reference);

        if (!booking) {
            resultContainer.innerHTML = `
                <div class="empty-state">
                    <h3>Reservation not found</h3>
                    <p>
                        Check your booking reference and try again.
                    </p>
                </div>
            `;

            return;
        }

        renderReservation(booking);
    }

    function cancelReservation(reference) {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this reservation?"
        );

        if (!confirmed) {
            return;
        }

        try {
            const result = Shuttle.cancelBooking(reference);

            if (!result) {
                alert("The reservation could not be cancelled.");
                return;
            }

            alert("Your reservation has been cancelled successfully.");

            searchReservation(reference);

        } catch (error) {
            console.error("Reservation cancellation failed:", error);

            alert(
                "Unable to cancel this reservation. Please try again."
            );
        }
    }

    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const reference = referenceInput.value.trim();

        if (!reference) {
            alert("Please enter your booking reference.");
            referenceInput.focus();
            return;
        }

        searchReservation(reference);
    });

    const queryReference =
        new URLSearchParams(window.location.search).get("reference");

    if (queryReference) {
        referenceInput.value = queryReference;
        searchReservation(queryReference);
    }
});
