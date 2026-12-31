
"use strict";

const tagsGrid = document.getElementById("tagsGrid");
const tagForm = document.getElementById("tagForm");
const tagNameInput = document.getElementById("tagName");
const tagMessage = document.getElementById("tagMessage");

let tags = [];
let papers = [];
let editingTagId = null;

// Check admin access
function getSession() {
    try {
        return JSON.parse(localStorage.getItem("kooraSession") || "null");
    } catch {
        return null;
    }
}

function checkAdminAccess() {
    const session = getSession();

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
}

// Safely read Local Storage arrays
function readStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error(`Error reading ${key}:`, error);
        return [];
    }
}

// Safely save data
function saveStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error(`Error saving ${key}:`, error);
        showMessage("Could not save changes. Please try again.", "error");
        return false;
    }
}

// Display messages
function showMessage(message, type = "success") {
    if (!tagMessage) return;

    tagMessage.textContent = message;
    tagMessage.style.color =
        type === "error" ? "#c0392b" : "#287a45";
}

// Load JSON safely
async function loadJSON(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Could not load ${path}`);
    }

    const data = await response.json();

    return Array.isArray(data) ? data : [];
}

// Merge records by ID.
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

// Load all tags and papers
async function loadTags() {
    if (!checkAdminAccess()) return;

    if (!tagsGrid || !tagForm || !tagNameInput) {
        console.error("Required tag page elements were not found.");
        return;
    }

    try {
        const [
            originalTags,
            originalPapers
        ] = await Promise.all([
            loadJSON("../data/tags.json"),
            loadJSON("../data/papers.json")
        ]);

        const savedTags = readStorage("kooraLocalTags");
        const deletedTagIds = readStorage("kooraDeletedTagIds");
        const tagOverrides = readStorage("kooraTagOverrides");
        const localPapers = readStorage("kooraLocalPapers");

        // Merge papers and prevent duplicate IDs.
        papers = mergeById(originalPapers, localPapers)
            .filter(paper => paper.isDeleted !== true);

        // Apply tag name overrides.
        const overrideMap = new Map(
            tagOverrides
                .filter(item => item && item.id !== undefined)
                .map(item => [String(item.id), item.name])
        );

        const updatedOriginalTags = originalTags.map(tag => ({
            ...tag,
            name: overrideMap.get(String(tag.id)) ?? tag.name
        }));

        // Merge original and local tags.
        const allTags = mergeById(
            updatedOriginalTags,
            savedTags
        );

        // Remove deleted tags.
        const deletedIds = new Set(
            deletedTagIds.map(String)
        );

        tags = allTags.filter(tag =>
            !deletedIds.has(String(tag.id))
        );

        renderTags();

    } catch (error) {
        console.error("Tag Loading Error:", error);

        tagsGrid.innerHTML = `
            <p>Could not load tags. Please run the project with Live Server.</p>
        `;
    }
}

// Count related papers
function getPaperCount(tagId) {
    return papers.filter(paper => {
        if (paper.isDeleted === true) return false;

        if (!Array.isArray(paper.tagIds)) return false;

        return paper.tagIds.some(
            id => String(id) === String(tagId)
        );
    }).length;
}

// Render tag cards
function renderTags() {
    if (!tagsGrid) return;

    tagsGrid.innerHTML = "";

    if (tags.length === 0) {
        tagsGrid.innerHTML = "<p>No tags found.</p>";
        return;
    }

    tags.forEach(tag => {
        const count = getPaperCount(tag.id);

        const card = document.createElement("div");
        card.className = "tag-card";

        const info = document.createElement("div");

        const name = document.createElement("div");
        name.className = "tag-name";
        name.textContent = tag.name || "Unnamed Tag";

        const paperCount = document.createElement("div");
        paperCount.className = "tag-count";
        paperCount.textContent = `${count} paper(s)`;

        info.appendChild(name);
        info.appendChild(paperCount);

        const actions = document.createElement("div");
        actions.className = "tag-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "tag-action-button";

        editButton.addEventListener("click", () => {
            editTag(tag.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "tag-action-button delete";

        deleteButton.disabled = count > 0;

        deleteButton.title = count > 0
            ? "This tag is assigned to papers and cannot be deleted."
            : "Delete this tag";

        deleteButton.addEventListener("click", () => {
            deleteTag(tag.id);
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        card.appendChild(info);
        card.appendChild(actions);

        tagsGrid.appendChild(card);
    });
}

// Reset form editing state
function resetEditing() {
    editingTagId = null;

    if (tagNameInput) {
        tagNameInput.value = "";
    }

    const submitButton = tagForm.querySelector(
        "button[type='submit']"
    );

    if (submitButton) {
        submitButton.textContent = "Add Tag";
    }
}

// Add or update a tag
tagForm.addEventListener("submit", function(event) {
    event.preventDefault();

    if (!checkAdminAccess()) return;

    const name = tagNameInput.value.trim();

    if (name.length < 2) {
        showMessage(
            "Tag name must contain at least 2 characters.",
            "error"
        );
        return;
    }

    const duplicate = tags.some(tag =>
        String(tag.name || "").trim().toLowerCase() ===
            name.toLowerCase() &&
        String(tag.id) !== String(editingTagId)
    );

    if (duplicate) {
        showMessage("This tag already exists.", "error");
        return;
    }

    if (editingTagId !== null) {
        updateTag(editingTagId, name);
        return;
    }

    const savedTags = readStorage("kooraLocalTags");

    const newTag = {
        id: Date.now(),
        name: name
    };

    // Avoid accidental ID collision.
    if (tags.some(tag => String(tag.id) === String(newTag.id))) {
        showMessage(
            "Could not generate a unique Tag ID. Please try again.",
            "error"
        );
        return;
    }

    if (!saveStorage("kooraLocalTags", [...savedTags, newTag])) {
        return;
    }

    tags.push(newTag);

    resetEditing();

    showMessage("Tag added successfully!");

    renderTags();
});

// Edit existing tag
function editTag(tagId) {
    const tag = tags.find(
        item => String(item.id) === String(tagId)
    );

    if (!tag) return;

    editingTagId = tagId;
    tagNameInput.value = tag.name;

    const submitButton = tagForm.querySelector(
        "button[type='submit']"
    );

    if (submitButton) {
        submitButton.textContent = "Update Tag";
    }

    tagNameInput.focus();

    showMessage("Editing tag: " + tag.name);
}

// Update tag name
function updateTag(tagId, newName) {
    const tag = tags.find(
        item => String(item.id) === String(tagId)
    );

    if (!tag) return;

    const savedTags = readStorage("kooraLocalTags");
    const overrides = readStorage("kooraTagOverrides");

    const localTag = savedTags.find(
        item => String(item.id) === String(tagId)
    );

    if (localTag) {
        const updatedTags = savedTags.map(item =>
            String(item.id) === String(tagId)
                ? { ...item, name: newName }
                : item
        );

        if (!saveStorage("kooraLocalTags", updatedTags)) {
            return;
        }
    } else {
        const existingOverride = overrides.find(
            item => String(item.id) === String(tagId)
        );

        let updatedOverrides;

        if (existingOverride) {
            updatedOverrides = overrides.map(item =>
                String(item.id) === String(tagId)
                    ? { ...item, name: newName }
                    : item
            );
        } else {
            updatedOverrides = [
                ...overrides,
                { id: tagId, name: newName }
            ];
        }

        if (!saveStorage("kooraTagOverrides", updatedOverrides)) {
            return;
        }
    }

    tag.name = newName;

    resetEditing();

    showMessage("Tag updated successfully!");

    renderTags();
}

// Delete tag
function deleteTag(tagId) {
    const count = getPaperCount(tagId);

    if (count > 0) {
        showMessage(
            "This tag is assigned to papers. Remove it from those papers first.",
            "error"
        );
        return;
    }

    const tag = tags.find(
        item => String(item.id) === String(tagId)
    );

    if (!tag) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${tag.name}"?`
    );

    if (!confirmed) return;

    const savedTags = readStorage("kooraLocalTags");
    const overrides = readStorage("kooraTagOverrides");
    const deletedIds = readStorage("kooraDeletedTagIds");

    const updatedTags = savedTags.filter(
        item => String(item.id) !== String(tagId)
    );

    const updatedOverrides = overrides.filter(
        item => String(item.id) !== String(tagId)
    );

    const updatedDeletedIds = deletedIds.some(
        id => String(id) === String(tagId)
    )
        ? deletedIds
        : [...deletedIds, tagId];

    // Save all changes before updating the UI.
    if (!saveStorage("kooraLocalTags", updatedTags)) return;
    if (!saveStorage("kooraTagOverrides", updatedOverrides)) return;
    if (!saveStorage("kooraDeletedTagIds", updatedDeletedIds)) return;

    tags = tags.filter(
        item => String(item.id) !== String(tagId)
    );

    if (String(editingTagId) === String(tagId)) {
        resetEditing();
    }

    showMessage("Tag deleted successfully!");

    renderTags();
}

// Cancel editing when input is cleared
tagNameInput.addEventListener("input", () => {
    if (editingTagId !== null && !tagNameInput.value.trim()) {
        resetEditing();
    }
});

// Initialize
loadTags();
