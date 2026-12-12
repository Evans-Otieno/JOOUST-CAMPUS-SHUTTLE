"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const Shuttle = window.Shuttle;

    if (!Shuttle) {
        console.error("Shuttle application has not been initialized.");
        return;
    }

    const searchForm = document.getElementById("quickSearchForm");
    const originSelect = document.getElementById("origin");
    const destinationSelect = document.getElementById("destination");
    const travelDateInput = document.getElementById("travelDate");
    const passengersInput = document.getElementById("passengers");

    if (!searchForm || !originSelect || !destinationSelect) {
        return;
    }

    let routes = [];

    function getLocations(routeList) {
        const locations = new Set();

        routeList.forEach(function (route) {
            if (route.origin) {
                locations.add(route.origin.trim());
            }

            if (route.destination) {
                locations.add(route.destination.trim());
            }
        });

        return Array.from(locations).sort();
    }

    function populateLocations(select, locations, placeholder) {
        const previousValue = select.value;

        select.innerHTML = "";

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = placeholder;
        select.appendChild(defaultOption);

        locations.forEach(function (location) {
            const option = document.createElement("option");
            option.value = location;
            option.textContent = location;
            select.appendChild(option);
        });

        if (locations.includes(previousValue)) {
            select.value = previousValue;
        }
    }

    async function loadHomepageRoutes() {
        try {
            routes = await Shuttle.getCollection("routes");

            const locations = getLocations(routes);

            populateLocations(
                originSelect,
                locations,
                "Select departure"
            );

            populateLocations(
                destinationSelect,
                locations,
                "Select destination"
            );

        } catch (error) {
            console.error("Unable to load routes:", error);

            searchForm.insertAdjacentHTML(
                "beforeend",
                '<p class="form-error">Routes could not be loaded. Please refresh the page.</p>'
            );
        }
    }

    function validateSearch() {
        const origin = originSelect.value.trim();
        const destination = destinationSelect.value.trim();
        const travelDate = travelDateInput
            ? travelDateInput.value
            : "";

        const passengers = passengersInput
            ? Number(passengersInput.value)
            : 1;

        if (!origin || !destination) {
            alert("Please select your departure and destination.");
            return false;
        }

        if (origin === destination) {
            alert("Departure and destination cannot be the same.");
            return false;
        }

        if (travelDateInput && !Shuttle.isValidDate(travelDate)) {
            alert("Please select a valid travel date.");
            return false;
        }

        if (!Number.isInteger(passengers) || passengers < 1 || passengers > 10) {
            alert("Please select between 1 and 10 passengers.");
            return false;
        }

        const matchingRoute = Shuttle.findRoute(
            routes,
            origin,
            destination
        );

        if (!matchingRoute) {
            alert(
                "No direct route was found for your selected locations. Please choose another route."
            );
            return false;
        }

        return true;
    }

    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!validateSearch()) {
            return;
        }

        const searchDetails = {
            origin: originSelect.value,
            destination: destinationSelect.value,
            date: travelDateInput ? travelDateInput.value : "",
            passengers: passengersInput
                ? passengersInput.value
                : "1"
        };

        const query = new URLSearchParams(searchDetails);

        window.location.href = "booking.html?" + query.toString();
    });

    await loadHomepageRoutes();
});
