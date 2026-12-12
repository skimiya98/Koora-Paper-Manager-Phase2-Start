
const tagsGrid = document.getElementById("tagsGrid");
const tagForm = document.getElementById("tagForm");
const tagNameInput = document.getElementById("tagName");
const tagMessage = document.getElementById("tagMessage");

let tags = [];
let papers = [];

async function loadTags() {
    try {
        const [tagsResponse, papersResponse] = await Promise.all([
            fetch("../data/tags.json"),
            fetch("../data/papers.json")
        ]);

        if (!tagsResponse.ok || !papersResponse.ok) {
            throw new Error("Could not load data files.");
        }

        const savedTags = JSON.parse(
            localStorage.getItem("kooraLocalTags") || "[]"
        );

        const originalTags = await tagsResponse.json();
        papers = await papersResponse.json();

        tags = [...originalTags, ...savedTags];

        renderTags();

    } catch (error) {
        tagsGrid.innerHTML = "<p>Could not load tags. Please run the project with Live Server.</p>";
        console.error(error);
    }
}

function renderTags() {
    tagsGrid.innerHTML = "";

    if (tags.length === 0) {
        tagsGrid.innerHTML = "<p>No tags found.</p>";
        return;
    }

    tags.forEach(tag => {
        const count = papers.filter(paper =>
            (paper.tagIds || []).includes(tag.id)
        ).length;

        const card = document.createElement("div");
        card.className = "tag-card";

        const info = document.createElement("div");

        const name = document.createElement("div");
        name.className = "tag-name";
        name.textContent = tag.name;

        const paperCount = document.createElement("div");
        paperCount.className = "tag-count";
        paperCount.textContent = `${count} paper(s)`;

        info.appendChild(name);
        info.appendChild(paperCount);
        card.appendChild(info);

        tagsGrid.appendChild(card);
    });
}

tagForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = tagNameInput.value.trim();

    if (!name) return;

    const exists = tags.some(tag =>
        tag.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        tagMessage.textContent = "This tag already exists.";
        tagMessage.style.color = "red";
        return;
    }

    const newTag = {
        id: Date.now(),
        name: name
    };

    tags.push(newTag);

    const savedTags = JSON.parse(
        localStorage.getItem("kooraLocalTags") || "[]"
    );

    savedTags.push(newTag);

    localStorage.setItem(
        "kooraLocalTags",
        JSON.stringify(savedTags)
    );

    tagNameInput.value = "";

    tagMessage.textContent = "Tag added successfully!";
    tagMessage.style.color = "green";

    renderTags();
});

loadTags();
