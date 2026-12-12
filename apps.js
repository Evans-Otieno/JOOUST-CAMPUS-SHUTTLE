"use strict";

/* =========================================
   JOOUST CAMPUS SHUTTLE
   MAIN APPLICATION ENGINE
========================================= */

const Shuttle = (() => {

    /* =====================================
       1. APPLICATION CONFIGURATION
    ===================================== */

    const CONFIG = {
        name: "JOOUST Campus Shuttle",
        version: "1.0.0",

        storage: {
            routes: "jcs_routes",
            buses: "jcs_buses",
            schedules: "jcs_schedules",
            bookings: "jcs_bookings",
            adminSession: "jcs_admin_session"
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


    /* =====================================
       2. LOCAL STORAGE FUNCTIONS
    ===================================== */

    function getStorage(key, fallback = []) {

        try {

            const stored = localStorage.getItem(key);

            if (stored === null) {
                return fallback;
            }

            return JSON.parse(stored);

        } catch (error) {

            console.error("Storage reading error:", error);

            return fallback;
        }
    }


    function setStorage(key, value) {

        try {

            localStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch (error) {

            console.error("Storage saving error:", error);

            alert(
                "Unable to save data. Your browser storage may be full or unavailable."
            );

            return false;
        }
    }


    function removeStorage(key) {

        localStorage.removeItem(key);
    }


    /* =====================================
       3. FETCH JSON DATA
    ===================================== */

    async function fetchJSON(file) {

        try {

            const response = await fetch(file);

            if (!response.ok) {
                throw new Error(
                    `Unable to load ${file}: ${response.status}`
                );
            }

            return await response.json();

        } catch (error) {

            console.error(error);

            throw error;
        }
    }


    async function loadCollection(name) {

        const key = CONFIG.storage[name];

        const stored = localStorage.getItem(key);

        if (stored !== null) {

            try {
                return JSON.parse(stored);
            } catch (error) {
                console.error("Invalid saved collection:", error);
            }
        }

        const file = CONFIG.dataFiles[name];

        if (!file) {
            throw new Error("Unknown data collection: " + name);
        }

        const data = await fetchJSON(file);

        if (!Array.isArray(data)) {
            throw new Error("Invalid JSON data format: " + name);
        }

        return data;
    }


    async function loadAllData() {

        const [routes, buses, schedules] = await Promise.all([
            loadCollection("routes"),
            loadCollection("buses"),
            loadCollection("schedules")
        ]);

        return {
            routes,
            buses,
            schedules,
            bookings: getBookings()
        };
    }


    /* =====================================
       4. COLLECTION MANAGEMENT
    ===================================== */

    function saveCollection(name, records) {

        const key = CONFIG.storage[name];

        if (!key) {
            throw new Error("Unknown collection: " + name);
        }

        if (!Array.isArray(records)) {
            throw new Error("Collection must be an array.");
        }

        return setStorage(key, records);
    }


    async function getCollection(name) {

        return await loadCollection(name);
    }


    /* =====================================
       5. BOOKING MANAGEMENT
    ===================================== */

    function getBookings() {

        return getStorage(
            CONFIG.storage.bookings,
            []
        );
    }


    function saveBookings(bookings) {

        return setStorage(
            CONFIG.storage.bookings,
            bookings
        );
    }


    function findBooking(reference) {

        return getBookings().find(booking =>
            booking.reference.toUpperCase() ===
            reference.trim().toUpperCase()
        ) || null;
    }


    function generateReference() {

        const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

        let code = "";

        for (let i = 0; i < 7; i++) {

            const index = Math.floor(
                Math.random() * characters.length
            );

            code += characters[index];
        }

        const reference = "JCS-" + code;

        if (findBooking(reference)) {
            return generateReference();
        }

        return reference;
    }


    function createBooking(details) {

        const bookings = getBookings();

        const booking = {

            id: crypto.randomUUID
                ? crypto.randomUUID()
                : "BOOK-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),

            reference: generateReference(),

            passengerName: details.passengerName,

            passengerEmail: details.passengerEmail.toLowerCase(),

            passengerPhone: details.passengerPhone,

            passengerId: details.passengerId || "",

            origin: details.origin,

            destination: details.destination,

            travelDate: details.travelDate,

            tripId: details.tripId,

            busId: details.busId,

            seatNumber: details.seatNumber,

            fare: Number(details.fare),

            status: "Confirmed",

            createdAt: new Date().toISOString()

        };

        bookings.push(booking);

        const saved = saveBookings(bookings);

        if (!saved) {
            throw new Error("Booking could not be saved.");
        }

        return booking;
    }


    function cancelBooking(reference, email) {

        const bookings = getBookings();

        const index = bookings.findIndex(booking =>

            booking.reference.toUpperCase() ===
            reference.trim().toUpperCase() &&

            booking.passengerEmail.toLowerCase() ===
            email.trim().toLowerCase()

        );

        if (index === -1) {

            return {
                success: false,
                message: "Reservation not found."
            };
        }

        if (bookings[index].status === "Cancelled") {

            return {
                success: false,
                message: "This reservation has already been cancelled."
            };
        }

        bookings[index].status = "Cancelled";

        bookings[index].cancelledAt = new Date().toISOString();

        const saved = saveBookings(bookings);

        return {
            success: saved,
            message: saved
                ? "Reservation cancelled successfully."
                : "Unable to save cancellation."
        };
    }


    function isSeatAvailable(tripId, date, seatNumber) {

        const bookings = getBookings();

        return !bookings.some(booking =>

            booking.tripId === tripId &&

            booking.travelDate === date &&

            String(booking.seatNumber) === String(seatNumber) &&

            booking.status === "Confirmed"

        );
    }


    function getOccupiedSeats(tripId, date) {

        return getBookings()

            .filter(booking =>

                booking.tripId === tripId &&

                booking.travelDate === date &&

                booking.status === "Confirmed"

            )

            .map(booking => String(booking.seatNumber));
    }


    /* =====================================
       6. ROUTE UTILITIES
    ===================================== */

    function findRoute(routes, origin, destination) {

        return routes.find(route =>

            route.origin === origin &&

            route.destination === destination

        ) || routes.find(route =>

            route.origin === destination &&

            route.destination === origin

        ) || null;
    }


    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-KE", {

            style: "currency",

            currency: "KES",

            maximumFractionDigits: 0

        }).format(Number(amount) || 0);
    }


    /* =====================================
       7. DATE UTILITIES
    ===================================== */

    function today() {

        const now = new Date();

        const year = now.getFullYear();

        const month = String(
            now.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            now.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    function isValidDate(date) {

        if (!date) {
            return false;
        }

        return date >= today();
    }


    function formatDate(date) {

        if (!date) {
            return "Not specified";
        }

        return new Date(
            date + "T00:00:00"
        ).toLocaleDateString("en-KE", {

            weekday: "short",

            year: "numeric",

            month: "long",

            day: "numeric"

        });
    }


    /* =====================================
       8. SAFE HTML OUTPUT
    ===================================== */

    function escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({

                "&": "&amp;",

                "<": "&lt;",

                ">": "&gt;",

                '"': "&quot;",

                "'": "&#039;"

            })[character]
        );
    }


    /* =====================================
       9. HEADER COMPONENT
    ===================================== */

    function renderHeader() {

        const header = document.getElementById("site-header");

        if (!header) {
            return;
        }

        const currentPage = document.body.dataset.page || "home";

        const links = [

            ["home", "index.html", "Home"],

            ["routes", "routes.html", "Routes"],

            ["schedule", "schedule.html", "Schedules"],

            ["booking", "booking.html", "Book a Seat"],

            ["reservations", "reservations.html", "My Reservations"],

            ["about", "about.html", "About"],

            ["contact", "contact.html", "Contact"]

        ];

        header.innerHTML = `

            <div class="main-header">

                <a href="index.html" class="brand">

                    <div class="brand-icon">🚌</div>

                    <div class="brand-text">

                        <h2>JOOUST</h2>

                        <span>Campus Shuttle</span>

                    </div>

                </a>


                <button class="menu-toggle"
                        id="menuToggle"
                        aria-label="Toggle navigation"
                        aria-expanded="false">

                    ☰

                </button>


                <nav class="navbar" id="navbar">

                    ${links.map(link => `

                        <a href="${link[1]}"
                           class="${currentPage === link[0] ? "active" : ""}">

                            ${link[2]}

                        </a>

                    `).join("")}

                </nav>


                <a href="admin.html" class="admin-link">

                    Administration

                </a>

            </div>

        `;

        setupMobileMenu();
    }


    /* =====================================
       10. MOBILE NAVIGATION
    ===================================== */

    function setupMobileMenu() {

        const button = document.getElementById("menuToggle");

        const navbar = document.getElementById("navbar");

        if (!button || !navbar) {
            return;
        }

        button.addEventListener("click", () => {

            const isOpen = navbar.classList.toggle("open");

            button.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            button.textContent = isOpen ? "✕" : "☰";

        });


        navbar.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navbar.classList.remove("open");

                button.setAttribute("aria-expanded", "false");

                button.textContent = "☰";

            });

        });

    }


    /* =====================================
       11. FOOTER COMPONENT
    ===================================== */

    function renderFooter() {

        const footer = document.getElementById("site-footer");

        if (!footer) {
            return;
        }

        footer.innerHTML = `

            <footer class="main-footer">

                <div class="footer-grid">

                    <div class="footer-brand">

                        <h2>JOOUST Campus Shuttle</h2>

                        <p>

                            A digital platform for exploring
                            shuttle routes, checking schedules
                            and managing seat reservations.

                        </p>

                    </div>


                    <div class="footer-links">

                        <h3>Quick Links</h3>

                        <a href="index.html">Home</a>

                        <a href="routes.html">Routes</a>

                        <a href="schedule.html">Schedules</a>

                        <a href="booking.html">Book a Seat</a>

                    </div>


                    <div class="footer-links">

                        <h3>Information</h3>

                        <a href="about.html">About</a>

                        <a href="contact.html">Contact</a>

                        <a href="reservations.html">My Reservations</a>

                        <a href="admin.html">Administration</a>

                    </div>

                </div>


                <div class="footer-bottom">

                    <p>

                        © ${new Date().getFullYear()}
                        JOOUST Campus Shuttle. Group 9 Project.

                    </p>

                    <span>Travel Smart. Ride with JOOUST.</span>

                </div>

            </footer>

        `;
    }


    /* =====================================
       12. DATE INPUT INITIALIZATION
    ===================================== */

    function initializeDates() {

        document.querySelectorAll('input[type="date"]').forEach(input => {

            input.min = today();

        });

    }


    /* =====================================
       13. APPLICATION INITIALIZATION
    ===================================== */

    function initialize() {

        renderHeader();

        renderFooter();

        initializeDates();

        console.info(
            CONFIG.name + " version " + CONFIG.version + " initialized."
        );

    }


    /* =====================================
       14. PUBLIC APPLICATION INTERFACE
    ===================================== */

    return {

        CONFIG,

        getStorage,

        setStorage,

        removeStorage,

        fetchJSON,

        loadCollection,

        loadAllData,

        getCollection,

        saveCollection,

        getBookings,

        saveBookings,

        findBooking,

        generateReference,

        createBooking,

        cancelBooking,

        isSeatAvailable,

        getOccupiedSeats,

        findRoute,

        formatCurrency,

        today,

        isValidDate,

        formatDate,

        escapeHTML,

        initialize

    };

})();


/* =========================================
   15. START APPLICATION
========================================= */

window.Shuttle = Shuttle;

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        Shuttle.initialize
    );

} else {

    Shuttle.initialize();

}
