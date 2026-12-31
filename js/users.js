let users = [];

// Normalize user role
function normalizeRole(role) {
    const value = String(role || "").trim().toUpperCase();

    return value === "ADMIN" ? "ADMIN" : "USER";
}

// Normalize user status
function normalizeStatus(status) {
    const value = String(status || "").trim().toUpperCase();

    return value === "INACTIVE" ? "INACTIVE" : "ACTIVE";
}

// Normalize user object
function normalizeUser(user) {
    return {
        ...user,
        name: String(user.name || ""),
        email: String(user.email || "").trim().toLowerCase(),
        role: normalizeRole(user.role),
        status: normalizeStatus(user.status)
    };
}

// Get current session
function getCurrentSession() {
    try {
        return JSON.parse(localStorage.getItem("kooraSession"));
    } catch {
        return null;
    }
}

// Load users
async function loadUsers() {
    try {
        const response = await fetch("../data/users.json");

        if (!response.ok) {
            throw new Error("Users file not found");
        }

        const originalUsers = await response.json();

        if (!Array.isArray(originalUsers)) {
            throw new Error("Invalid users data");
        }

        const storedUsers = localStorage.getItem("kooraUsers");

        if (storedUsers) {
            const parsedUsers = JSON.parse(storedUsers);

            users = Array.isArray(parsedUsers)
                ? parsedUsers.map(normalizeUser)
                : originalUsers.map(normalizeUser);
        } else {
            users = originalUsers.map(normalizeUser);
        }

        saveUsers();
        renderUsers();

    } catch (error) {
        console.error("Loading users failed:", error);

        document.getElementById("usersTableBody").innerHTML =
            '<tr><td colspan="5">Unable to load users.</td></tr>';
    }
}

// Save users
function saveUsers() {
    localStorage.setItem(
        "kooraUsers",
        JSON.stringify(users)
    );
}

// Render users
function renderUsers() {
    const searchInput = document.getElementById("searchInput");
    const tableBody = document.getElementById("usersTableBody");

    if (!searchInput || !tableBody) return;

    const search = searchInput.value.trim().toLowerCase();

    const filtered = users.filter(user =>
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search)
    );

    tableBody.innerHTML = filtered.map(user => {
        const isCurrentUser = isSameUser(
            user,
            getCurrentSession()
        );

        return `
            <tr>
                <td>${escapeHTML(user.name)}</td>

                <td>${escapeHTML(user.email)}</td>

                <td>
                    <select
                        onchange="changeRole('${escapeHTML(String(user.id))}', this.value)"
                        ${isCurrentUser ? "disabled" : ""}
                    >
                        <option value="ADMIN"
                            ${user.role === "ADMIN" ? "selected" : ""}>
                            Admin
                        </option>

                        <option value="USER"
                            ${user.role === "USER" ? "selected" : ""}>
                            Researcher
                        </option>
                    </select>
                </td>

                <td class="${user.status === "ACTIVE"
                    ? "status-active"
                    : "status-inactive"}">
                    ${user.status === "ACTIVE" ? "Active" : "Inactive"}
                </td>

                <td>
                    <button
                        class="action-button"
                        onclick="toggleStatus('${escapeHTML(String(user.id))}')"
                        ${isCurrentUser ? "disabled" : ""}
                    >
                        ${user.status === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
                    </button>
                </td>
            </tr>
        `;
    }).join("") || '<tr><td colspan="5">No users found.</td></tr>';

    document.getElementById("totalUsers").textContent = users.length;

    document.getElementById("activeUsers").textContent =
        users.filter(user => user.status === "ACTIVE").length;

    document.getElementById("inactiveUsers").textContent =
        users.filter(user => user.status === "INACTIVE").length;
}

// Check whether two users are the same
function isSameUser(user, session) {
    if (!user || !session) return false;

    return String(user.id) === String(session.id) ||
        user.email === String(session.email || "").toLowerCase();
}

// Check if another active admin will remain
function canRemoveAdminRole(user) {
    if (user.role !== "ADMIN") return true;

    const activeAdmins = users.filter(item =>
        item.role === "ADMIN" &&
        item.status === "ACTIVE"
    );

    return activeAdmins.length > 1;
}

// Change role
function changeRole(id, role) {
    const user = users.find(
        item => String(item.id) === String(id)
    );

    if (!user) return;

    if (isSameUser(user, getCurrentSession())) {
        alert("You cannot change your own role.");
        renderUsers();
        return;
    }

    const newRole = normalizeRole(role);

    if (user.role === newRole) return;

    if (
        user.role === "ADMIN" &&
        newRole !== "ADMIN" &&
        !canRemoveAdminRole(user)
    ) {
        alert("The system must have at least one active administrator.");
        renderUsers();
        return;
    }

    user.role = newRole;

    saveUsers();
    renderUsers();
}

// Activate / Deactivate user
function toggleStatus(id) {
    const user = users.find(
        item => String(item.id) === String(id)
    );

    if (!user) return;

    if (isSameUser(user, getCurrentSession())) {
        alert("You cannot deactivate your own account.");
        return;
    }

    if (
        user.role === "ADMIN" &&
        user.status === "ACTIVE"
    ) {
        const activeAdmins = users.filter(item =>
            item.role === "ADMIN" &&
            item.status === "ACTIVE"
        );

        if (activeAdmins.length <= 1) {
            alert("The system must have at least one active administrator.");
            return;
        }
    }

    user.status = user.status === "ACTIVE"
        ? "INACTIVE"
        : "ACTIVE";

    saveUsers();
    renderUsers();
}

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Initialize page
document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("searchInput");

    if (searchInput) {
        searchInput.addEventListener("input", renderUsers);
    }

    loadUsers();
});