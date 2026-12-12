"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const Shuttle = window.Shuttle;

    if (!Shuttle) {
        console.error("Shuttle application has not been initialized.");
        return;
    }

    const scheduleContainer = document.getElementById("schedule-container");
    const searchInput = document.getElementById("schedule-search");
    const dateInput = document.getElementById("schedule-date");
    const scheduleCount = document.getElementById("schedule-count");

    if (!scheduleContainer) {
        console.error("Schedule container was not found.");
        return;
    }

    let allSchedules = [];
    let allRoutes = [];
    let allBuses = [];

    function findRoute(routeId) {
        return allRoutes.find(function (route) {
            return String(route.id) === String(routeId);
        });
    }

    function findBus(busId) {
        return allBuses.find(function (bus) {
            return String(bus.id) === String(busId);
        });
    }

    function formatTime(time) {
        if (!time) {
            return "Not specified";
        }

        return Shuttle.escapeHTML(time);
    }

    function scheduleCard(schedule) {
        const route = findRoute(schedule.routeId);
        const bus = findBus(schedule.busId);

        const origin = route
            ? Shuttle.escapeHTML(route.origin)
            : "Route unavailable";

        const destination = route
            ? Shuttle.escapeHTML(route.destination)
            : "Route unavailable";

        const busName = bus
            ? Shuttle.escapeHTML(bus.name)
            : "Bus to be assigned";

        const busRegistration = bus
            ? Shuttle.escapeHTML(bus.registration)
            : "";

        const fare = route
            ? Shuttle.formatCurrency(Number(route.fare) || 0)
            : "Check fare";

        const scheduleId = encodeURIComponent(schedule.id || "");
        const date = Shuttle.escapeHTML(schedule.date || "Date not specified");

        return `
            <article class="schedule-card">
                <div class="schedule-card-header">
                    <span class="route-label">SHUTTLE DEPARTURE</span>
                    <span class="schedule-status">
                        ${Shuttle.escapeHTML(schedule.status || "Scheduled")}
                    </span>
                </div>

                <h3>${origin} to ${destination}</h3>

                <div class="schedule-times">
                    <div>
                        <strong>${formatTime(schedule.departureTime)}</strong>
                        <small>Departure</small>
                    </div>

                    <span class="schedule-arrow">→</span>

                    <div>
                        <strong>${formatTime(schedule.arrivalTime)}</strong>
                        <small>Arrival</small>
                    </div>
                </div>

                <div class="schedule-information">
                    <p><strong>Date:</strong> ${date}</p>
                    <p><strong>Vehicle:</strong> ${busName}</p>
                    <p><strong>Registration:</strong> ${busRegistration || "Not assigned"}</p>
                    <p><strong>Available seats:</strong>
                        ${Number(schedule.availableSeats) || 0}
                    </p>
                    <p><strong>Fare:</strong> ${fare}</p>
                </div>

                <a
                    href="booking.html?schedule=${scheduleId}"
                    class="btn btn-primary"
                >
                    Reserve a Seat
                </a>
            </article>
        `;
    }

    function displaySchedules(scheduleList) {
        if (scheduleList.length === 0) {
            scheduleContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No schedules found</h3>
                    <p>Try another date or search term.</p>
                </div>
            `;

            if (scheduleCount) {
                scheduleCount.textContent = "0 schedules available";
            }

            return;
        }

        scheduleContainer.innerHTML = scheduleList
            .map(scheduleCard)
            .join("");

        if (scheduleCount) {
            scheduleCount.textContent =
                `${scheduleList.length} schedule${scheduleList.length === 1 ? "" : "s"} available`;
        }
    }

    function filterSchedules() {
        const searchTerm = searchInput
            ? searchInput.value.toLowerCase().trim()
            : "";

        const selectedDate = dateInput ? dateInput.value : "";

        const filtered = allSchedules.filter(function (schedule) {
            const route = findRoute(schedule.routeId);
            const bus = findBus(schedule.busId);

            const searchableText = [
                route ? route.origin : "",
                route ? route.destination : "",
                bus ? bus.name : "",
                bus ? bus.registration : "",
                schedule.departureTime,
                schedule.arrivalTime
            ].join(" ").toLowerCase();

            const matchesSearch =
                !searchTerm || searchableText.includes(searchTerm);

            const matchesDate =
                !selectedDate || schedule.date === selectedDate;

            return matchesSearch && matchesDate;
        });

        displaySchedules(filtered);
    }

    async function loadSchedules() {
        scheduleContainer.innerHTML = `
            <div class="loading-state">
                Loading shuttle schedules...
            </div>
        `;

        try {
            const results = await Promise.all([
                Shuttle.getCollection("schedules"),
                Shuttle.getCollection("routes"),
                Shuttle.getCollection("buses")
            ]);

            allSchedules = results[0];
            allRoutes = results[1];
            allBuses = results[2];

            displaySchedules(allSchedules);

        } catch (error) {
            console.error("Schedule loading failed:", error);

            scheduleContainer.innerHTML = `
                <div class="error-state">
                    <h3>Unable to load schedules</h3>
                    <p>Please refresh the page and try again.</p>
                </div>
            `;
        }
    }

    if (searchInput) {
        searchInput.addEventListener("input", filterSchedules);
    }

    if (dateInput) {
        dateInput.addEventListener("change", filterSchedules);
    }

    await loadSchedules();
});
