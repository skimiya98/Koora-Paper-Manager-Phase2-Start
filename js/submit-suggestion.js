
const paperSelect = document.getElementById("paperSelect");
const suggestionForm = document.getElementById("suggestionForm");
const successMessage = document.getElementById("successMessage");

async function loadPapers() {
    try {
        const response = await fetch("../data/papers.json");

        if (!response.ok) {
            throw new Error("Could not load papers.");
        }

        const originalPapers = await response.json();

        const localPapers = JSON.parse(
            localStorage.getItem("kooraLocalPapers") || "[]"
        );

        const papers = [...originalPapers, ...localPapers];

        paperSelect.innerHTML =
            '<option value="">Select a paper</option>';

        papers.forEach(paper => {
            const option = document.createElement("option");

            option.value = paper.id;
            option.textContent = paper.title;

            paperSelect.appendChild(option);
        });

    } catch (error) {
        paperSelect.innerHTML =
            '<option value="">Could not load papers</option>';

        console.error(error);
    }
}

suggestionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const paperId = Number(paperSelect.value);
    const sender = document.getElementById("senderName").value.trim();
    const text = document.getElementById("suggestionText").value.trim();
    const attachmentInput = document.getElementById("attachment");

    if (!paperId || !sender || !text) {
        successMessage.textContent = "Please complete all required fields.";
        successMessage.style.color = "red";
        return;
    }

    const attachment = attachmentInput.files.length > 0
        ? attachmentInput.files[0].name
        : "";

    const suggestion = {
        id: Date.now(),
        paperId: paperId,
        sender: sender,
        text: text,
        attachment: attachment,
        status: "Pending"
    };

    const suggestions = JSON.parse(
        localStorage.getItem("kooraTagSuggestions") || "[]"
    );

    suggestions.push(suggestion);

    localStorage.setItem(
        "kooraTagSuggestions",
        JSON.stringify(suggestions)
    );

    successMessage.textContent =
        "Your suggestion was submitted successfully!";

    successMessage.style.color = "green";

    suggestionForm.reset();
});

loadPapers();
