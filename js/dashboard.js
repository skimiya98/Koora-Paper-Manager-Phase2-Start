const session = (() => {
  try { return JSON.parse(localStorage.getItem("kooraSession")); } catch { return null; }
})();
if (!session) window.location.href = "../index.html";
else {
  document.getElementById("userName").textContent = session.name;
  document.getElementById("userRole").textContent = session.role === "ADMIN" ? "Administrator" : "Member";
  document.getElementById("avatarInitials").textContent = session.name.split(/\s+/).map(x => x[0]).slice(0,2).join("").toUpperCase();
  document.getElementById("welcomeTitle").textContent = `Good to see you, ${session.name.split(" ")[0]}.`;
  if (session.role === "ADMIN") {
    document.getElementById("adminLabel").hidden = false;
    document.querySelectorAll(".admin-only").forEach(item => item.hidden = false);
  }
}
document.getElementById("signOut").addEventListener("click", () => {
  localStorage.removeItem("kooraSession");
  window.location.href = "../index.html";
});
const sidebar = document.getElementById("sidebar");
const scrim = document.getElementById("sidebarScrim");
function closeSidebar(){sidebar.classList.remove("is-open");scrim.classList.remove("is-visible");}
document.getElementById("menuToggle").addEventListener("click", () => {
  sidebar.classList.toggle("is-open");scrim.classList.toggle("is-visible");
});
scrim.addEventListener("click", closeSidebar);
document.addEventListener("keydown", event => { if(event.key === "Escape") closeSidebar(); });
