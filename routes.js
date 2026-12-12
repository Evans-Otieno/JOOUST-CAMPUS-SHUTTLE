"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const Shuttle = window.Shuttle;

    if (!Shuttle) {
        console.error("Shuttle application has not been initialized.");
        return;
    }

    const routeContainer = document.getElementById("routes-container");
    const searchInput = document.getElementById("route-search");
    const routeCount = document.getElementById("route-count");

    if (!routeContainer) {
        console.error("Routes container was not found.");
        return;
    }

    let allRoutes = [];

    function routeCard(route) {
        const origin = Shuttle.escapeHTML(route.origin || "Not specified");
        const destination = Shuttle.escapeHTML(
            route.destination || "Not specified"
        );

        const description = Shuttle.escapeHTML(
            route.description || "Convenient campus shuttle transport."
        );

        const fare = Shuttle.formatCurrency(Number(route.fare) || 0);
        const duration = Shuttle.escapeHTML(
            route.duration || "Check schedule"
        );

        const routeId = encodeURIComponent(route.id || "");

        return `
            <article class="route-card">
                <div class="route-card-content">
                    <span class="route-label">CAMPUS SHUTTLE ROUTE</span>

                    <h3>${origin} to ${destination}</h3>

                    <p>${description}</p>

                    <div class="route-details">
                        <span>
                            <strong>Fare:</strong> ${fare}
                        </span>

                        <span>
                            <strong>Duration:</strong> ${duration}
                        </span>
                    </div>

                    <a
                        href="booking.html?route=${routeId}"
                        class="btn btn-primary"
                    >
                        Book This Route
                    </a>
                </div>
            </article>
        `;
    }

    function displayRoutes(routeList) {
        if (routeList.length === 0) {
            routeContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No routes found</h3>
                    <p>Try another search or check again later.</p>
                </div>
            `;

            if (routeCount) {
                routeCount.textContent = "0 routes available";
            }

            return;
        }

        routeContainer.innerHTML = routeList
            .map(routeCard)
            .join("");

        if (routeCount) {
            routeCount.textContent =
                `${routeList.length} route${routeList.length === 1 ? "" : "s"} available`;
        }
    }

    function filterRoutes(searchTerm) {
        const term = searchTerm.toLowerCase().trim();

        if (!term) {
            displayRoutes(allRoutes);
            return;
        }

        const filtered = allRoutes.filter(function (route) {
            const searchableText = [
                route.origin,
                route.destination,
                route.description,
                route.duration
            ].join(" ").toLowerCase();

            return searchableText.includes(term);
        });

        displayRoutes(filtered);
    }

    async function loadRoutes() {
        routeContainer.innerHTML = `
            <div class="loading-state">
                Loading available shuttle routes...
            </div>
        `;

        try {
            allRoutes = await Shuttle.getCollection("routes");

            displayRoutes(allRoutes);

        } catch (error) {
            console.error("Route loading failed:", error);

            routeContainer.innerHTML = `
                <div class="error-state">
                    <h3>Unable to load routes</h3>
                    <p>Please refresh the page and try again.</p>
                </div>
            `;
        }
    }

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            filterRoutes(searchInput.value);
        });
    }

    await loadRoutes();
});
