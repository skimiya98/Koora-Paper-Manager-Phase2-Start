
"use strict";

const paperSelect = document.getElementById("paperSelect");
const suggestionForm = document.getElementById("suggestionForm");
const successMessage = document.getElementById("successMessage");
const suggestionType = document.getElementById("suggestionType");
const paperGroup = document.getElementById("paperGroup");
const suggestionLabel = document.getElementById("suggestionLabel");
const suggestionText = document.getElementById("suggestionText");
const senderInput = document.getElementById("senderName");

function readStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function getSession() {
    try {
        return JSON.parse(localStorage.getItem("kooraSession"));
    } catch {
        return null;
    }
}

function showMessage(message, type = "success") {
    successMessage.textContent = message;
    successMessage.style.color =
        type === "error" ? "#c0392b" : "#287a45";
}

async function loadPapers() {
    try {
        const response = await fetch("../data/papers.json");

        if (!response.ok) {
            throw new Error("Could not load papers.");
        }

        const originalPapers = await response.json();
        const localPapers = readStorage("kooraLocalPapers");

        const papers = [
            ...(Array.isArray(originalPapers) ? originalPapers : []),
            ...localPapers
        ];

        const session = getSession();

        paperSelect.innerHTML =
            '<option value="">Select a paper</option>';

        papers.forEach(paper => {
            if (paper.isDeleted === true) return;

            // Only show papers the user can access
            const isAdmin =
                String(session?.role || "").toUpperCase() === "ADMIN";

            const isPublic =
                String(paper.visibility || "PRIVATE").toUpperCase() === "PUBLIC";

            const isOwner =
                String(paper.ownerId) === String(session?.id);

            if (!isAdmin && !isPublic && !isOwner) return;

            const option = document.createElement("option");
            option.value = paper.id;
            option.textContent = paper.title || "Untitled Paper";

            paperSelect.appendChild(option);
        });

    } catch (error) {
        paperSelect.innerHTML =
            '<option value="">Could not load papers</option>';

        console.error("Paper Loading Error:", error);
    }
}

// Change form fields according to suggestion type
function updateFormType() {
    const type = suggestionType.value;

    if (type === "TAG") {
        paperGroup.style.display = "none";
        paperSelect.required = false;

        suggestionLabel.textContent = "Suggested Tag Name";
        suggestionText.placeholder = "Enter the name of the new tag...";
        suggestionText.maxLength = 50;
        suggestionText.rows = 3;
    } else {
        paperGroup.style.display = "block";
        paperSelect.required = true;

        suggestionLabel.textContent = "Suggestion / Correction";
        suggestionText.placeholder =
            "Describe your correction or improvement suggestion...";
        suggestionText.removeAttribute("maxlength");
        suggestionText.rows = 6;
    }
}

suggestionType.addEventListener("change", updateFormType);

suggestionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const session = getSession();

    if (!session) {
        showMessage("Please log in before submitting a suggestion.", "error");
        return;
    }

    const type = suggestionType.value;
    const sender = senderInput.value.trim();
    const text = suggestionText.value.trim();
    const attachmentInput = document.getElementById("attachment");

    const paperId = type === "PAPER_CORRECTION"
        ? Number(paperSelect.value)
        : null;

    if (!sender || !text) {
        showMessage("Please complete all required fields.", "error");
        return;
    }

    if (type === "PAPER_CORRECTION" && !paperId) {
        showMessage("Please select a paper.", "error");
        return;
    }

    if (type === "TAG" && text.length < 2) {
        showMessage("Tag name must contain at least 2 characters.", "error");
        return;
    }

    if (type === "TAG" && text.length > 50) {
        showMessage("Tag name cannot exceed 50 characters.", "error");
        return;
    }

    const attachment =
        attachmentInput.files.length > 0
            ? attachmentInput.files[0].name
            : "";

    const suggestions = readStorage("kooraTagSuggestions");

    const suggestion = {
        id: Date.now(),
        type: type,
        paperId: paperId,
        sender: sender,
        senderId: session.id,
        text: text,
        attachment: attachment,
        status: "Pending",
        createdAt: new Date().toISOString()
    };

    suggestions.push(suggestion);

    try {
        localStorage.setItem(
            "kooraTagSuggestions",
            JSON.stringify(suggestions)
        );

        if (window.KooraActivity) {
            window.KooraActivity.log(
                "Suggestion submitted",
                `${type === "TAG" ? "Tag" : "Paper correction"}: ${text}`
            );
        }

        showMessage("Your suggestion was submitted successfully!");

        suggestionForm.reset();
        senderInput.value = session.name || "";
        updateFormType();

    } catch (error) {
        console.error("Suggestion Submission Error:", error);
        showMessage("Could not save your suggestion.", "error");
    }
});

// Initialize
const currentSession = getSession();

if (currentSession) {
    senderInput.value = currentSession.name || "";
}

updateFormType();
loadPapers();
