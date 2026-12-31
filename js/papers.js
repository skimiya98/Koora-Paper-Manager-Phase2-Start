
const papersUrl = "../data/papers.json";
const categoriesUrl = "../data/categories.json";
const tagsUrl = "../data/tags.json";

let papers = [];
let categories = [];
let tags = [];

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const tagFilter = document.getElementById("tagFilter");
const visibilityFilter = document.getElementById("visibilityFilter");
const resultCount = document.getElementById("resultCount");
const paperList = document.getElementById("paperList");
const addPaperBtn = document.getElementById("addPaperBtn");

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getSession() {
    try {
        return JSON.parse(localStorage.getItem("kooraSession"));
    } catch {
        return null;
    }
}

function normalizeVisibility(value) {
    return String(value || "PRIVATE").toUpperCase();
}

function isAdmin(session) {
    return String(session?.role || "").toUpperCase() === "ADMIN";
}

function canViewPaper(paper, session) {
    if (!session || paper.isDeleted === true) return false;

    const visibility = normalizeVisibility(paper.visibility);

    if (isAdmin(session)) return true;
    if (visibility === "PUBLIC") return true;

    return String(paper.ownerId) === String(session.id);
}

async function loadData() {
    try {
        const session = getSession();

        if (!session) {
            window.location.href = "../index.html";
            return;
        }

        const [papersResponse, categoriesResponse, tagsResponse] =
            await Promise.all([
                fetch(papersUrl),
                fetch(categoriesUrl),
                fetch(tagsUrl)
            ]);

        if (!papersResponse.ok ||
            !categoriesResponse.ok ||
            !tagsResponse.ok) {
            throw new Error("Could not load JSON files.");
        }

        const originalPapers = await papersResponse.json();
        categories = await categoriesResponse.json();
        tags = await tagsResponse.json();

        const savedPapers = JSON.parse(
            localStorage.getItem("kooraLocalPapers") || "[]"
        );

        papers = [
            ...(Array.isArray(originalPapers) ? originalPapers : []),
            ...(Array.isArray(savedPapers) ? savedPapers : [])
        ];

        loadFilters();
        renderPapers();

    } catch (error) {
        console.error(error);

        if (paperList) {
            paperList.innerHTML =
                "<p>Unable to load papers. Check JSON files and Live Server.</p>";
        }
    }
}

function addFilterOptions(select, items) {
    if (!select) return;

    items.forEach(item => {
        const exists = Array.from(select.options).some(
            option => option.value == item.id
        );

        if (!exists) {
            select.add(new Option(item.name, item.id));
        }
    });
}

function loadFilters() {
    addFilterOptions(categoryFilter, categories);
    addFilterOptions(tagFilter, tags);
}

function renderPapers() {
    if (!paperList) return;

    const session = getSession();

    if (!session) {
        window.location.href = "../index.html";
        return;
    }

    const searchText = (searchInput?.value || "").toLowerCase().trim();
    const selectedCategory = categoryFilter?.value || "all";
    const selectedTag = tagFilter?.value || "all";
    const selectedVisibility = visibilityFilter?.value || "all";

    const filteredPapers = papers.filter(paper => {
        // Access control is applied before user-selected filters.
        if (!canViewPaper(paper, session)) return false;

        const searchableText = [
            paper.title,
            paper.abstract,
            (paper.authors || []).join(" "),
            paper.doi,
            paper.ownerName
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            !selectedCategory ||
            String(paper.categoryId) === String(selectedCategory);

        const matchesTag =
            selectedTag === "all" ||
            !selectedTag ||
            (paper.tagIds || []).some(
                id => String(id) === String(selectedTag)
            );

        const matchesVisibility =
            selectedVisibility === "all" ||
            !selectedVisibility ||
            normalizeVisibility(paper.visibility) ===
                normalizeVisibility(selectedVisibility);

        return matchesSearch &&
            matchesCategory &&
            matchesTag &&
            matchesVisibility;
    });

    if (resultCount) {
        resultCount.textContent =
            `${filteredPapers.length} papers found`;
    }

    if (filteredPapers.length === 0) {
        paperList.innerHTML = "<p>No papers found.</p>";
        return;
    }

    paperList.innerHTML = filteredPapers.map(paper => {
        const category = categories.find(
            c => String(c.id) === String(paper.categoryId)
        );

        const paperTags = tags.filter(tag =>
            (paper.tagIds || []).some(
                id => String(id) === String(tag.id)
            )
        );

        return `
            <div class="paper-card"
                 onclick="openPaperDetails('${encodeURIComponent(String(paper.id))}')"
                 style="cursor:pointer;">

                <h3>${escapeHtml(paper.title)}</h3>

                <p><strong>Authors:</strong>
                    ${escapeHtml((paper.authors || []).join(", "))}</p>

                <p><strong>Year:</strong>
                    ${escapeHtml(paper.year)}</p>

                <p><strong>Category:</strong>
                    ${escapeHtml(category?.name || "Uncategorized")}</p>

                <p><strong>Tags:</strong>
                    ${paperTags.map(tag => escapeHtml(tag.name)).join(", ")}</p>

                <p><strong>Visibility:</strong>
                    ${escapeHtml(normalizeVisibility(paper.visibility))}</p>

                <p><strong>Owner:</strong>
                    ${escapeHtml(paper.ownerName || "Unknown")}</p>

                <p>${escapeHtml(paper.abstract)}</p>

                <small>Click to view full details →</small>
            </div>
        `;
    }).join("");
}

function openPaperDetails(id) {
    window.location.href =
        `paper-details.html?id=${id}`;
}

if (searchInput) {
    searchInput.addEventListener("input", renderPapers);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", renderPapers);
}

if (tagFilter) {
    tagFilter.addEventListener("change", renderPapers);
}

if (visibilityFilter) {
    visibilityFilter.addEventListener("change", renderPapers);
}

if (addPaperBtn) {
    addPaperBtn.addEventListener("click", () => {
        window.location.href = "add-paper.html";
    });
}

loadData();
