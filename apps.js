/* =========================================================
   JOOUST CAMPUS SHUTTLE RESERVATION SYSTEM
   GROUP 9 - MAIN APPLICATION CONTROLLER
   FILE: js/app.js
   ========================================================= */

(function () {
    "use strict";

    /* -----------------------------------------------------
       1. APPLICATION CONFIGURATION
    ----------------------------------------------------- */

    const CONFIG = {
        name: "JOOUST Campus Shuttle",
        storageKeys: {
            routes: "jcs_routes",
            buses: "jcs_buses",
            schedules: "jcs_schedules",
            bookings: "jcs_bookings",
            admin: "jcs_admin_session"
        },
        dataFiles: {
            routes: "data/routes.json",
            buses: "data/buses.json",
            schedules: "data/schedules.json"
        },
        admin: {
            email: "admin@jooust.ac.ke",
            password: "Shuttle@2026"
        }
    };

    const cache = {
        routes: null,
        buses: null,
        schedules: null
    };

    /* -----------------------------------------------------
       2. LOCAL STORAGE FUNCTIONS
    ----------------------------------------------------- */

    function getStorage(key, fallback = null) {
        try {
            const value = localStorage.getItem(key);

            if (value === null) {
                return fallback;
            }

            return JSON.parse(value);

        } catch (error) {
            console.error("Storage reading error:", error);
            return fallback;
        }
    }

    function setStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;

        } catch (error) {
            console.error("Storage saving error:", error);
            return false;
        }
    }

    function removeStorage(key) {
        try {
            localStorage.removeItem(key);
            return true;

        } catch (error) {
            console.error("Storage removal error:", error);
            return false;
        }
    }

    /* -----------------------------------------------------
       3. JSON DATA LOADING
    ----------------------------------------------------- */

    async function fetchJSON(path) {
        const response = await fetch(path, {
            cache: "no-cache"
        });

        if (!response.ok) {
            throw new Error(
                "Unable to load " + path + ". HTTP status: " +
                response.status
            );
        }

        return await response.json();
    }

    async function loadCollection(name) {
        if (!CONFIG.dataFiles[name]) {
            throw new Error("Unknown data collection: " + name);
        }

        const savedData = getStorage(
            CONFIG.storageKeys[name],
            null
        );

        if (Array.isArray(savedData)) {
            cache[name] = savedData;
            return savedData;
        }

        if (Array.isArray(cache[name])) {
            return cache[name];
        }

        try {
            const data = await fetchJSON(CONFIG.dataFiles[name]);

            if (!Array.isArray(data)) {
                throw new Error(
                    "The " + name + " JSON file must contain an array."
                );
            }

            cache[name] = data;
            return data;

        } catch (error) {
            console.error("Data loading failed:", error);

            throw new Error(
                "Could not load " + name +
                ". Check the JSON file and project paths."
            );
        }
    }

    async function loadAllData() {
        const names = ["routes", "buses", "schedules"];

        const results = await Promise.all(
            names.map(function (name) {
                return loadCollection(name);
            })
        );

        return {
            routes: results[0],
            buses: results[1],
            schedules: results[2]
        };
    }

    function getCollection(name) {
        return loadCollection(name);
    }

    function saveCollection(name, data) {
        if (!CONFIG.dataFiles[name]) {
            console.error("Unknown collection:", name);
            return false;
        }

        if (!Array.isArray(data)) {
            console.error("Collection data must be an array.");
            return false;
        }

        cache[name] = data;

        return setStorage(
            CONFIG.storageKeys[name],
            data
        );
    }

    /* -----------------------------------------------------
       4. BOOKING STORAGE
    ----------------------------------------------------- */

    function getBookings() {
        const bookings = getStorage(
            CONFIG.storageKeys.bookings,
            []
        );

        return Array.isArray(bookings) ? bookings : [];
    }

    function saveBookings(bookings) {
        if (!Array.isArray(bookings)) {
            return false;
        }

        return setStorage(
            CONFIG.storageKeys.bookings,
            bookings
        );
    }

    function findBooking(reference) {
        if (!reference) {
            return null;
        }

        const normalReference = String(reference)
            .trim()
            .toUpperCase();

        return getBookings().find(function (booking) {
            return String(booking.reference || "")
                .toUpperCase() === normalReference;
        }) || null;
    }

    function generateReference() {
        const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

        let code = "";
        let attempts = 0;

        do {
            code = "";

            for (let i = 0; i < 7; i++) {
                code += characters.charAt(
                    Math.floor(Math.random() * characters.length)
                );
            }

            attempts++;

        } while (
            findBooking("JCS-" + code) &&
            attempts < 20
        );

        return "JCS-" + code;
    }

    function createBooking(bookingData) {
        if (!bookingData || typeof bookingData !== "object") {
            throw new Error("Invalid booking information.");
        }

        const bookings = getBookings();

        const newBooking = {
            ...bookingData,
            reference: generateReference(),
            status: "Confirmed",
            bookingDate: new Date().toISOString()
        };

        bookings.push(newBooking);

        if (!saveBookings(bookings)) {
            throw new Error("Could not save the reservation.");
        }

        return newBooking;
    }

    function cancelBooking(reference) {
        const bookings = getBookings();

        const index = bookings.findIndex(function (booking) {
            return String(booking.reference || "")
                .toUpperCase() === String(reference || "")
                .trim()
                .toUpperCase();
        });

        if (index === -1) {
            return false;
        }

        if (bookings[index].status === "Cancelled") {
            return false;
        }

        bookings[index].status = "Cancelled";
        bookings[index].cancelledAt = new Date().toISOString();

        return saveBookings(bookings);
    }

    /* -----------------------------------------------------
       5. SEAT AVAILABILITY
    ----------------------------------------------------- */

    function getOccupiedSeats(scheduleId) {
        const occupied = [];

        getBookings().forEach(function (booking) {
            if (
                String(booking.scheduleId) === String(scheduleId) &&
                booking.status !== "Cancelled"
            ) {
                const seats = Array.isArray(booking.seats)
                    ? booking.seats
                    : [];

                seats.forEach(function (seat) {
                    if (!occupied.includes(seat)) {
                        occupied.push(seat);
                    }
                });
            }
        });

        return occupied;
    }

    function isSeatAvailable(scheduleId, seat) {
        return !getOccupiedSeats(scheduleId).some(function (occupiedSeat) {
            return String(occupiedSeat) === String(seat);
        });
    }

    /* -----------------------------------------------------
       6. ROUTE HELPERS
    ----------------------------------------------------- */

    function findRoute(routes, origin, destination) {
        if (!Array.isArray(routes)) {
            return null;
        }

        const normalOrigin = String(origin || "")
            .trim()
            .toLowerCase();

        const normalDestination = String(destination || "")
            .trim()
            .toLowerCase();

        return routes.find(function (route) {
            return (
                String(route.origin || "").trim().toLowerCase() === normalOrigin &&
                String(route.destination || "").trim().toLowerCase() === normalDestination
            );
        }) || null;
    }

    function findById(collection, id) {
        if (!Array.isArray(collection)) {
            return null;
        }

        return collection.find(function (item) {
            return String(item.id) === String(id);
        }) || null;
    }

    /* -----------------------------------------------------
       7. DATE AND CURRENCY HELPERS
    ----------------------------------------------------- */

    function today() {
        const date = new Date();

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return year + "-" + month + "-" + day;
    }

    function isValidDate(value) {
        if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const selected = new Date(value + "T00:00:00");
        const current = new Date(today() + "T00:00:00");

        return (
            !Number.isNaN(selected.getTime()) &&
            selected >= current
        );
    }

    function formatDate(value) {
        if (!value) {
            return "Not specified";
        }

        const date = new Date(value + "T00:00:00");

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleDateString("en-KE", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function formatCurrency(amount) {
        const value = Number(amount) || 0;

        return "KSh " + value.toLocaleString("en-KE", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });
    }

    /* -----------------------------------------------------
       8. HTML SAFETY HELPER
    ----------------------------------------------------- */

    function escapeHTML(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    /* -----------------------------------------------------
       9. SHARED WEBSITE NAVIGATION
    ----------------------------------------------------- */

    function renderHeader() {
        const header = document.getElementById("site-header");

        if (!header) {
            return;
        }

        const currentPage = window.location.pathname
            .split("/")
            .pop() || "index.html";

        const links = [
            { name: "Home", url: "index.html" },
            { name: "Routes", url: "routes.html" },
            { name: "Schedule", url: "schedule.html" },
            { name: "Book Seat", url: "booking.html" },
            { name: "My Reservations", url: "reservations.html" },
            { name: "About", url: "about.html" },
            { name: "Contact", url: "contact.html" }
        ];

        const navigation = links.map(function (link) {
            const active = currentPage === link.url
                ? "active"
                : "";

            return `
                <a href="${link.url}" class="${active}">
                    ${link.name}
                </a>
            `;
        }).join("");

        header.innerHTML = `
            <div class="main-header">

                <a href="index.html" class="brand"
                   aria-label="JOOUST Campus Shuttle home">

                    <span class="brand-mark">JCS</span>

                    <span>
                        JOOUST<br>
                        <small>Campus Shuttle</small>
                    </span>

                </a>

                <button
                    type="button"
                    class="menu-toggle"
                    id="menu-toggle"
                    aria-label="Open navigation menu"
                    aria-expanded="false"
                >
                    ☰
                </button>

                <nav class="navbar" id="main-navbar">
                    ${navigation}
                    <a href="admin.html"
                       class="admin-link ${currentPage === "admin.html" ? "active" : ""}">
                        Admin
                    </a>
                </nav>

            </div>
        `;

        setupMobileMenu();
    }

    /* -----------------------------------------------------
       10. MOBILE NAVIGATION
    ----------------------------------------------------- */

    function setupMobileMenu() {
        const toggle = document.getElementById("menu-toggle");
        const navbar = document.getElementById("main-navbar");

        if (!toggle || !navbar) {
            return;
        }

        toggle.addEventListener("click", function () {
            const isOpen = navbar.classList.toggle("active");

            toggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            toggle.textContent = isOpen ? "✕" : "☰";
        });

        navbar.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                navbar.classList.remove("active");
                toggle.setAttribute("aria-expanded", "false");
                toggle.textContent = "☰";
            });
        });
    }

    /* -----------------------------------------------------
       11. SHARED FOOTER
    ----------------------------------------------------- */

    function renderFooter() {
        const footer = document.getElementById("site-footer");

        if (!footer) {
            return;
        }

        footer.innerHTML = `
            <div class="site-footer">

                <div class="footer-container">

                    <div class="footer-column">
                        <h3>JOOUST Campus Shuttle</h3>
                        <p>
                            Group 9 academic prototype demonstrating
                            digital shuttle route discovery,
                            seat reservation and transport management.
                        </p>
                    </div>

                    <div class="footer-column">
                        <h3>Quick Links</h3>
                        <a href="index.html">Home</a>
                        <a href="routes.html">Explore Routes</a>
                        <a href="schedule.html">Shuttle Schedule</a>
                        <a href="booking.html">Book a Seat</a>
                    </div>

                    <div class="footer-column">
                        <h3>More Information</h3>
                        <a href="reservations.html">My Reservations</a>
                        <a href="about.html">About the Project</a>
                        <a href="contact.html">Contact</a>
                        <a href="admin.html">Administration</a>
                    </div>

                </div>

                <div class="footer-bottom">
                    <p>
                        &copy; ${new Date().getFullYear()}
                        JOOUST Campus Shuttle | Group 9
                    </p>
                    <p>
                        Academic prototype - not an official
                        university transport booking service.
                    </p>
                </div>

            </div>
        `;
    }

    /* -----------------------------------------------------
       12. DATE INPUT INITIALIZATION
    ----------------------------------------------------- */

    function initializeDates() {
        document.querySelectorAll('input[type="date"]').forEach(
            function (input) {
                input.min = today();
            }
        );
    }

    /* -----------------------------------------------------
       13. APPLICATION INITIALIZATION
    ----------------------------------------------------- */

    async function initialize() {
        renderHeader();
        renderFooter();
        initializeDates();

        try {
            await loadAllData();
            document.dispatchEvent(
                new CustomEvent("shuttle:data-ready")
            );

        } catch (error) {
            console.error("Application initialization error:", error);

            document.dispatchEvent(
                new CustomEvent("shuttle:data-error", {
                    detail: {
                        message: error.message
                    }
                })
            );
        }
    }

    /* -----------------------------------------------------
       14. PUBLIC APPLICATION API
    ----------------------------------------------------- */

    window.Shuttle = {
        CONFIG: CONFIG,

        getStorage: getStorage,
        setStorage: setStorage,
        removeStorage: removeStorage,

        fetchJSON: fetchJSON,
        loadCollection: loadCollection,
        loadAllData: loadAllData,
        getCollection: getCollection,
        saveCollection: saveCollection,

        getBookings: getBookings,
        saveBookings: saveBookings,
        findBooking: findBooking,
        generateReference: generateReference,
        createBooking: createBooking,
        cancelBooking: cancelBooking,

        isSeatAvailable: isSeatAvailable,
        getOccupiedSeats: getOccupiedSeats,

        findRoute: findRoute,
        findById: findById,

        today: today,
        isValidDate: isValidDate,
        formatDate: formatDate,
        formatCurrency: formatCurrency,

        escapeHTML: escapeHTML,

        renderHeader: renderHeader,
        renderFooter: renderFooter,
        setupMobileMenu: setupMobileMenu,
        initializeDates: initializeDates,
        initialize: initialize
    };

    /* -----------------------------------------------------
       15. START APPLICATION
    ----------------------------------------------------- */

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );
    } else {
        initialize();
    }

})();
