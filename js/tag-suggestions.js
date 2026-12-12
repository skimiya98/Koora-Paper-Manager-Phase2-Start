
const suggestionsList = document.getElementById("suggestionsList");

let suggestions = [];
let papers = [];

async function loadSuggestions() {
    try {
        const response = await fetch("../data/papers.json");

        if (!response.ok) {
            throw new Error("Could not load papers.");
        }

        papers = await response.json();

        suggestions = JSON.parse(
            localStorage.getItem("kooraTagSuggestions") || "[]"
        );

        renderSuggestions();

    } catch (error) {
        suggestionsList.innerHTML =
            "<p class='empty-message'>Could not load data. Please use Live Server.</p>";

        console.error(error);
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
        const paper = papers.find(
            item => item.id == suggestion.paperId
        );

        const card = document.createElement("div");
        card.className = "suggestion-card";

        const title = document.createElement("h3");
        title.textContent = paper
            ? paper.title
            : "Unknown Paper";

        const info = document.createElement("p");
        info.className = "suggestion-info";
        info.textContent =
            `Submitted by: ${suggestion.sender || "Unknown user"}`;

        const suggestionText = document.createElement("div");
        suggestionText.className = "suggestion-text";
        suggestionText.textContent = suggestion.text;

        const status = document.createElement("span");
        status.className = "suggestion-status";
        status.textContent = suggestion.status || "Pending";

        card.appendChild(title);
        card.appendChild(info);
        card.appendChild(suggestionText);

        if (suggestion.attachment) {
            const attachment = document.createElement("p");
            attachment.className = "attachment";
            attachment.textContent =
                `Attachment: ${suggestion.attachment}`;

            card.appendChild(attachment);
        }

        card.appendChild(status);

        if (!suggestion.status || suggestion.status === "Pending") {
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

function updateSuggestion(id, newStatus) {
    suggestions = suggestions.map(suggestion => {
        if (suggestion.id === id) {
            return {
                ...suggestion,
                status: newStatus
            };
        }

        return suggestion;
    });

    localStorage.setItem(
        "kooraTagSuggestions",
        JSON.stringify(suggestions)
    );

    renderSuggestions();
}

loadSuggestions();
