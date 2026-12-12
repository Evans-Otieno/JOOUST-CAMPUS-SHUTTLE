"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const Shuttle = window.Shuttle;

    if (!Shuttle) {
        console.error("Shuttle application has not been initialized.");
        return;
    }

    const bookingForm = document.getElementById("bookingForm");
    const routeSelect = document.getElementById("bookingRoute");
    const scheduleSelect = document.getElementById("bookingSchedule");
    const seatMap = document.getElementById("seat-map");
    const selectedSeatsDisplay = document.getElementById("selectedSeats");
    const totalDisplay = document.getElementById("bookingTotal");

    const passengerName = document.getElementById("passengerName");
    const passengerEmail = document.getElementById("passengerEmail");
    const passengerPhone = document.getElementById("passengerPhone");

    const params = new URLSearchParams(window.location.search);

    let routes = [];
    let schedules = [];
    let buses = [];
    let selectedSeats = [];
    let selectedSchedule = null;
    let selectedRoute = null;

    const requestedRoute = params.get("route");
    const requestedSchedule = params.get("schedule");
    const requestedOrigin = params.get("origin");
    const requestedDestination = params.get("destination");
    const requestedDate = params.get("date");
    const requestedPassengers = Number(params.get("passengers")) || 1;

    function getRoute(routeId) {
        return routes.find(function (route) {
            return String(route.id) === String(routeId);
        });
    }

    function getBus(busId) {
        return buses.find(function (bus) {
            return String(bus.id) === String(busId);
        });
    }

    function getAvailableSchedules() {
        return schedules.filter(function (schedule) {
            if (schedule.status &&
                schedule.status.toLowerCase() !== "scheduled") {
                return false;
            }

            if (requestedSchedule &&
                String(schedule.id) !== String(requestedSchedule)) {
                return false;
            }

            if (requestedRoute) {
                const route = getRoute(schedule.routeId);

                return route &&
                    String(route.id) === String(requestedRoute);
            }

            if (requestedOrigin && requestedDestination) {
                const route = getRoute(schedule.routeId);

                return route &&
                    route.origin === requestedOrigin &&
                    route.destination === requestedDestination;
            }

            return true;
        });
    }

    function getSeatCapacity(schedule) {
        const bus = getBus(schedule.busId);

        if (bus && Number(bus.capacity) > 0) {
            return Number(bus.capacity);
        }

        if (bus && Number(bus.seats) > 0) {
            return Number(bus.seats);
        }

        return 30;
    }

    function getOccupiedSeats(scheduleId) {
        const occupied = Shuttle.getOccupiedSeats(scheduleId);

        if (Array.isArray(occupied)) {
            return occupied.map(String);
        }

        return [];
    }

    function isSeatOccupied(scheduleId, seatNumber) {
        return !Shuttle.isSeatAvailable(scheduleId, String(seatNumber));
    }

    function getFare() {
        return selectedRoute
            ? Number(selectedRoute.fare) || 0
            : 0;
    }

    function updateBookingSummary() {
        if (selectedSeatsDisplay) {
            selectedSeatsDisplay.textContent =
                selectedSeats.length > 0
                    ? selectedSeats.join(", ")
                    : "No seats selected";
        }

        if (totalDisplay) {
            const total = getFare() * selectedSeats.length;
            totalDisplay.textContent = Shuttle.formatCurrency(total);
        }
    }

    function createSeatButton(seatNumber, occupied) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "seat";
        button.textContent = seatNumber;
        button.setAttribute("aria-label", "Seat " + seatNumber);

        if (occupied) {
            button.classList.add("occupied");
            button.disabled = true;
            button.title = "Already reserved";
        }

        button.addEventListener("click", function () {
            const seat = String(seatNumber);

            if (selectedSeats.includes(seat)) {
                selectedSeats = selectedSeats.filter(function (item) {
                    return item !== seat;
                });

                button.classList.remove("selected");
            } else {
                if (selectedSeats.length >= 10) {
                    alert("You can select a maximum of 10 seats.");
                    return;
                }

                selectedSeats.push(seat);
                button.classList.add("selected");
            }

            updateBookingSummary();
        });

        return button;
    }

    function renderSeatMap(schedule) {
        if (!seatMap) {
            return;
        }

        seatMap.innerHTML = "";
        selectedSeats = [];

        const capacity = getSeatCapacity(schedule);
        const occupiedSeats = getOccupiedSeats(schedule.id);

        const legend = document.createElement("div");
        legend.className = "seat-legend";
        legend.innerHTML = `
            <span><i class="seat-legend-available"></i> Available</span>
            <span><i class="seat-legend-selected"></i> Selected</span>
            <span><i class="seat-legend-occupied"></i> Reserved</span>
        `;

        seatMap.appendChild(legend);

        const grid = document.createElement("div");
        grid.className = "seat-grid";

        for (let number = 1; number <= capacity; number++) {
            const seatNumber = String(number);

            const occupied =
                occupiedSeats.includes(seatNumber) ||
                isSeatOccupied(schedule.id, seatNumber);

            grid.appendChild(
                createSeatButton(seatNumber, occupied)
            );
        }

        seatMap.appendChild(grid);

        updateBookingSummary();
    }

    function populateRoutes() {
        if (!routeSelect) {
            return;
        }

        const uniqueRoutes = routes.filter(function (route) {
            return route.origin && route.destination;
        });

        routeSelect.innerHTML =
            '<option value="">Select a route</option>';

        uniqueRoutes.forEach(function (route) {
            const option = document.createElement("option");

            option.value = route.id;
            option.textContent =
                route.origin + " to " + route.destination;

            routeSelect.appendChild(option);
        });
    }

    function populateSchedules(routeId) {
        if (!scheduleSelect) {
            return;
        }

        scheduleSelect.innerHTML =
            '<option value="">Select a departure</option>';

        const available = schedules.filter(function (schedule) {
            return String(schedule.routeId) === String(routeId) &&
                (!schedule.status ||
                 schedule.status.toLowerCase() === "scheduled");
        });

        available.forEach(function (schedule) {
            const option = document.createElement("option");

            option.value = schedule.id;

            option.textContent =
                (schedule.date || "Date not specified") +
                " | " +
                (schedule.departureTime || "Time not specified");

            scheduleSelect.appendChild(option);
        });
    }

    function selectSchedule(scheduleId) {
        selectedSchedule = schedules.find(function (schedule) {
            return String(schedule.id) === String(scheduleId);
        });

        if (!selectedSchedule) {
            selectedRoute = null;

            if (seatMap) {
                seatMap.innerHTML = "<p>Select a departure to view seats.</p>";
            }

            selectedSeats = [];
            updateBookingSummary();
            return;
        }

        selectedRoute = getRoute(selectedSchedule.routeId);

        renderSeatMap(selectedSchedule);
    }

    function validatePassengerDetails() {
        if (!passengerName || !passengerName.value.trim()) {
            alert("Please enter the passenger's full name.");
            return false;
        }

        if (!passengerEmail ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passengerEmail.value.trim())) {
            alert("Please enter a valid email address.");
            return false;
        }

        if (!passengerPhone ||
            !/^[0-9+\s()-]{9,16}$/.test(passengerPhone.value.trim())) {
            alert("Please enter a valid phone number.");
            return false;
        }

        if (!selectedSchedule || !selectedRoute) {
            alert("Please select a route and departure.");
            return false;
        }

        if (selectedSeats.length === 0) {
            alert("Please select at least one seat.");
            return false;
        }

        for (const seat of selectedSeats) {
            if (!Shuttle.isSeatAvailable(selectedSchedule.id, seat)) {
                alert("Seat " + seat + " has already been reserved. Please choose another seat.");
                renderSeatMap(selectedSchedule);
                return false;
            }
        }

        return true;
    }

    async function submitBooking(event) {
        event.preventDefault();

        if (!validatePassengerDetails()) {
            return;
        }

        const bookingData = {
            passengerName: passengerName.value.trim(),
            passengerEmail: passengerEmail.value.trim(),
            passengerPhone: passengerPhone.value.trim(),
            routeId: selectedRoute.id,
            scheduleId: selectedSchedule.id,
            travelDate: selectedSchedule.date,
            departureTime: selectedSchedule.departureTime,
            seats: [...selectedSeats],
            numberOfPassengers: selectedSeats.length,
            farePerSeat: getFare(),
            totalFare: getFare() * selectedSeats.length,
            status: "Confirmed",
            bookingDate: new Date().toISOString()
        };

        try {
            const booking = Shuttle.createBooking(bookingData);

            if (!booking) {
                throw new Error("The reservation could not be saved.");
            }

            alert(
                "Reservation successful!\n\n" +
                "Booking reference: " +
                (booking.reference || booking.bookingReference || booking.id || "Saved") +
                "\nPlease keep this reference for future enquiries."
            );

            window.location.href = "reservations.html";

        } catch (error) {
            console.error("Booking failed:", error);

            alert(
                "Your reservation could not be completed. " +
                "Please check seat availability and try again."
            );
        }
    }

    async function initializeBooking() {
        try {
            const results = await Promise.all([
                Shuttle.getCollection("routes"),
                Shuttle.getCollection("schedules"),
                Shuttle.getCollection("buses")
            ]);

            routes = results[0];
            schedules = getAvailableSchedules();
            buses = results[2];

            populateRoutes();

            if (requestedRoute && routeSelect) {
                routeSelect.value = requestedRoute;
                populateSchedules(requestedRoute);
            } else if (requestedOrigin && requestedDestination) {
                const matchingRoute = routes.find(function (route) {
                    return route.origin === requestedOrigin &&
                        route.destination === requestedDestination;
                });

                if (matchingRoute && routeSelect) {
                    routeSelect.value = matchingRoute.id;
                    populateSchedules(matchingRoute.id);
                }
            }

            if (routeSelect && routeSelect.value) {
                populateSchedules(routeSelect.value);
            }

            if (requestedSchedule && scheduleSelect) {
                scheduleSelect.value = requestedSchedule;
                selectSchedule(requestedSchedule);
            }

            if (requestedDate && selectedSchedule &&
                selectedSchedule.date !== requestedDate) {
                alert("The selected departure does not match your requested date.");
            }

            if (requestedPassengers > 1) {
                const message = document.getElementById("passenger-count-note");

                if (message) {
                    message.textContent =
                        "You requested " + requestedPassengers +
                        " passengers. Please select the same number of seats.";
                }
            }

        } catch (error) {
            console.error("Booking page initialization failed:", error);

            if (seatMap) {
                seatMap.innerHTML =
                    "<p>Unable to load booking information. Please refresh the page.</p>";
            }
        }
    }

    if (routeSelect) {
        routeSelect.addEventListener("change", function () {
            selectedSchedule = null;
            selectedRoute = null;
            selectedSeats = [];

            populateSchedules(routeSelect.value);

            if (seatMap) {
                seatMap.innerHTML =
                    "<p>Select a departure to view available seats.</p>";
            }

            updateBookingSummary();
        });
    }

    if (scheduleSelect) {
        scheduleSelect.addEventListener("change", function () {
            selectSchedule(scheduleSelect.value);
        });
    }

    if (bookingForm) {
        bookingForm.addEventListener("submit", submitBooking);
    }

    await initializeBooking();
});
