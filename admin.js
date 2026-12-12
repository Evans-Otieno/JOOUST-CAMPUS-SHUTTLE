"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const Shuttle = window.Shuttle;

    if (!Shuttle) {
        console.error("Shuttle application has not been initialized.");
        return;
    }

    const ADMIN_EMAIL = "admin@jooust.ac.ke";
    const ADMIN_PASSWORD = "Shuttle@2026";
    const SESSION_KEY = "jcs_admin_session";

    const loginForm = document.getElementById("adminLoginForm");
    const loginPanel = document.getElementById("adminLoginPanel");
    const dashboard = document.getElementById("adminDashboard");
    const logoutButton = document.getElementById("adminLogout");

    let routes = [];
    let buses = [];
    let schedules = [];
    let bookings = [];

    function escape(value) {
        return Shuttle.escapeHTML(
            value === undefined || value === null
                ? ""
                : String(value)
        );
    }

    function getSession() {
        return Shuttle.getStorage(SESSION_KEY);
    }

    function isAuthenticated() {
        const session = getSession();

        return Boolean(
            session &&
            session.authenticated === true
        );
    }

    function showLogin() {
        if (loginPanel) {
            loginPanel.hidden = false;
        }

        if (dashboard) {
            dashboard.hidden = true;
        }
    }

    function showDashboard() {
        if (loginPanel) {
            loginPanel.hidden = true;
        }

        if (dashboard) {
            dashboard.hidden = false;
        }
    }

    function setMessage(message, type) {
        const messageBox = document.getElementById("adminMessage");

        if (!messageBox) {
            alert(message);
            return;
        }

        messageBox.textContent = message;
        messageBox.className = "admin-message " + (type || "info");
        messageBox.hidden = false;
    }

    function clearForm(form) {
        if (!form) {
            return;
        }

        form.reset();

        const hiddenId = form.querySelector('[name="id"]');

        if (hiddenId) {
            hiddenId.value = "";
        }

        const submitButton = form.querySelector('[type="submit"]');

        if (submitButton) {
            submitButton.textContent = "Save";
        }
    }

    function getFormData(form) {
        const formData = new FormData(form);
        const result = {};

        formData.forEach(function (value, key) {
            result[key] = typeof value === "string"
                ? value.trim()
                : value;
        });

        return result;
    }

    function generateId(prefix) {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return prefix + "-" + window.crypto.randomUUID();
        }

        return prefix + "-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 8);
    }

    function updateCollection(collectionName, items) {
        const saved = Shuttle.saveCollection(collectionName, items);

        if (saved === false) {
            throw new Error("Unable to save " + collectionName + ".");
        }
    }

    async function loadData() {
        const results = await Promise.all([
            Shuttle.getCollection("routes"),
            Shuttle.getCollection("buses"),
            Shuttle.getCollection("schedules")
        ]);

        routes = results[0];
        buses = results[1];
        schedules = results[2];
        bookings = Shuttle.getBookings() || [];

        renderDashboard();
    }

    function updateStatistics() {
        const activeRoutes = routes.length;
        const totalBuses = buses.length;
        const totalSchedules = schedules.length;
        const totalBookings = bookings.filter(function (booking) {
            return (booking.status || "").toLowerCase() !== "cancelled";
        }).length;

        const values = {
            totalRoutes: activeRoutes,
            totalBuses: totalBuses,
            totalSchedules: totalSchedules,
            totalBookings: totalBookings
        };

        Object.keys(values).forEach(function (id) {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = values[id];
            }
        });
    }

    function renderRoutes() {
        const body = document.getElementById("routesTableBody");

        if (!body) {
            return;
        }

        if (routes.length === 0) {
            body.innerHTML = `
                <tr>
                    <td colspan="5">No routes have been added.</td>
                </tr>
            `;
            return;
        }

        body.innerHTML = routes.map(function (route) {
            return `
                <tr>
                    <td>${escape(route.id)}</td>
                    <td>${escape(route.origin)}</td>
                    <td>${escape(route.destination)}</td>
                    <td>${escape(Shuttle.formatCurrency(Number(route.fare) || 0))}</td>
                    <td>
                        <button type="button"
                            class="btn btn-small"
                            data-action="edit-route"
                            data-id="${escape(route.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="btn btn-danger btn-small"
                            data-action="delete-route"
                            data-id="${escape(route.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function renderBuses() {
        const body = document.getElementById("busesTableBody");

        if (!body) {
            return;
        }

        if (buses.length === 0) {
            body.innerHTML = `
                <tr>
                    <td colspan="5">No buses have been registered.</td>
                </tr>
            `;
            return;
        }

        body.innerHTML = buses.map(function (bus) {
            return `
                <tr>
                    <td>${escape(bus.id)}</td>
                    <td>${escape(bus.name)}</td>
                    <td>${escape(bus.registration)}</td>
                    <td>${escape(bus.capacity || bus.seats || 0)}</td>
                    <td>
                        <button type="button"
                            class="btn btn-small"
                            data-action="edit-bus"
                            data-id="${escape(bus.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="btn btn-danger btn-small"
                            data-action="delete-bus"
                            data-id="${escape(bus.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function renderSchedules() {
        const body = document.getElementById("schedulesTableBody");

        if (!body) {
            return;
        }

        if (schedules.length === 0) {
            body.innerHTML = `
                <tr>
                    <td colspan="7">No schedules have been created.</td>
                </tr>
            `;
            return;
        }

        body.innerHTML = schedules.map(function (schedule) {
            const route = routes.find(function (item) {
                return String(item.id) === String(schedule.routeId);
            });

            const bus = buses.find(function (item) {
                return String(item.id) === String(schedule.busId);
            });

            return `
                <tr>
                    <td>${escape(schedule.id)}</td>
                    <td>${escape(route ? route.origin + " to " + route.destination : "Unknown route")}</td>
                    <td>${escape(bus ? bus.name : "Unassigned")}</td>
                    <td>${escape(schedule.date)}</td>
                    <td>${escape(schedule.departureTime)}</td>
                    <td>${escape(schedule.status || "Scheduled")}</td>
                    <td>
                        <button type="button"
                            class="btn btn-small"
                            data-action="edit-schedule"
                            data-id="${escape(schedule.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="btn btn-danger btn-small"
                            data-action="delete-schedule"
                            data-id="${escape(schedule.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function renderBookings() {
        const body = document.getElementById("bookingsTableBody");

        if (!body) {
            return;
        }

        if (bookings.length === 0) {
            body.innerHTML = `
                <tr>
                    <td colspan="7">No reservations have been made.</td>
                </tr>
            `;
            return;
        }

        body.innerHTML = bookings.map(function (booking) {
            const route = routes.find(function (item) {
                return String(item.id) === String(booking.routeId);
            });

            const reference = booking.reference ||
                booking.bookingReference ||
                booking.id;

            return `
                <tr>
                    <td>${escape(reference)}</td>
                    <td>${escape(booking.passengerName)}</td>
                    <td>${escape(route ? route.origin + " to " + route.destination : "Unknown route")}</td>
                    <td>${escape(booking.travelDate)}</td>
                    <td>${escape(Array.isArray(booking.seats) ? booking.seats.join(", ") : booking.seatNumber || "")}</td>
                    <td>${escape(booking.status || "Confirmed")}</td>
                    <td>
                        ${
                            (booking.status || "").toLowerCase() === "cancelled"
                                ? "Cancelled"
                                : `<button type="button"
                                    class="btn btn-danger btn-small"
                                    data-action="cancel-booking"
                                    data-id="${escape(reference)}">
                                    Cancel
                                </button>`
                        }
                    </td>
                </tr>
            `;
        }).join("");
    }

    function populateSelect(selectId, items, labelFunction) {
        const select = document.getElementById(selectId);

        if (!select) {
            return;
        }

        select.innerHTML = '<option value="">Select</option>';

        items.forEach(function (item) {
            const option = document.createElement("option");

            option.value = item.id;
            option.textContent = labelFunction(item);

            select.appendChild(option);
        });
    }

    function renderDashboard() {
        updateStatistics();
        renderRoutes();
        renderBuses();
        renderSchedules();
        renderBookings();

        populateSelect("scheduleRoute", routes, function (route) {
            return route.origin + " to " + route.destination;
        });

        populateSelect("scheduleBus", buses, function (bus) {
            return bus.name + " (" + bus.registration + ")";
        });
    }

    function saveRoute(data) {
        if (!data.origin || !data.destination || data.origin === data.destination) {
            throw new Error("Enter two different route locations.");
        }

        const fare = Number(data.fare);

        if (!Number.isFinite(fare) || fare < 0) {
            throw new Error("Enter a valid route fare.");
        }

        const existingIndex = routes.findIndex(function (route) {
            return String(route.id) === String(data.id);
        });

        const route = {
            id: data.id || generateId("ROUTE"),
            origin: data.origin,
            destination: data.destination,
            fare: fare,
            duration: data.duration || "",
            description: data.description || ""
        };

        if (existingIndex >= 0) {
            routes[existingIndex] = route;
        } else {
            routes.push(route);
        }

        updateCollection("routes", routes);
        renderDashboard();
    }

    function saveBus(data) {
        if (!data.name || !data.registration) {
            throw new Error("Enter the bus name and registration number.");
        }

        const capacity = Number(data.capacity);

        if (!Number.isInteger(capacity) || capacity < 1) {
            throw new Error("Enter a valid bus seat capacity.");
        }

        const existingIndex = buses.findIndex(function (bus) {
            return String(bus.id) === String(data.id);
        });

        const bus = {
            id: data.id || generateId("BUS"),
            name: data.name,
            registration: data.registration,
            capacity: capacity,
            seats: capacity
        };

        if (existingIndex >= 0) {
            buses[existingIndex] = bus;
        } else {
            buses.push(bus);
        }

        updateCollection("buses", buses);
        renderDashboard();
    }

    function saveSchedule(data) {
        if (!data.routeId || !data.busId || !data.date ||
            !data.departureTime || !data.arrivalTime) {
            throw new Error("Complete all required schedule fields.");
        }

        if (!Shuttle.isValidDate(data.date)) {
            throw new Error("Enter a valid travel date.");
        }

        const bus = buses.find(function (item) {
            return String(item.id) === String(data.busId);
        });

        if (!bus) {
            throw new Error("Select a registered bus.");
        }

        const existingIndex = schedules.findIndex(function (schedule) {
            return String(schedule.id) === String(data.id);
        });

        const schedule = {
            id: data.id || generateId("SCHEDULE"),
            routeId: data.routeId,
            busId: data.busId,
            date: data.date,
            departureTime: data.departureTime,
            arrivalTime: data.arrivalTime,
            availableSeats: Number(bus.capacity || bus.seats),
            status: data.status || "Scheduled"
        };

        if (existingIndex >= 0) {
            const oldSchedule = schedules[existingIndex];

            schedule.availableSeats = Number(
                oldSchedule.availableSeats ?? bus.capacity ?? bus.seats
            );

            schedules[existingIndex] = schedule;
        } else {
            schedules.push(schedule);
        }

        updateCollection("schedules", schedules);
        renderDashboard();
    }

    function editItem(type, id) {
        const configuration = {
            route: {
                items: routes,
                formId: "routeForm",
                fields: ["id", "origin", "destination", "fare", "duration", "description"]
            },
            bus: {
                items: buses,
                formId: "busForm",
                fields: ["id", "name", "registration", "capacity"]
            },
            schedule: {
                items: schedules,
                formId: "scheduleForm",
                fields: ["id", "routeId", "busId", "date", "departureTime", "arrivalTime", "status"]
            }
        };

        const config = configuration[type];

        if (!config) {
            return;
        }

        const item = config.items.find(function (entry) {
            return String(entry.id) === String(id);
        });

        const form = document.getElementById(config.formId);

        if (!item || !form) {
            return;
        }

        config.fields.forEach(function (field) {
            const input = form.elements.namedItem(field);

            if (input) {
                input.value = item[field] ?? "";
            }
        });

        form.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    function deleteItem(type, id) {
        const settings = {
            route: {
                items: routes,
                collection: "routes",
                label: "route"
            },
            bus: {
                items: buses,
                collection: "buses",
                label: "bus"
            },
            schedule: {
                items: schedules,
                collection: "schedules",
                label: "schedule"
            }
        };

        const config = settings[type];

        if (!config) {
            return;
        }

        if (type === "route" && schedules.some(function (item) {
            return String(item.routeId) === String(id);
        })) {
            alert("This route has schedules. Remove those schedules first.");
            return;
        }

        if (type === "bus" && schedules.some(function (item) {
            return String(item.busId) === String(id);
        })) {
            alert("This bus is assigned to a schedule. Remove or reassign the schedule first.");
            return;
        }

        if (!window.confirm("Delete this " + config.label + "?")) {
            return;
        }

        try {
            const remaining = config.items.filter(function (item) {
                return String(item.id) !== String(id);
            });

            updateCollection(config.collection, remaining);

            if (type === "route") routes = remaining;
            if (type === "bus") buses = remaining;
            if (type === "schedule") schedules = remaining;

            renderDashboard();
            setMessage("The " + config.label + " was deleted.", "success");

        } catch (error) {
            console.error(error);
            setMessage(error.message, "error");
        }
    }

    function cancelPassengerBooking(reference) {
        if (!window.confirm("Cancel this passenger reservation?")) {
            return;
        }

        try {
            const result = Shuttle.cancelBooking(reference);

            if (!result) {
                throw new Error("The reservation could not be cancelled.");
            }

            bookings = Shuttle.getBookings() || [];

            renderDashboard();
            setMessage("Reservation cancelled successfully.", "success");

        } catch (error) {
            console.error(error);
            setMessage(error.message, "error");
        }
    }

    function setupForms() {
        const forms = [
            {
                id: "routeForm",
                save: saveRoute,
                label: "Route"
            },
            {
                id: "busForm",
                save: saveBus,
                label: "Bus"
            },
            {
                id: "scheduleForm",
                save: saveSchedule,
                label: "Schedule"
            }
        ];

        forms.forEach(function (config) {
            const form = document.getElementById(config.id);

            if (!form) {
                return;
            }

            form.addEventListener("submit", function (event) {
                event.preventDefault();

                try {
                    const data = getFormData(form);

                    config.save(data);

                    clearForm(form);

                    setMessage(
                        config.label + " saved successfully.",
                        "success"
                    );

                } catch (error) {
                    console.error(error);
                    setMessage(error.message, "error");
                }
            });
        });
    }

    function setupTableActions() {
        document.addEventListener("click", function (event) {
            const button = event.target.closest("[data-action]");

            if (!button) {
                return;
            }

            const action = button.dataset.action;
            const id = button.dataset.id;

            if (!id) {
                return;
            }

            if (action === "edit-route") editItem("route", id);
            if (action === "edit-bus") editItem("bus", id);
            if (action === "edit-schedule") editItem("schedule", id);

            if (action === "delete-route") deleteItem("route", id);
            if (action === "delete-bus") deleteItem("bus", id);
            if (action === "delete-schedule") deleteItem("schedule", id);

            if (action === "cancel-booking") {
                cancelPassengerBooking(id);
            }
        });
    }

    function setupLogin() {
        if (!loginForm) {
            return;
        }

        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const email = document.getElementById("adminEmail");
            const password = document.getElementById("adminPassword");

            if (!email || !password) {
                return;
            }

            if (
                email.value.trim().toLowerCase() !== ADMIN_EMAIL ||
                password.value !== ADMIN_PASSWORD
            ) {
                setMessage("Incorrect administrator email or password.", "error");
                return;
            }

            Shuttle.setStorage(SESSION_KEY, {
                authenticated: true,
                email: ADMIN_EMAIL,
                loginTime: new Date().toISOString()
            });

            await initializeDashboard();
        });
    }

    function setupLogout() {
        if (!logoutButton) {
            return;
        }

        logoutButton.addEventListener("click", function () {
            Shuttle.removeStorage(SESSION_KEY);
            showLogin();

            const password = document.getElementById("adminPassword");

            if (password) {
                password.value = "";
            }
        });
    }

    async function initializeDashboard() {
        showDashboard();

        try {
            await loadData();
        } catch (error) {
            console.error("Administrator dashboard failed to load:", error);
            setMessage("Unable to load dashboard information.", "error");
        }
    }

    setupLogin();
    setupLogout();
    setupForms();
    setupTableActions();

    if (isAuthenticated()) {
        await initializeDashboard();
    } else {
        showLogin();
    }
});
