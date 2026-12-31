
"use strict";

async function loadJSON(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error("Could not load " + path);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
}

function getLocalData(key, fallback = []) {
    try {
        const saved = localStorage.getItem(key);

        if (!saved) return fallback;

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed) ? parsed : fallback;

    } catch (error) {
        console.error(`Error reading ${key}:`, error);
        return fallback;
    }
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

function setText(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = value;
    }
}

function addRows(elementId, rows, emptyMessage, columnCount) {
    const element = document.getElementById(elementId);

    if (!element) return;

    if (!rows.length) {
        element.innerHTML = `
            <tr>
                <td colspan="${columnCount}">
                    ${escapeHTML(emptyMessage)}
                </td>
            </tr>
        `;
        return;
    }

    element.innerHTML = rows.join("");
}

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

function formatDate(value) {
    if (!value) return "Unknown date";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString();
}

async function loadReports() {
    try {
        const [
            originalUsers,
            originalPapers,
            categories,
            originalTags
        ] = await Promise.all([
            loadJSON("../data/users.json"),
            loadJSON("../data/papers.json"),
            loadJSON("../data/categories.json"),
            loadJSON("../data/tags.json")
        ]);

        // Merge Users
        const localUsers = getLocalData("kooraUsers");

        const users = mergeById(
            originalUsers,
            localUsers
        );

        // Merge Papers
        const localPapers = getLocalData("kooraLocalPapers");

        const papers = mergeById(
            originalPapers,
            localPapers
        ).filter(paper => paper.isDeleted !== true);

        // Merge Tags
        const localTags = getLocalData("kooraLocalTags");
        const deletedTagIds = getLocalData("kooraDeletedTagIds");
        const tagOverrides = getLocalData("kooraTagOverrides");

        const overrideMap = new Map(
            tagOverrides
                .filter(tag => tag && tag.id !== undefined)
                .map(tag => [String(tag.id), tag.name])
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

        // 1. User Report
        const activeUsers = users.filter(
            user => String(user.status || "").toUpperCase() === "ACTIVE"
        ).length;

        const inactiveUsers = users.length - activeUsers;

        setText("totalUsers", users.length);
        setText("activeUsers", activeUsers);
        setText("inactiveUsers", inactiveUsers);

        addRows(
            "usersReport",
            users.map(user => `
                <tr>
                    <td>${escapeHTML(user.name)}</td>
                    <td>${escapeHTML(user.email)}</td>
                    <td>${escapeHTML(user.role)}</td>
                    <td>${escapeHTML(user.status)}</td>
                </tr>
            `),
            "No users found.",
            4
        );

        // 2. Paper Report
        const publicPapers = papers.filter(
            paper => String(paper.visibility || "").toUpperCase() === "PUBLIC"
        ).length;

        const privatePapers = papers.filter(
            paper => String(paper.visibility || "").toUpperCase() === "PRIVATE"
        ).length;

        setText("totalPapers", papers.length);
        setText("publicPapers", publicPapers);
        setText("privatePapers", privatePapers);

        addRows(
            "papersReport",
            papers.map(paper => `
                <tr>
                    <td>${escapeHTML(paper.title)}</td>
                    <td>${escapeHTML(
                        Array.isArray(paper.authors)
                            ? paper.authors.join(", ")
                            : paper.authors
                    )}</td>
                    <td>${escapeHTML(paper.year)}</td>
                    <td>${escapeHTML(paper.visibility)}</td>
                </tr>
            `),
            "No papers found.",
            4
        );

        // 3. User Activity Report
        const activities = getLocalData("kooraActivityLog");

        const sortedActivities = [...activities].sort(
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        );

        addRows(
            "activityReport",
            sortedActivities.map(activity => `
                <tr>
                    <td>${escapeHTML(activity.user)}</td>
                    <td>${escapeHTML(activity.action)}</td>
                    <td>${escapeHTML(formatDate(activity.date))}</td>
                </tr>
            `),
            "No activities have been recorded yet.",
            3
        );

        // 4. Categories Report
        setText("totalCategories", categories.length);

        addRows(
            "categoriesReport",
            categories.map(category => {
                const count = papers.filter(
                    paper =>
                        Number(paper.categoryId) === Number(category.id)
                ).length;

                return `
                    <tr>
                        <td>${escapeHTML(category.name)}</td>
                        <td>${count}</td>
                    </tr>
                `;
            }),
            "No categories found.",
            2
        );

        // 5. Tags Report
        setText("totalTags", tags.length);

        addRows(
            "tagsReport",
            tags.map(tag => {
                const count = papers.filter(
                    paper =>
                        Array.isArray(paper.tagIds) &&
                        paper.tagIds.some(
                            id => String(id) === String(tag.id)
                        )
                ).length;

                return `
                    <tr>
                        <td>${escapeHTML(tag.name)}</td>
                        <td>${count}</td>
                    </tr>
                `;
            }),
            "No tags found.",
            2
        );

    } catch (error) {
        console.error("Reports Loading Error:", error);

        const container = document.querySelector(".reports-container");

        if (container) {
            const errorMessage = document.createElement("p");
            errorMessage.textContent =
                "Could not load reports. Please check the data files and use Live Server.";

            errorMessage.style.color = "red";
            container.prepend(errorMessage);
        }
    }
}

document.addEventListener("DOMContentLoaded", loadReports);
