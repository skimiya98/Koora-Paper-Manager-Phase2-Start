
(function () {
    const originalSetItem = Storage.prototype.setItem;

    const activityNames = {
        kooraUsers: "User information updated",
        kooraTagSuggestions: "Tag suggestion submitted or reviewed",
        kooraLocalPapers: "Paper added or updated",
        kooraLocalTags: "Tag information updated"
    };

    function getCurrentUser() {
        return localStorage.getItem("kooraCurrentUser") || "Admin";
    }

    function saveActivity(action) {
        try {
            const activities = JSON.parse(
                localStorage.getItem("kooraActivityLog") || "[]"
            );

            activities.unshift({
                id: Date.now(),
                user: getCurrentUser(),
                action: action,
                date: new Date().toLocaleString()
            });

            // Keep the latest 200 activities
            localStorage.setItem(
                "kooraActivityLog",
                JSON.stringify(activities.slice(0, 200))
            );
        } catch (error) {
            console.error("Activity Log Error:", error);
        }
    }

    Storage.prototype.setItem = function (key, value) {
        originalSetItem.call(this, key, value);

        if (this !== localStorage || !activityNames[key]) {
            return;
        }

        saveActivity(activityNames[key]);
    };
    
})();
