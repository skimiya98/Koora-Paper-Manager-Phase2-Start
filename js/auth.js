const $ = (id) => document.getElementById(id);
const form = $("authForm");
const loginTab = $("loginTab");
const registerTab = $("registerTab");
let mode = "login";

const demoUsers = [
  { id: 1, name: "Alex Morgan", email: "user@koora.test", password: "user123", role: "USER", status: "ACTIVE" },
  { id: 2, name: "Jordan Lee", email: "admin@koora.test", password: "admin123", role: "ADMIN", status: "ACTIVE" }
];

function setMode(nextMode) {
  mode = nextMode;
  const registering = mode === "register";
  $("nameField").hidden = !registering;
  $("roleField").hidden = !registering;
  $("forgotLink").hidden = registering;
  $("formTitle").textContent = registering ? "Create your account" : "Sign in to your account";
  $("formSubtitle").textContent = registering ? "Set up your research workspace in a few steps." : "Enter your details to continue to your workspace.";
  $("submitButton").innerHTML = registering ? 'Create account <span>→</span>' : 'Sign in <span>→</span>';
  loginTab.classList.toggle("active", !registering);
  registerTab.classList.toggle("active", registering);
  loginTab.setAttribute("aria-selected", String(!registering));
  registerTab.setAttribute("aria-selected", String(registering));
  $("formMessage").textContent = "";
  $("formMessage").className = "form-message";
}
loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

$("togglePassword").addEventListener("click", () => {
  const input = $("password");
  const showing = input.type === "text";
  input.type = showing ? "password" : "text";
  $("togglePassword").textContent = showing ? "Show" : "Hide";
  $("togglePassword").setAttribute("aria-label", showing ? "Show password" : "Hide password");
});

function showMessage(message, type) {
  $("formMessage").textContent = message;
  $("formMessage").className = `form-message ${type}`;
}
function enterWorkspace(user) {
  localStorage.setItem("kooraSession", JSON.stringify({
    id: user.id, name: user.name, email: user.email, role: user.role
  }));
  window.location.href = "pages/dashboard.html";
}
function getUsers() {
  try { return JSON.parse(localStorage.getItem("kooraUsers")) || demoUsers; }
  catch { return demoUsers; }
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  const users = getUsers();

  if (mode === "register") {
    const name = $("fullName").value.trim();
    if (name.length < 2) return showMessage("Please enter your full name.", "error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showMessage("Enter a valid email address.", "error");
    if (password.length < 6) return showMessage("Password must contain at least 6 characters.", "error");
    if (users.some(user => user.email.toLowerCase() === email)) return showMessage("An account with this email already exists.", "error");
    const user = { id: Date.now(), name, email, password, role: $("role").value, status: "ACTIVE" };
    const updated = [...users, user];
    localStorage.setItem("kooraUsers", JSON.stringify(updated));
    showMessage("Account created. Opening your workspace…", "success");
    setTimeout(() => enterWorkspace(user), 450);
    return;
  }

  const user = users.find(item => item.email.toLowerCase() === email && item.password === password && item.status === "ACTIVE");
  if (!user) return showMessage("Email or password is incorrect, or the account is inactive.", "error");
  enterWorkspace(user);
});

document.querySelectorAll("[data-demo]").forEach(button => {
  button.addEventListener("click", () => {
    const role = button.dataset.demo;
    enterWorkspace(demoUsers.find(user => user.role === role));
  });
});
$("forgotLink").addEventListener("click", event => {
  event.preventDefault();
  showMessage("Password recovery will be connected to the backend in a later phase.", "error");
});
