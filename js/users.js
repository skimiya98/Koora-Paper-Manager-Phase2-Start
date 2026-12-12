
let users = [];

async function loadUsers() {
    try {
        const response = await fetch("../data/users.json");
        if (!response.ok) throw new Error("Users file not found");

        const originalUsers = await response.json();

        users = JSON.parse(
            localStorage.getItem("kooraUsers")
        ) || originalUsers;

        renderUsers();
    } catch (error) {
        console.error(error);
        document.getElementById("usersTableBody").innerHTML =
            '<tr><td colspan="5">Unable to load users.</td></tr>';
    }
}

function saveUsers() {
    localStorage.setItem("kooraUsers", JSON.stringify(users));
}

function renderUsers() {
    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const filtered = users.filter(user =>
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search)
    );

    document.getElementById("usersTableBody").innerHTML =
        filtered.map(user => `
            <tr>
                <td>${escapeHTML(user.name)}</td>
                <td>${escapeHTML(user.email)}</td>
                <td>
                    <select onchange="changeRole(${user.id}, this.value)"
                        ${Number(user.id) === 1 ? "disabled" : ""}>
                        <option value="Admin" ${user.role === "Admin" ? "selected" : ""}>Admin</option>
                        <option value="Researcher" ${user.role === "Researcher" ? "selected" : ""}>Researcher</option>
                    </select>
                </td>
                <td class="${user.status === "Active" ? "status-active" : "status-inactive"}">
                    ${escapeHTML(user.status)}
                </td>
                <td>
                    <button class="action-button"
                        onclick="toggleStatus(${user.id})">
                        ${user.status === "Active" ? "Deactivate" : "Activate"}
                    </button>
                </td>
            </tr>
        `).join("") || '<tr><td colspan="5">No users found.</td></tr>';

    document.getElementById("totalUsers").textContent = users.length;
    document.getElementById("activeUsers").textContent =
        users.filter(user => user.status === "Active").length;
    document.getElementById("inactiveUsers").textContent =
        users.filter(user => user.status !== "Active").length;
}

function changeRole(id, role) {
    const user = users.find(user => Number(user.id) === Number(id));

    if (!user || Number(user.id) === 1) return;

    if (user.role !== role) {
        user.role = role;
        saveUsers();
        renderUsers();
    }
}

function toggleStatus(id) {
    const user = users.find(user => Number(user.id) === Number(id));

    if (!user || Number(user.id) === 1) return;

    user.status = user.status === "Active" ? "Inactive" : "Active";

    saveUsers();
    renderUsers();
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

document.getElementById("searchInput")
    .addEventListener("input", renderUsers);

document.addEventListener("DOMContentLoaded", loadUsers);
