const STORAGE_KEYS = [
    "dayTrackerTasks",
    "dayTrackerHabitsV1",
    "dayTrackerCategoriesV1"
];



/* =====================================
   BACK BUTTON
===================================== */

const backButton = document.getElementById("backButton");

if (backButton) {
    backButton.addEventListener("click", () => {

        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = "../index.html";
        }

    });
}


/* =====================================
   EXPORT BACKUP
===================================== */

const exportButton = document.getElementById("exportButton");

if (exportButton) {
    exportButton.addEventListener("click", exportBackup);
}


function exportBackup() {

    try {

        const backupData = {};

        STORAGE_KEYS.forEach(key => {
            backupData[key] = localStorage.getItem(key);
        });

        // Check whether any saved data exists
        const hasSavedData = Object.values(backupData)
            .some(value => value !== null);

        if (!hasSavedData) {
            alert("No saved data found to export.");
            return;
        }

        const backup = {
            appName: "Day Tracker",
            backupVersion: 1,
            createdAt: new Date().toISOString(),
            data: backupData
        };

        const jsonData = JSON.stringify(backup, null, 4);

        const date = new Date().toISOString().slice(0, 10);

        const fileName = `DayTracker_Backup_${date}.json`;

        // Show backup directly on screen
        showBackupText(jsonData, fileName);

    } catch (error) {

        console.error("Backup Error:", error);

        alert("Unable to create backup: " + error.message);

    }

}


/* =====================================
   BACKUP TEXT FALLBACK
===================================== */

function showBackupText(jsonData, fileName) {

    document.getElementById("backupTextOverlay")?.remove();

    const overlay = document.createElement("div");

    overlay.id = "backupTextOverlay";

    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: #080D10;
        z-index: 9999;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    `;

    const heading = document.createElement("h2");
    heading.textContent = "Your Backup is Ready";
    heading.style.color = "#36CFC9";

    const info = document.createElement("p");
    info.textContent =
        "Copy the backup text and save it as " + fileName;
    info.style.color = "#91A3AA";

    const textarea = document.createElement("textarea");

    textarea.value = jsonData;
    textarea.readOnly = true;

    textarea.style.cssText = `
        flex: 1;
        idth: 100%;
        background: #121E23;
        color: #F4FAFC;
        border: 1px solid #26383E;
        border-radius: 12px;
        padding: 12px;
        resize: none;
        font-size: 12px;
    `;

    const copyButton = document.createElement("button");

    copyButton.textContent = "Copy Backup";

    copyButton.style.cssText = `
        padding: 15px;
        background: #36CFC9;
        color: #080D10;
        border: none;
        border-radius: 12px;
        font-weight: bold;
    `;

    copyButton.onclick = async () => {

        try {

            await navigator.clipboard.writeText(jsonData);

            alert("Backup copied! Paste it into a text editor and save it as a .json file.");

        } catch (error) {

            textarea.focus();
            textarea.select();

            const copied = document.execCommand("copy");

            alert(
                copied
                    ? "Backup copied! Paste it into a text editor and save it as a .json file."
                    : "Please select and copy the backup text manually."
            );

        }

    };

    const closeButton = document.createElement("button");

    closeButton.textContent = "Close";

    closeButton.style.cssText = `
        padding: 13px;
        background: #19282E;
        color: #F4FAFC;
        border: 1px solid #26383E;
        border-radius: 12px;
    `;

    closeButton.onclick = () => overlay.remove();

    overlay.append(
        heading,
        info,
        textarea,
        copyButton,
        closeButton
    );

    document.body.appendChild(overlay);
}


/* =====================================
   RESTORE BACKUP
===================================== */

const restoreButton = document.getElementById("restoreButton");

if (restoreButton) {

    const fileInput = document.createElement("input");

    fileInput.type = "file";
    fileInput.accept = ".json,application/json";
    fileInput.style.display = "none";

    document.body.appendChild(fileInput);

    restoreButton.addEventListener("click", () => {
        fileInput.value = "";
        fileInput.click();
    });

    fileInput.addEventListener("change", async () => {

        const file = fileInput.files[0];

        if (!file) return;

        try {

            const text = await file.text();
            const backup = JSON.parse(text);

            // Check backup format
            if (
                backup.appName !== "Day Tracker" ||
                backup.backupVersion !== 1 ||
                !backup.data ||
                typeof backup.data !== "object"
            ) {
                alert("Invalid Day Tracker backup file.");
                return;
            }

            // Check available data
            const validKeys = STORAGE_KEYS.filter(key =>
                Object.prototype.hasOwnProperty.call(
                    backup.data, key
                ) &&
                typeof backup.data[key] === "string"
            );

            if (validKeys.length === 0) {
                alert("No valid saved data found in this backup.");
                return;
            }

            const confirmRestore = confirm(
                "Restore this backup?\n\n" +
                "Your existing saved data may be replaced."
            );

            if (!confirmRestore) return;

            // Save current data for safety
            const previousData = {};

            STORAGE_KEYS.forEach(key => {
                previousData[key] = localStorage.getItem(key);
            });

            try {

                validKeys.forEach(key => {
                    localStorage.setItem(key, backup.data[key]);
                });

            } catch (error) {

                // Roll back if restoration fails
                STORAGE_KEYS.forEach(key => {
                    if (previousData[key] === null) {
                        localStorage.removeItem(key);
                    } else {
                        localStorage.setItem(key, previousData[key]);
                    }
                });

                throw error;
            }

            alert("Backup restored successfully!");

            location.reload();

        } catch (error) {

            console.error("Restore Error:", error);

            alert(
                "Unable to restore backup. " +
                "Please check your backup file."
            );

        }

    });

}
