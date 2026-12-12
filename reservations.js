document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("reservationSearchForm");
    const referenceInput = document.getElementById("bookingReference");
    const resultContainer = document.getElementById("reservation-result");

    if (!form || !referenceInput || !resultContainer) {
        console.error("Reservation page elements are missing.");
        return;
    }

    let currentReference = "";

    function escape(value) {
        return Shuttle.escapeHTML(String(value ?? ""));
    }

    async function getRoute(routeId) {
        const routes = await Shuttle.getCollection("routes");
        return routes.find(route => String(route.id) === String(routeId));
    }

    function showMessage(message, type = "info") {
        resultContainer.innerHTML = `
            <div class="notice notice-${type}">
                ${escape(message)}
            </div>
        `;
    }

    async function searchReservation(reference) {
        const cleanReference = String(reference || "").trim();

        if (!cleanReference) {
            showMessage("Enter your booking reference to find your reservation.", "warning");
            return;
        }

        currentReference = cleanReference;
        showMessage("Searching for your reservation...");

        try {
            const booking = Shuttle.findBooking(cleanReference);

            if (!booking) {
                showMessage(
                    "No reservation was found. Check your booking reference and try again.",
                    "warning"
                );
                return;
            }

            const route = await getRoute(booking.routeId);

            const routeName = route
                ? `${route.origin} → ${route.destination}`
                : "Route information unavailable";

            const seats = Array.isArray(booking.seats)
                ? booking.seats.join(", ")
                : "Not recorded";

            const status = booking.status || "Unknown";
            const isCancelled = status.toLowerCase() === "cancelled";

            resultContainer.innerHTML = `
                <article class="reservation-card">
                    <div class="reservation-card-header">
                        <div>
                            <span class="eyebrow">BOOKING REFERENCE</span>
                            <h2>${escape(booking.reference)}</h2>
                        </div>
                        <span class="status-badge ${isCancelled ? "status-cancelled" : "status-confirmed"}">
                            ${escape(status)}
                        </span>
                    </div>

                    <div class="reservation-details">
                        <div class="detail-item">
                            <span>Passenger</span>
                            <strong>${escape(booking.passengerName)}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Email</span>
                            <strong>${escape(booking.passengerEmail)}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Phone</span>
                            <strong>${escape(booking.passengerPhone)}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Route</span>
                            <strong>${escape(routeName)}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Travel date</span>
                            <strong>${escape(Shuttle.formatDate(booking.travelDate))}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Departure time</span>
                            <strong>${escape(booking.departureTime || "Not specified")}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Selected seats</span>
                            <strong>${escape(seats)}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Passengers</span>
                            <strong>${escape(booking.numberOfPassengers ?? booking.seats?.length ?? 0)}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Fare per seat</span>
                            <strong>${escape(Shuttle.formatCurrency(booking.farePerSeat || 0))}</strong>
                        </div>

                        <div class="detail-item">
                            <span>Total fare</span>
                            <strong>${escape(Shuttle.formatCurrency(booking.totalFare || 0))}</strong>
                        </div>
                    </div>

                    <div class="reservation-actions">
                        ${
                            isCancelled
                                ? `<p class="notice notice-warning">This reservation has been cancelled.</p>`
                                : `<button type="button" class="btn btn-danger" id="cancelReservation">
                                    Cancel Reservation
                                   </button>`
                        }
                    </div>
                </article>
            `;

            const cancelButton = document.getElementById("cancelReservation");

            if (cancelButton) {
                cancelButton.addEventListener("click", cancelCurrentReservation);
            }

        } catch (error) {
            console.error("Reservation search failed:", error);
            showMessage("Something went wrong while retrieving your reservation. Please try again.", "error");
        }
    }

    function cancelCurrentReservation() {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this reservation?"
        );

        if (!confirmed) return;

        try {
            const updatedBooking = Shuttle.cancelBooking(currentReference);

            if (!updatedBooking) {
                showMessage("The reservation could not be cancelled. Please search again.", "error");
                return;
            }

            searchReservation(currentReference);
        } catch (error) {
            console.error("Reservation cancellation failed:", error);
            showMessage("Unable to cancel this reservation. Please try again.", "error");
        }
    }

    form.addEventListener("submit", event => {
        event.preventDefault();
        searchReservation(referenceInput.value);
    });

    const params = new URLSearchParams(window.location.search);
    const referenceFromUrl = params.get("reference");

    if (referenceFromUrl) {
        referenceInput.value = referenceFromUrl;
        searchReservation(referenceFromUrl);
    }
});
