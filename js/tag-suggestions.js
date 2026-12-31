
"use strict";

const suggestionsList = document.getElementById("suggestionsList");

let suggestions = [];
let papers = [];
let tags = [];

function readStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getSession() {
    try {
        return JSON.parse(localStorage.getItem("kooraSession"));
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

function normalizeStatus(status) {
    return String(status || "Pending").toLowerCase();
}

function getSuggestionType(suggestion) {
    // Existing suggestions without a type are treated as paper corrections.
    return suggestion.type || "PAPER_CORRECTION";
}

function getPaperTitle(paperId) {
    const paper = papers.find(
        item => String(item.id) === String(paperId)
    );

    return paper ? paper.title : "Unknown Paper";
}

async function loadSuggestions() {
    if (!checkAdminAccess()) return;

    try {
        const [papersResponse, tagsResponse] = await Promise.all([
            fetch("../data/papers.json"),
            fetch("../data/tags.json")
        ]);

        if (!papersResponse.ok || !tagsResponse.ok) {
            throw new Error("Could not load data files.");
        }

        const originalPapers = await papersResponse.json();
        const originalTags = await tagsResponse.json();

        papers = [
            ...(Array.isArray(originalPapers) ? originalPapers : []),
            ...readStorage("kooraLocalPapers")
        ];

        const deletedIds = new Set(
            readStorage("kooraDeletedTagIds").map(String)
        );

        const overrides = new Map(
            readStorage("kooraTagOverrides").map(item => [
                String(item.id),
                item.name
            ])
        );

        const allTags = [
            ...(Array.isArray(originalTags) ? originalTags : []).map(tag => ({
                ...tag,
                name: overrides.get(String(tag.id)) ?? tag.name
            })),
            ...readStorage("kooraLocalTags")
        ];

        const uniqueTags = new Map();

        allTags.forEach(tag => {
            if (!deletedIds.has(String(tag.id))) {
                uniqueTags.set(String(tag.id), tag);
            }
        });

        tags = Array.from(uniqueTags.values());

        suggestions = readStorage("kooraTagSuggestions");

        renderSuggestions();

    } catch (error) {
        console.error("Suggestion Loading Error:", error);

        suggestionsList.innerHTML =
            "<p class='empty-message'>Could not load data. Please use Live Server.</p>";
    }
}

function renderSuggestions() {
    suggestionsList.innerHTML = "";

    if (suggestions.length === 0) {
        suggestionsList.innerHTML =
            "<p class='empty-message'>No suggestions have been submitted yet.</p>";
        return;
    }

    suggestions.forEach(suggestion => {
        const type = getSuggestionType(suggestion);
        const statusValue = suggestion.status || "Pending";
        const isPending = normalizeStatus(statusValue) === "pending";

        const card = document.createElement("div");
        card.className = "suggestion-card";

        const title = document.createElement("h3");

        if (type === "TAG") {
            title.textContent = "New Tag Suggestion";
        } else {
            title.textContent = getPaperTitle(suggestion.paperId);
        }

        const typeInfo = document.createElement("p");
        typeInfo.className = "suggestion-type";
        typeInfo.textContent =
            type === "TAG" ? "Type: New Tag" : "Type: Paper Correction";

        const info = document.createElement("p");
        info.className = "suggestion-info";
        info.textContent =
            `Submitted by: ${suggestion.sender || "Unknown user"}`;

        const suggestionText = document.createElement("div");
        suggestionText.className = "suggestion-text";
        suggestionText.textContent = suggestion.text || "";

        const status = document.createElement("span");
        status.className = "suggestion-status";
        status.textContent = statusValue;

        status.classList.add(
            normalizeStatus(statusValue).replace(/\s+/g, "-")
        );

        card.appendChild(title);
        card.appendChild(typeInfo);
        card.appendChild(info);

        if (type === "PAPER_CORRECTION") {
            const paperInfo = document.createElement("p");
            paperInfo.className = "suggestion-info";
            paperInfo.textContent =
                `Paper: ${getPaperTitle(suggestion.paperId)}`;
            card.appendChild(paperInfo);
        }

        card.appendChild(suggestionText);

        if (suggestion.attachment) {
            const attachment = document.createElement("p");
            attachment.className = "attachment";
            attachment.textContent =
                `Attachment: ${suggestion.attachment}`;

            card.appendChild(attachment);
        }

        if (suggestion.createdAt) {
            const date = document.createElement("p");
            date.className = "suggestion-info";
            date.textContent =
                `Submitted: ${new Date(suggestion.createdAt).toLocaleString()}`;

            card.appendChild(date);
        }

        card.appendChild(status);

        if (isPending) {
            const actions = document.createElement("div");
            actions.className = "suggestion-actions";

            const approveButton = document.createElement("button");
            approveButton.className = "approve-btn";
            approveButton.textContent = "Approve";

            approveButton.addEventListener("click", () => {
                updateSuggestion(suggestion.id, "Approved");
            });

            const rejectButton = document.createElement("button");
            rejectButton.className = "reject-btn";
            rejectButton.textContent = "Reject";

            rejectButton.addEventListener("click", () => {
                updateSuggestion(suggestion.id, "Rejected");
            });

            actions.appendChild(approveButton);
            actions.appendChild(rejectButton);

            card.appendChild(actions);
        }

        suggestionsList.appendChild(card);
    });
}

function addApprovedTag(tagName) {
    const normalizedName = tagName.trim().toLowerCase();

    const duplicate = tags.some(tag =>
        String(tag.name || "").trim().toLowerCase() === normalizedName
    );

    if (duplicate) {
        return {
            success: false,
            message: "A tag with this name already exists."
        };
    }

    const newTag = {
        id: Date.now(),
        name: tagName.trim()
    };

    const savedTags = readStorage("kooraLocalTags");
    savedTags.push(newTag);

    saveStorage("kooraLocalTags", savedTags);

    tags.push(newTag);

    return {
        success: true,
        tag: newTag
    };
}

function updateSuggestion(id, newStatus) {
    if (!checkAdminAccess()) return;

    const suggestion = suggestions.find(
        item => String(item.id) === String(id)
    );

    if (!suggestion) return;

    if (normalizeStatus(suggestion.status) !== "pending") {
        alert("This suggestion has already been reviewed.");
        return;
    }

    const type = getSuggestionType(suggestion);

    // An approved tag suggestion creates a new tag.
    if (newStatus === "Approved" && type === "TAG") {
        const result = addApprovedTag(suggestion.text || "");

        if (!result.success) {
            alert(result.message);
            return;
        }
    }

    suggestions = suggestions.map(item => {
        if (String(item.id) === String(id)) {
            return {
                ...item,
                status: newStatus,
                reviewedBy: getSession()?.name || "Admin",
                reviewedAt: new Date().toISOString()
            };
        }

        return item;
    });

    try {
        saveStorage("kooraTagSuggestions", suggestions);

        if (window.KooraActivity) {
            const description =
                `${type === "TAG" ? "Tag" : "Paper correction"} suggestion: ${suggestion.text}`;

            window.KooraActivity.log(
                newStatus === "Approved"
                    ? "Suggestion approved"
                    : "Suggestion rejected",
                description
            );
        }

        renderSuggestions();

    } catch (error) {
        console.error("Suggestion Update Error:", error);
        alert("Could not save the review result.");
    }
}

loadSuggestions();
