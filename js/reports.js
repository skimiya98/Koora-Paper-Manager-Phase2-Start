
async function loadJSON(path) {
    try {
        const response = await fetch(path);

        if (!response.ok) {
            throw new Error("Could not load " + path);
        }

        const data = await response.json();

        return Array.isArray(data) ? data : [];

    } catch (error) {
        console.error(error);
        return [];
    }
}

function getLocalData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);

        if (!saved) return fallback;

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed) ? parsed : fallback;

    } catch {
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

function addRows(elementId, rows, emptyMessage, columnCount) {
    const element = document.getElementById(elementId);

    if (!element) return;

    if (!rows.length) {
        element.innerHTML = `
            <tr>
                <td colspan="${columnCount}">${emptyMessage}</td>
            </tr>
        `;
        return;
    }

    element.innerHTML = rows.join("");
}

async function loadReports() {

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

    const users = getLocalData("kooraUsers", originalUsers);

    const localPapers = getLocalData("kooraLocalPapers", []);

    const localTags = getLocalData("kooraLocalTags", []);

    const papers = [
        ...originalPapers.filter(p => !p.isDeleted),
        ...localPapers.filter(p => !p.isDeleted)
    ];

    const tags = [
        ...originalTags,
        ...localTags
    ];

    // 1. User Report

    const activeUsers = users.filter(
        user => user.status === "Active"
    ).length;

    document.getElementById("totalUsers").textContent =
        users.length;

    document.getElementById("activeUsers").textContent =
        activeUsers;

    document.getElementById("inactiveUsers").textContent =
        users.length - activeUsers;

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
        paper => paper.visibility === "PUBLIC"
    ).length;

    document.getElementById("totalPapers").textContent =
        papers.length;

    document.getElementById("publicPapers").textContent =
        publicPapers;

    document.getElementById("privatePapers").textContent =
        papers.length - publicPapers;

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

    const activities = getLocalData("kooraActivityLog", []);

    const activityRows = activities.map(activity => `
        <tr>
            <td>${escapeHTML(activity.user)}</td>
            <td>${escapeHTML(activity.action)}</td>
            <td>${escapeHTML(activity.date)}</td>
        </tr>
    `);

    addRows(
        "activityReport",
        activityRows,
        "No activities have been recorded yet.",
        3
    );

    // 4. Categories Report

    document.getElementById("totalCategories").textContent =
        categories.length;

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

    document.getElementById("totalTags").textContent =
        tags.length;

    addRows(
        "tagsReport",
        tags.map(tag => {

            const count = papers.filter(
                paper =>
                    Array.isArray(paper.tagIds) &&
                    paper.tagIds.some(
                        id => Number(id) === Number(tag.id)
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
}

document.addEventListener("DOMContentLoaded", loadReports);
