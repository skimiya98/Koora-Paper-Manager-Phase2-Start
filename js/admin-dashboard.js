
const totalPapersElement = document.getElementById("totalPapers");
const publicPapersElement = document.getElementById("publicPapers");
const privatePapersElement = document.getElementById("privatePapers");
const pendingSuggestionsElement = document.getElementById("pendingSuggestions");
const totalTagsElement = document.getElementById("totalTags");

async function loadAdminDashboard() {
    try {
        const [papersResponse, tagsResponse] = await Promise.all([
            fetch("../data/papers.json"),
            fetch("../data/tags.json")
        ]);

        if (!papersResponse.ok || !tagsResponse.ok) {
            throw new Error("Could not load project data.");
        }

        const originalPapers = await papersResponse.json();
        const originalTags = await tagsResponse.json();

        const localPapers = JSON.parse(
            localStorage.getItem("kooraLocalPapers") || "[]"
        );

        const localTags = JSON.parse(
            localStorage.getItem("kooraLocalTags") || "[]"
        );

        const suggestions = JSON.parse(
            localStorage.getItem("kooraTagSuggestions") || "[]"
        );

        const papers = [...originalPapers, ...localPapers];

        const tags = [
            ...originalTags,
            ...localTags
        ];

        const activePapers = papers.filter(
            paper => !paper.isDeleted
        );

        const publicPapers = activePapers.filter(
            paper => paper.visibility === "PUBLIC"
        );

        const privatePapers = activePapers.filter(
            paper => paper.visibility === "PRIVATE"
        );

        const pendingSuggestions = suggestions.filter(
            suggestion =>
                !suggestion.status ||
                suggestion.status === "Pending"
        );

        totalPapersElement.textContent = activePapers.length;

        publicPapersElement.textContent = publicPapers.length;

        privatePapersElement.textContent = privatePapers.length;

        pendingSuggestionsElement.textContent =
            pendingSuggestions.length;

        totalTagsElement.textContent = tags.length;

    } catch (error) {
        console.error("Dashboard Error:", error);

        document.querySelector(".stats-grid").innerHTML =
            "<p>Could not load dashboard data. Please use Live Server.</p>";
    }
}

loadAdminDashboard();
