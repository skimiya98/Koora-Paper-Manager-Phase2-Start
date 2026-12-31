
/* ==========================================
   Koora Paper Manager - Dashboard
   ========================================== */

// 1. Get user session
function getSession() {
    try {
        const session = JSON.parse(
            localStorage.getItem("kooraSession")
        );

        if (
            !session ||
            typeof session.name !== "string" ||
            !session.name.trim()
        ) {
            return null;
        }

        return session;

    } catch (error) {
        console.error("Session error:", error);
        return null;
    }
}

const session = getSession();

if (!session) {
    window.location.href = "../index.html";

} else {

    // 2. Display user information
    const userName = document.getElementById("userName");
    const userRole = document.getElementById("userRole");
    const avatarInitials = document.getElementById("avatarInitials");
    const welcomeTitle = document.getElementById("welcomeTitle");
    const adminLabel = document.getElementById("adminLabel");

    const nameParts = session.name.trim().split(/\s+/);
    const firstName = nameParts[0];

    if (userName) {
        userName.textContent = session.name;
    }

    if (userRole) {
        userRole.textContent =
            session.role === "ADMIN" ? "Administrator" : "Member";
    }

    if (avatarInitials) {
        avatarInitials.textContent = nameParts
            .map(part => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
    }

    if (welcomeTitle) {
        welcomeTitle.textContent = `Good to see you, ${firstName}.`;
    }

    // 3. Admin navigation visibility
    if (session.role === "ADMIN") {

        if (adminLabel) {
            adminLabel.hidden = false;
        }

        document.querySelectorAll(".admin-only").forEach(element => {
            element.hidden = false;
        });
    }

    // 4. Navigation links
    const sideLinks = document.querySelectorAll(
        ".side-nav > a.nav-link"
    );

    const sideRoutes = [
        "dashboard.html",
        "papers.html",
        "add-paper.html",
        "papers.html",
        "tags.html",
        "users.html",
        "reports.html"
    ];

    sideLinks.forEach((link, index) => {
        if (sideRoutes[index]) {
            link.href = sideRoutes[index];
        }
    });

    // 5. Main Add Paper button
    const mainAddButton = document.querySelector(
        ".welcome-row > a.btn"
    );

    if (mainAddButton) {
        mainAddButton.href = "add-paper.html";
    }

    // 6. Recently added papers - View library
    const viewLibraryButton = document.querySelector(
        ".recent-panel .panel-heading a"
    );

    if (viewLibraryButton) {
        viewLibraryButton.href = "papers.html";
    }

    // 7. Quick actions
    const quickActions = document.querySelectorAll(
        ".quick-action"
    );

    const quickRoutes = [
        "add-paper.html",
        "papers.html",
        "tags.html"
    ];

    quickActions.forEach((link, index) => {
        if (quickRoutes[index]) {
            link.href = quickRoutes[index];
        }
    });

    // 8. Sign out
    const signOutButton = document.getElementById("signOut");

    if (signOutButton) {
        signOutButton.addEventListener("click", () => {
            localStorage.removeItem("kooraSession");
            window.location.href = "../index.html";
        });
    }

    // 9. Mobile sidebar
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("sidebarScrim");
    const menuToggle = document.getElementById("menuToggle");

    function closeSidebar() {
        if (sidebar) {
            sidebar.classList.remove("is-open");
        }

        if (scrim) {
            scrim.classList.remove("is-visible");
        }
    }

    if (menuToggle && sidebar && scrim) {

        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("is-open");
            scrim.classList.toggle("is-visible");
        });

        scrim.addEventListener("click", closeSidebar);
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    // 10. Close sidebar after navigation
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", closeSidebar);
    });

}
