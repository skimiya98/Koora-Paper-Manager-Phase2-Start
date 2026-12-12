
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

async function loadData() {
    try {
        const [papersResponse, categoriesResponse, tagsResponse] =
            await Promise.all([
                fetch(papersUrl),
                fetch(categoriesUrl),
                fetch(tagsUrl)
            ]);

        if (!papersResponse.ok || !categoriesResponse.ok || !tagsResponse.ok) {
            throw new Error("Could not load JSON files.");
        }

        papers = await papersResponse.json();
        categories = await categoriesResponse.json();
        tags = await tagsResponse.json();

        const savedPapers = JSON.parse(
            localStorage.getItem("kooraLocalPapers") || "[]"
        );

        if (Array.isArray(savedPapers)) {
            papers = [...papers, ...savedPapers];
        }

        loadFilters();
        renderPapers();

    } catch (error) {
        console.error(error);
        paperList.innerHTML =
            "<p>Unable to load papers. Check JSON files and Live Server.</p>";
    }
}

function addFilterOptions(select, items) {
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
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;
    const selectedTag = tagFilter.value;
    const selectedVisibility = visibilityFilter.value;

    const filteredPapers = papers.filter(paper => {
        const searchableText = [
            paper.title,
            paper.abstract,
            (paper.authors || []).join(" "),
            paper.doi
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchText);

        const matchesCategory =
            !selectedCategory || selectedCategory === "all" ||
            paper.categoryId == selectedCategory;

        const matchesTag =
            !selectedTag || selectedTag === "all" ||
            (paper.tagIds || []).includes(Number(selectedTag));

        const matchesVisibility =
            !selectedVisibility || selectedVisibility === "all" ||
            paper.visibility === selectedVisibility;

        return paper.isDeleted !== true &&
            matchesSearch &&
            matchesCategory &&
            matchesTag &&
            matchesVisibility;
    });

    resultCount.textContent =
        `${filteredPapers.length} papers found`;

    if (filteredPapers.length === 0) {
        paperList.innerHTML = "<p>No papers found.</p>";
        return;
    }

    paperList.innerHTML = filteredPapers.map(paper => {
        const category = categories.find(
            c => c.id == paper.categoryId
        );

        const paperTags = tags.filter(tag =>
            (paper.tagIds || []).includes(Number(tag.id))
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
                    ${paperTags.map(tag =>
                        escapeHtml(tag.name)
                    ).join(", ")}</p>

                <p><strong>Visibility:</strong>
                    ${escapeHtml(paper.visibility)}</p>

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

searchInput.addEventListener("input", renderPapers);
categoryFilter.addEventListener("change", renderPapers);
tagFilter.addEventListener("change", renderPapers);
visibilityFilter.addEventListener("change", renderPapers);

if (addPaperBtn) {
    addPaperBtn.addEventListener("click", function() {
        window.location.href = "add-paper.html";
    });
}

loadData();
