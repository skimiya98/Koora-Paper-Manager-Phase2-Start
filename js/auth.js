const $ = (id) => document.getElementById(id);

const form = $("authForm");
const loginTab = $("loginTab");
const registerTab = $("registerTab");

let mode = "login";

const demoUsers = [
    {
        id: 1,
        name: "Alex Morgan",
        email: "user@koora.test",
        password: "user123",
        role: "USER",
        status: "ACTIVE"
    },
    {
        id: 2,
        name: "Jordan Lee",
        email: "admin@koora.test",
        password: "admin123",
        role: "ADMIN",
        status: "ACTIVE"
    }
];

// Normalize user roles
function normalizeRole(role) {
    const value = String(role || "").trim().toUpperCase();

    if (value === "ADMIN") {
        return "ADMIN";
    }

    return "USER";
}

// Normalize account status
function normalizeStatus(status) {
    const value = String(status || "").trim().toUpperCase();

    return value === "INACTIVE" ? "INACTIVE" : "ACTIVE";
}

// Normalize user data
function normalizeUser(user) {
    return {
        ...user,
        id: user.id,
        name: String(user.name || ""),
        email: String(user.email || "").trim().toLowerCase(),
        role: normalizeRole(user.role),
        status: normalizeStatus(user.status)
    };
}

// Load users from Local Storage or JSON
async function getUsers() {
    try {
        const storedUsers = localStorage.getItem("kooraUsers");

        if (storedUsers) {
            const parsedUsers = JSON.parse(storedUsers);

            if (Array.isArray(parsedUsers)) {
                return parsedUsers.map(normalizeUser);
            }
        }

        const response = await fetch("data/users.json");

        if (!response.ok) {
            throw new Error("Unable to load users.json");
        }

        const originalUsers = await response.json();

        if (!Array.isArray(originalUsers)) {
            throw new Error("Invalid users data");
        }

        const normalizedUsers = originalUsers.map(normalizeUser);

        localStorage.setItem(
            "kooraUsers",
            JSON.stringify(normalizedUsers)
        );

        return normalizedUsers;

    } catch (error) {
        console.error("Loading users failed:", error);

        return demoUsers.map(normalizeUser);
    }
}

// Save users
function saveUsers(users) {
    localStorage.setItem(
        "kooraUsers",
        JSON.stringify(users)
    );
}

// Change login/register mode
function setMode(nextMode) {
    mode = nextMode;

    const registering = mode === "register";

    $("nameField").hidden = !registering;
    $("roleField").hidden = !registering;
    $("forgotLink").hidden = registering;

    $("formTitle").textContent = registering
        ? "Create your account"
        : "Sign in to your account";

    $("formSubtitle").textContent = registering
        ? "Set up your research workspace in a few steps."
        : "Enter your details to continue to your workspace.";

    $("submitButton").innerHTML = registering
        ? 'Create account <span>→</span>'
        : 'Sign in <span>→</span>';

    loginTab.classList.toggle("active", !registering);
    registerTab.classList.toggle("active", registering);

    loginTab.setAttribute("aria-selected", String(!registering));
    registerTab.setAttribute("aria-selected", String(registering));

    $("formMessage").textContent = "";
    $("formMessage").className = "form-message";
}

loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

// Show / hide password
$("togglePassword").addEventListener("click", () => {
    const input = $("password");
    const showing = input.type === "text";

    input.type = showing ? "password" : "text";

    $("togglePassword").textContent = showing ? "Show" : "Hide";

    $("togglePassword").setAttribute(
        "aria-label",
        showing ? "Show password" : "Hide password"
    );
});

// Display form messages
function showMessage(message, type) {
    $("formMessage").textContent = message;
    $("formMessage").className = `form-message ${type}`;
}

// Enter dashboard
function enterWorkspace(user) {
    const normalizedUser = normalizeUser(user);

    localStorage.setItem(
        "kooraSession",
        JSON.stringify({
            id: normalizedUser.id,
            name: normalizedUser.name,
            email: normalizedUser.email,
            role: normalizedUser.role,
            status: normalizedUser.status
        })
    );

    window.location.href = "pages/dashboard.html";
}

// Login / Register
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = $("email").value.trim().toLowerCase();
    const password = $("password").value;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return showMessage(
            "Enter a valid email address.",
            "error"
        );
    }

    if (mode === "register") {
        const name = $("fullName").value.trim();

        if (name.length < 2) {
            return showMessage(
                "Please enter your full name.",
                "error"
            );
        }

        if (password.length < 6) {
            return showMessage(
                "Password must contain at least 6 characters.",
                "error"
            );
        }

        const users = await getUsers();

        if (users.some(user => user.email === email)) {
            return showMessage(
                "An account with this email already exists.",
                "error"
            );
        }

        const user = normalizeUser({
            id: Date.now(),
            name,
            email,
            password,
            role: $("role").value,
            status: "ACTIVE"
        });

        users.push(user);

        saveUsers(users);

        showMessage(
            "Account created. Opening your workspace…",
            "success"
        );

        setTimeout(() => {
            enterWorkspace(user);
        }, 450);

        return;
    }

    const users = await getUsers();

    const user = users.find(item =>
        item.email === email &&
        item.password === password &&
        normalizeStatus(item.status) === "ACTIVE"
    );

    if (!user) {
        return showMessage(
            "Email or password is incorrect, or the account is inactive.",
            "error"
        );
    }

    enterWorkspace(user);
});

// Demo login buttons
document.querySelectorAll("[data-demo]").forEach(button => {
    button.addEventListener("click", () => {
        const role = normalizeRole(button.dataset.demo);

        const user = demoUsers.find(
            item => item.role === role
        );

        if (user) {
            enterWorkspace(user);
        }
    });
});

// Forgot password
$("forgotLink").addEventListener("click", event => {
    event.preventDefault();

    showMessage(
        "Password recovery will be connected to the backend in a later phase.",
        "error"
    );
});