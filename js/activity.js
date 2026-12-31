
(function () {
    "use strict";

    // Prevent installing the activity tracker more than once.
    if (window.KooraActivity) return;

    const originalSetItem = Storage.prototype.setItem;
    const originalRemoveItem = Storage.prototype.removeItem;
    const originalClear = Storage.prototype.clear;

    const activityNames = {
        kooraUsers: "User information updated",
        kooraTagSuggestions: "Tag suggestion submitted or reviewed",
        kooraLocalPapers: "Paper added, updated or deleted",
        kooraLocalTags: "Tag information updated",
        kooraDeletedTagIds: "Tag information updated",
        kooraTagOverrides: "Tag information updated"
    };

    function getCurrentUser() {
        try {
            const session = JSON.parse(
                localStorage.getItem("kooraSession") || "null"
            );

            if (!session) {
                return {
                    id: null,
                    name: "Unknown User",
                    role: "UNKNOWN"
                };
            }

            return {
                id: session.id ?? null,
                name: session.name || "Unknown User",
                role: String(session.role || "USER").toUpperCase()
            };
        } catch (error) {
            console.error("Session Error:", error);

            return {
                id: null,
                name: "Unknown User",
                role: "UNKNOWN"
            };
        }
    }

    function getActivities() {
        try {
            const activities = JSON.parse(
                localStorage.getItem("kooraActivityLog") || "[]"
            );

            return Array.isArray(activities) ? activities : [];
        } catch (error) {
            console.error("Activity Log Read Error:", error);
            return [];
        }
    }

    function saveActivity(action, details = "") {
        try {
            const user = getCurrentUser();
            const activities = getActivities();

            const activity = {
                id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                userId: user.id,
                user: user.name,
                role: user.role,
                action: String(action || "Activity"),
                details: String(details || ""),
                date: new Date().toISOString()
            };

            activities.unshift(activity);

            originalSetItem.call(
                localStorage,
                "kooraActivityLog",
                JSON.stringify(activities.slice(0, 200))
            );

            return true;
        } catch (error) {
            console.error("Activity Log Save Error:", error);
            return false;
        }
    }

    function isLocalStorage(storage) {
        return storage === localStorage;
    }

    // Monitor Local Storage updates.
    Storage.prototype.setItem = function (key, value) {
        originalSetItem.call(this, key, value);

        if (!isLocalStorage(this) || !activityNames[key]) {
            return;
        }

        saveActivity(
            activityNames[key],
            `Storage key updated: ${key}`
        );
    };

    // Monitor removal of tracked data.
    Storage.prototype.removeItem = function (key) {
        const existed = isLocalStorage(this) &&
            activityNames[key] &&
            this.getItem(key) !== null;

        originalRemoveItem.call(this, key);

        if (existed) {
            saveActivity(
                activityNames[key],
                `Storage key removed: ${key}`
            );
        }
    };

    // Monitor clearing Local Storage.
    Storage.prototype.clear = function () {
        const hadTrackedData = isLocalStorage(this) &&
            Object.keys(activityNames).some(
                key => this.getItem(key) !== null
            );

        originalClear.call(this);

        if (hadTrackedData) {
            saveActivity(
                "Local storage cleared",
                "Tracked project data was cleared."
            );
        }
    };

    window.KooraActivity = {
        log(action, details = "") {
            return saveActivity(action, details);
        },

        getAll() {
            return getActivities();
        },

        clear() {
            originalSetItem.call(
                localStorage,
                "kooraActivityLog",
                JSON.stringify([])
            );
        }
    };
})();
