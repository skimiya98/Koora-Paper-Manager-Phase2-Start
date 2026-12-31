
"use strict";

const totalUsersElement = document.getElementById("totalUsers");
const totalPapersElement = document.getElementById("totalPapers");
const publicPapersElement = document.getElementById("publicPapers");
const privatePapersElement = document.getElementById("privatePapers");
const pendingSuggestionsElement = document.getElementById("pendingSuggestions");
const totalTagsElement = document.getElementById("totalTags");

const activityList = document.getElementById("activityList");
const refreshActivityBtn = document.getElementById("refreshActivityBtn");

// Check admin access
function checkAdminAccess() {
    try {
        const session = JSON.parse(
            localStorage.getItem("kooraSession") || "null"
        );

        if (!session) {
            window.location.href = "../index.html";
            return false;
        }

        if (String(session.role || "").toUpperCase() !== "ADMIN") {
            alert("Access denied. Admin privileges are required.");
            window.location.href = "dashboard.html";
            return false;
        }

        return true;
    } catch (error) {
        console.error("Session Error:", error);
        window.location.href = "../index.html";
        return false;
    }
}

// Read JSON files
async function loadJSON(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error("Could not load " + path);
    }

    const data = await response.json();

    return Array.isArray(data) ? data : [];
}

// Read Local Storage safely
function getLocalData(key, fallback = []) {
    try {
        const parsed = JSON.parse(
            localStorage.getItem(key) || "null"
        );

        return Array.isArray(parsed) ? parsed : fallback;
    } catch (error) {
        console.error(`Error reading ${key}:`, error);
        return fallback;
    }
}

// Escape HTML
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Merge records using ID.
// Local records take precedence over JSON records.
function mergeById(originalItems, localItems) {
    const result = new Map();

    [...originalItems, ...localItems].forEach(item => {
        if (!item || item.id === undefined || item.id === null) {
            return;
        }

        result.set(String(item.id), item);
    });

    return Array.from(result.values());
}

// Load dashboard statistics
async function loadAdminDashboard() {
    if (!checkAdminAccess()) return;

    try {
        const [
            originalUsers,
            originalPapers,
            originalTags
        ] = await Promise.all([
            loadJSON("../data/users.json"),
            loadJSON("../data/papers.json"),
            loadJSON("../data/tags.json")
        ]);

        // Users
        const localUsers = getLocalData("kooraUsers", originalUsers);
        const users = mergeById(originalUsers, localUsers);

        // Papers
        const localPapers = getLocalData("kooraLocalPapers");
        const papers = mergeById(originalPapers, localPapers)
            .filter(paper => paper.isDeleted !== true);

        // Tags
        const localTags = getLocalData("kooraLocalTags");
        const deletedTagIds = getLocalData("kooraDeletedTagIds");
        const overrides = getLocalData("kooraTagOverrides");

        const overrideMap = new Map(
            overrides
                .filter(item => item && item.id !== undefined)
                .map(item => [String(item.id), item.name])
        );

        const updatedOriginalTags = originalTags.map(tag => ({
            ...tag,
            name: overrideMap.get(String(tag.id)) ?? tag.name
        }));

        const allTags = mergeById(
            updatedOriginalTags,
            localTags
        );

        const deletedIds = new Set(
            deletedTagIds.map(String)
        );

        const tags = allTags.filter(
            tag => !deletedIds.has(String(tag.id))
        );

        // Suggestions
        const suggestions = getLocalData("kooraTagSuggestions");

        const pendingSuggestions = suggestions.filter(suggestion =>
            !suggestion.status ||
            String(suggestion.status).toUpperCase() === "PENDING"
        );

        // Paper statistics
        const publicPapers = papers.filter(
            paper =>
                String(paper.visibility || "").toUpperCase() === "PUBLIC"
        );

        const privatePapers = papers.filter(
            paper =>
                String(paper.visibility || "").toUpperCase() === "PRIVATE"
        );

        // Update dashboard
        if (totalUsersElement) {
            totalUsersElement.textContent = users.length;
        }

        if (totalPapersElement) {
            totalPapersElement.textContent = papers.length;
        }

        if (publicPapersElement) {
            publicPapersElement.textContent = publicPapers.length;
        }

        if (privatePapersElement) {
            privatePapersElement.textContent = privatePapers.length;
        }

        if (pendingSuggestionsElement) {
            pendingSuggestionsElement.textContent =
                pendingSuggestions.length;
        }

        if (totalTagsElement) {
            totalTagsElement.textContent = tags.length;
        }

    } catch (error) {
        console.error("Dashboard Error:", error);

        const statsGrid = document.querySelector(".stats-grid");

        if (statsGrid) {
            statsGrid.innerHTML = `
                <p>Could not load dashboard data. Please use Live Server.</p>
            `;
        }
    }
}

// Format activity date
function formatActivityDate(dateValue) {
    if (!dateValue) {
        return "Unknown date";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return escapeHtml(dateValue);
    }

    return date.toLocaleString();
}

// Load and display Activity Log
function loadActivityLog() {
    if (!activityList) return;

    try {
        const activities = getLocalData("kooraActivityLog");

        if (activities.length === 0) {
            activityList.innerHTML = `
                <p class="activity-empty">
                    No activities recorded yet.
                </p>
            `;
            return;
        }

        const sortedActivities = [...activities].sort((a, b) => {
            return new Date(b.date || 0) - new Date(a.date || 0);
        });

        activityList.innerHTML = sortedActivities
            .slice(0, 10)
            .map(activity => `
                <div class="activity-item">
                    <div class="activity-main">
                        <strong>
                            ${escapeHtml(activity.action || "Activity")}
                        </strong>

                        <div class="activity-details">
                            ${escapeHtml(activity.details || "")}
                        </div>

                        <div class="activity-details">
                            User:
                            ${escapeHtml(activity.user || "Unknown User")}
                            |
                            Role:
                            ${escapeHtml(activity.role || "UNKNOWN")}
                        </div>
                    </div>

                    <div class="activity-meta">
                        ${formatActivityDate(activity.date)}
                    </div>
                </div>
            `)
            .join("");

    } catch (error) {
        console.error("Activity Log Display Error:", error);

        activityList.innerHTML = `
            <p class="activity-empty">
                Unable to load activities.
            </p>
        `;
    }
}

// Refresh Activity Log
if (refreshActivityBtn) {
    refreshActivityBtn.addEventListener("click", loadActivityLog);
}

// Initialize
loadAdminDashboard();
loadActivityLog();
