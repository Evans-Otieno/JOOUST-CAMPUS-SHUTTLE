document.addEventListener("DOMContentLoaded", () => {
    const ADMIN_EMAIL = "admin@jooust.ac.ke";
    const ADMIN_PASSWORD = "Shuttle@2026";

    const elements = {
        loginForm: document.getElementById("adminLoginForm"),
        loginPanel: document.getElementById("adminLoginPanel"),
        dashboard: document.getElementById("adminDashboard"),
        logout: document.getElementById("adminLogout"),
        message: document.getElementById("adminMessage"),

        totalRoutes: document.getElementById("totalRoutes"),
        totalBuses: document.getElementById("totalBuses"),
        totalSchedules: document.getElementById("totalSchedules"),
        totalBookings: document.getElementById("totalBookings"),

        routesTable: document.getElementById("routesTableBody"),
        busesTable: document.getElementById("busesTableBody"),
        schedulesTable: document.getElementById("schedulesTableBody"),
        bookingsTable: document.getElementById("bookingsTableBody"),

        routeForm: document.getElementById("routeForm"),
        busForm: document.getElementById("busForm"),
        scheduleForm: document.getElementById("scheduleForm"),

        scheduleRoute: document.getElementById("scheduleRoute"),
        scheduleBus: document.getElementById("scheduleBus")
    };

    const escapeHTML = value =>
        Shuttle.escapeHTML(String(value ?? ""));

    function showMessage(message, type = "success") {
        if (!elements.message) return;

        elements.message.className = `notice notice-${type}`;
        elements.message.textContent = message;
        elements.message.style.display = "block";
    }

    function hideMessage() {
        if (!elements.message) return;

        elements.message.textContent = "";
        elements.message.style.display = "none";
    }

    function isLoggedIn() {
        return Boolean(Shuttle.getStorage("jcs_admin_session", null));
    }

    function updateAccessView() {
        const loggedIn = isLoggedIn();

        if (elements.loginPanel) {
            elements.loginPanel.style.display = loggedIn ? "none" : "block";
        }

        if (elements.dashboard) {
            elements.dashboard.style.display = loggedIn ? "block" : "none";
        }

        if (elements.logout) {
            elements.logout.style.display = loggedIn ? "inline-flex" : "none";
        }

        if (loggedIn) {
            loadDashboard();
        }
    }

    async function getData() {
        const [routes, buses, schedules] = await Promise.all([
            Shuttle.getCollection("routes"),
            Shuttle.getCollection("buses"),
            Shuttle.getCollection("schedules")
        ]);

        return {
            routes: routes || [],
            buses: buses || [],
            schedules: schedules || [],
            bookings: Shuttle.getBookings() || []
        };
    }

    async function saveData(collection, records) {
        await Shuttle.saveCollection(collection, records);
    }

    function createId(prefix) {
        return `${prefix}${Date.now().toString().slice(-8)}`;
    }

    function setFormValues(form, record) {
        Object.entries(record).forEach(([key, value]) => {
            const field = form.elements.namedItem(key);

            if (field) {
                field.value = value ?? "";
            }
        });
    }

    function resetForm(form) {
        if (!form) return;

        form.reset();

        const idField = form.elements.namedItem("id");

        if (idField) {
            idField.value = "";
        }
    }

    function updateStats(data) {
        if (elements.totalRoutes) {
            elements.totalRoutes.textContent = data.routes.length;
        }

        if (elements.totalBuses) {
            elements.totalBuses.textContent = data.buses.length;
        }

        if (elements.totalSchedules) {
            elements.totalSchedules.textContent = data.schedules.length;
        }

        if (elements.totalBookings) {
            elements.totalBookings.textContent = data.bookings.length;
        }
    }

    function renderRoutes(routes) {
        if (!elements.routesTable) return;

        if (!routes.length) {
            elements.routesTable.innerHTML =
                `<tr><td colspan="6">No routes available.</td></tr>`;
            return;
        }

        elements.routesTable.innerHTML = routes.map(route => `
            <tr>
                <td>${escapeHTML(route.id)}</td>
                <td>${escapeHTML(route.origin)}</td>
                <td>${escapeHTML(route.destination)}</td>
                <td>${escapeHTML(Shuttle.formatCurrency(route.fare))}</td>
                <td>${escapeHTML(route.duration)}</td>
                <td>
                    <button type="button" class="btn btn-small"
                        data-action="edit-route" data-id="${escapeHTML(route.id)}">
                        Edit
                    </button>
                    <button type="button" class="btn btn-small btn-danger"
                        data-action="delete-route" data-id="${escapeHTML(route.id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");
    }

    function renderBuses(buses) {
        if (!elements.busesTable) return;

        if (!buses.length) {
            elements.busesTable.innerHTML =
                `<tr><td colspan="6">No buses available.</td></tr>`;
            return;
        }

        elements.busesTable.innerHTML = buses.map(bus => `
            <tr>
                <td>${escapeHTML(bus.id)}</td>
                <td>${escapeHTML(bus.name)}</td>
                <td>${escapeHTML(bus.registration)}</td>
                <td>${escapeHTML(bus.capacity)}</td>
                <td>${escapeHTML(bus.status || "Active")}</td>
                <td>
                    <button type="button" class="btn btn-small"
                        data-action="edit-bus" data-id="${escapeHTML(bus.id)}">
                        Edit
                    </button>
                    <button type="button" class="btn btn-small btn-danger"
                        data-action="delete-bus" data-id="${escapeHTML(bus.id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");
    }

    function renderSchedules(schedules, routes, buses) {
        if (!elements.schedulesTable) return;

        if (!schedules.length) {
            elements.schedulesTable.innerHTML =
                `<tr><td colspan="7">No schedules available.</td></tr>`;
            return;
        }

        elements.schedulesTable.innerHTML = schedules.map(schedule => {
            const route = routes.find(item =>
                String(item.id) === String(schedule.routeId)
            );

            const bus = buses.find(item =>
                String(item.id) === String(schedule.busId)
            );

            return `
                <tr>
                    <td>${escapeHTML(schedule.id)}</td>
                    <td>${escapeHTML(route
                        ? `${route.origin} → ${route.destination}`
                        : schedule.routeId)}</td>
                    <td>${escapeHTML(bus ? bus.name : schedule.busId)}</td>
                    <td>${escapeHTML(schedule.date)}</td>
                    <td>${escapeHTML(schedule.departureTime)}</td>
                    <td>${escapeHTML(schedule.status || "Scheduled")}</td>
                    <td>
                        <button type="button" class="btn btn-small"
                            data-action="edit-schedule" data-id="${escapeHTML(schedule.id)}">
                            Edit
                        </button>
                        <button type="button" class="btn btn-small btn-danger"
                            data-action="delete-schedule" data-id="${escapeHTML(schedule.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function renderBookings(bookings, routes) {
        if (!elements.bookingsTable) return;

        if (!bookings.length) {
            elements.bookingsTable.innerHTML =
                `<tr><td colspan="7">No reservations recorded.</td></tr>`;
            return;
        }

        elements.bookingsTable.innerHTML = bookings.map(booking => {
            const route = routes.find(item =>
                String(item.id) === String(booking.routeId)
            );

            const routeName = route
                ? `${route.origin} → ${route.destination}`
                : "Route unavailable";

            const cancelled =
                String(booking.status).toLowerCase() === "cancelled";

            return `
                <tr>
                    <td>${escapeHTML(booking.reference)}</td>
                    <td>${escapeHTML(booking.passengerName)}</td>
                    <td>${escapeHTML(routeName)}</td>
                    <td>${escapeHTML(booking.travelDate)}</td>
                    <td>${escapeHTML(Shuttle.formatCurrency(booking.totalFare || 0))}</td>
                    <td>${escapeHTML(booking.status || "Unknown")}</td>
                    <td>
                        ${
                            cancelled
                                ? `<span>Cancelled</span>`
                                : `<button type="button" class="btn btn-small btn-danger"
                                    data-action="cancel-booking"
                                    data-id="${escapeHTML(booking.reference)}">
                                    Cancel
                                   </button>`
                        }
                    </td>
                </tr>
            `;
        }).join("");
    }

    function populateScheduleOptions(routes, buses) {
        if (elements.scheduleRoute) {
            elements.scheduleRoute.innerHTML =
                `<option value="">Select route</option>` +
                routes.map(route => `
                    <option value="${escapeHTML(route.id)}">
                        ${escapeHTML(route.origin)} → ${escapeHTML(route.destination)}
                    </option>
                `).join("");
        }

        if (elements.scheduleBus) {
            elements.scheduleBus.innerHTML =
                `<option value="">Select bus</option>` +
                buses.map(bus => `
                    <option value="${escapeHTML(bus.id)}">
                        ${escapeHTML(bus.name)} (${escapeHTML(bus.registration)})
                    </option>
                `).join("");
        }
    }

    async function loadDashboard() {
        try {
            const data = await getData();

            updateStats(data);
            renderRoutes(data.routes);
            renderBuses(data.buses);
            renderSchedules(data.schedules, data.routes, data.buses);
            renderBookings(data.bookings, data.routes);
            populateScheduleOptions(data.routes, data.buses);

        } catch (error) {
            console.error("Dashboard loading failed:", error);
            showMessage("Unable to load dashboard information.", "error");
        }
    }

    if (elements.loginForm) {
        elements.loginForm.addEventListener("submit", event => {
            event.preventDefault();
            hideMessage();

            const email = document.getElementById("adminEmail")?.value.trim();
            const password = document.getElementById("adminPassword")?.value;

            if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
                Shuttle.setStorage("jcs_admin_session", {
                    email,
                    loggedInAt: new Date().toISOString()
                });

                showMessage("Administrator login successful.");
                updateAccessView();
            } else {
                showMessage("Incorrect administrator email or password.", "error");
            }
        });
    }

    if (elements.logout) {
        elements.logout.addEventListener("click", () => {
            Shuttle.removeStorage("jcs_admin_session");
            updateAccessView();
            showMessage("You have been logged out.", "info");
        });
    }

    if (elements.routeForm) {
        elements.routeForm.addEventListener("submit", async event => {
            event.preventDefault();
            hideMessage();

            try {
                const formData = new FormData(elements.routeForm);
                const data = await getData();

                const id = String(formData.get("id") || "").trim()
                    || createId("ROUTE");

                const route = {
                    id,
                    origin: String(formData.get("origin") || "").trim(),
                    destination: String(formData.get("destination") || "").trim(),
                    fare: Number(formData.get("fare")),
                    duration: String(formData.get("duration") || "").trim(),
                    description: String(formData.get("description") || "").trim()
                };

                if (!route.origin || !route.destination ||
                    route.origin.toLowerCase() === route.destination.toLowerCase() ||
                    !Number.isFinite(route.fare) || route.fare < 0 ||
                    !route.duration) {
                    showMessage("Enter valid route details. Origin and destination must differ.", "warning");
                    return;
                }

                const index = data.routes.findIndex(item =>
                    String(item.id) === id
                );

                if (index >= 0) {
                    data.routes[index] = route;
                } else {
                    data.routes.push(route);
                }

                await saveData("routes", data.routes);
                resetForm(elements.routeForm);
                await loadDashboard();

                showMessage(index >= 0
                    ? "Route updated successfully."
                    : "New route added successfully.");

            } catch (error) {
                console.error(error);
                showMessage("Unable to save route details.", "error");
            }
        });
    }

    if (elements.busForm) {
        elements.busForm.addEventListener("submit", async event => {
            event.preventDefault();
            hideMessage();

            try {
                const formData = new FormData(elements.busForm);
                const data = await getData();

                const id = String(formData.get("id") || "").trim()
                    || createId("BUS");

                const bus = {
                    id,
                    name: String(formData.get("name") || "").trim(),
                    registration: String(formData.get("registration") || "").trim(),
                    capacity: Number(formData.get("capacity")),
                    status: String(formData.get("status") || "Active").trim()
                };

                if (!bus.name || !bus.registration ||
                    !Number.isInteger(bus.capacity) || bus.capacity < 1) {
                    showMessage("Enter a valid bus name, registration and passenger capacity.", "warning");
                    return;
                }

                const index = data.buses.findIndex(item =>
                    String(item.id) === id
                );

                if (index >= 0) {
                    data.buses[index] = {
                        ...data.buses[index],
                        ...bus
                    };
                } else {
                    data.buses.push(bus);
                }

                await saveData("buses", data.buses);
                resetForm(elements.busForm);
                await loadDashboard();

                showMessage(index >= 0
                    ? "Bus information updated successfully."
                    : "New bus added successfully.");

            } catch (error) {
                console.error(error);
                showMessage("Unable to save bus information.", "error");
            }
        });
    }

    if (elements.scheduleForm) {
        elements.scheduleForm.addEventListener("submit", async event => {
            event.preventDefault();
            hideMessage();

            try {
                const formData = new FormData(elements.scheduleForm);
                const data = await getData();

                const id = String(formData.get("id") || "").trim()
                    || createId("SCH");

                const routeId = String(formData.get("routeId") || "");
                const busId = String(formData.get("busId") || "");
                const date = String(formData.get("date") || "");
                const departureTime = String(formData.get("departureTime") || "");
                const arrivalTime = String(formData.get("arrivalTime") || "");
                const status = String(formData.get("status") || "Scheduled");

                const route = data.routes.find(item =>
                    String(item.id) === routeId
                );

                const bus = data.buses.find(item =>
                    String(item.id) === busId
                );

                if (!route || !bus || !date || !departureTime ||
                    !arrivalTime || departureTime >= arrivalTime) {
                    showMessage("Select a valid route, bus, date and travel times.", "warning");
                    return;
                }

                if (String(bus.status).toLowerCase() === "maintenance") {
                    showMessage("This bus is under maintenance and cannot be scheduled.", "warning");
                    return;
                }

                const index = data.schedules.findIndex(item =>
                    String(item.id) === id
                );

                const existingSeats = index >= 0
                    ? data.schedules[index].availableSeats
                    : bus.capacity;

                const schedule = {
                    id,
                    routeId,
                    busId,
                    date,
                    departureTime,
                    arrivalTime,
                    status,
                    availableSeats: Math.min(
                        Number(existingSeats ?? bus.capacity),
                        bus.capacity
                    )
                };

                if (index >= 0) {
                    data.schedules[index] = schedule;
                } else {
                    data.schedules.push(schedule);
                }

                await saveData("schedules", data.schedules);
                resetForm(elements.scheduleForm);
                await loadDashboard();

                showMessage(index >= 0
                    ? "Schedule updated successfully."
                    : "New schedule added successfully.");

            } catch (error) {
                console.error(error);
                showMessage("Unable to save schedule information.", "error");
            }
        });
    }

    async function handleTableAction(event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (!id) return;

        try {
            const data = await getData();

            if (action === "edit-route") {
                const record = data.routes.find(item => String(item.id) === id);
                if (record) {
                    setFormValues(elements.routeForm, record);
                    elements.routeForm.scrollIntoView({ behavior: "smooth" });
                }
                return;
            }

            if (action === "edit-bus") {
                const record = data.buses.find(item => String(item.id) === id);
                if (record) {
                    setFormValues(elements.busForm, record);
                    elements.busForm.scrollIntoView({ behavior: "smooth" });
                }
                return;
            }

            if (action === "edit-schedule") {
                const record = data.schedules.find(item => String(item.id) === id);
                if (record) {
                    setFormValues(elements.scheduleForm, record);
                    elements.scheduleForm.scrollIntoView({ behavior: "smooth" });
                }
                return;
            }

            if (action === "delete-route") {
                const usedBySchedule = data.schedules.some(item =>
                    String(item.routeId) === id
                );

                if (usedBySchedule) {
                    showMessage("This route is used by a schedule. Remove or update those schedules first.", "warning");
                    return;
                }

                if (!window.confirm("Delete this route?")) return;

                const updated = data.routes.filter(item =>
                    String(item.id) !== id
                );

                await saveData("routes", updated);
                await loadDashboard();
                showMessage("Route deleted successfully.");
                return;
            }

            if (action === "delete-bus") {
                const usedBySchedule = data.schedules.some(item =>
                    String(item.busId) === id
                );

                if (usedBySchedule) {
                    showMessage("This bus is assigned to a schedule. Remove or update those schedules first.", "warning");
                    return;
                }

                if (!window.confirm("Delete this bus?")) return;

                const updated = data.buses.filter(item =>
                    String(item.id) !== id
                );

                await saveData("buses", updated);
                await loadDashboard();
                showMessage("Bus deleted successfully.");
                return;
            }

            if (action === "delete-schedule") {
                if (!window.confirm("Delete this schedule?")) return;

                const updated = data.schedules.filter(item =>
                    String(item.id) !== id
                );

                await saveData("schedules", updated);
                await loadDashboard();
                showMessage("Schedule deleted successfully.");
                return;
            }

            if (action === "cancel-booking") {
                if (!window.confirm("Cancel this passenger reservation?")) return;

                const updatedBooking = Shuttle.cancelBooking(id);

                if (!updatedBooking) {
                    showMessage("The reservation could not be cancelled.", "error");
                    return;
                }

                await loadDashboard();
                showMessage("Passenger reservation cancelled.");
            }

        } catch (error) {
            console.error("Administration action failed:", error);
            showMessage("The requested action could not be completed.", "error");
        }
    }

    [
        elements.routesTable,
        elements.busesTable,
        elements.schedulesTable,
        elements.bookingsTable
    ].forEach(table => {
        if (table) {
            table.addEventListener("click", handleTableAction);
        }
    });

    updateAccessView();
});
