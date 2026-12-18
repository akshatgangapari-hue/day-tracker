/* =====================================
   DAY TRACKER - ERROR DETECTOR
===================================== */

window.addEventListener("error", function (event) {
    console.error("Habit Tracker Error:", event.message);

    let errorBox = document.getElementById("jsErrorBox");

    if (!errorBox) {
        errorBox = document.createElement("div");
        errorBox.id = "jsErrorBox";

        errorBox.style.cssText = `
            position: fixed;
            bottom: 15px;
            left: 10px;
            right: 10px;
            z-index: 999999;
            background: #35171B;
            color: #FFFFFF;
            padding: 16px;
            border: 1px solid #FF6B75;
            border-radius: 12px;
            font-size: 13px;
            overflow-wrap: anywhere;
        `;

        document.body.appendChild(errorBox);
    }

    errorBox.innerHTML = `
        <strong>JavaScript Error</strong>
        <p>${String(event.message)}</p>
        <p>Line: ${event.lineno}</p>
    `;
});

   
const STORAGE_KEY = "dayTrackerHabitsV1";

let habits = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentDate = new Date();
currentDate.setDate(1);

let editingHabitId = null;

const container = document.getElementById("habitsContainer");
const monthTitle = document.getElementById("monthTitle");

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const today = () => {
    const d = new Date();
    return dateKey(d);
};

function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function makeId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

function getMonthKey() {
    return `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`;
}

function getScheduleForDate(habit, key) {
    const history = [...(habit.schedules || [])]
        .filter(item => item.from <= key)
        .sort((a, b) => a.from.localeCompare(b.from));

    if (!history.length) return false;

    const schedule = history[history.length - 1];

    return schedule.days.includes(
        new Date(key + "T12:00:00").getDay()
    );
}

function getHabitStats(habit) {
    let completed = 0;
    let missed = 0;
    let unrecorded = 0;

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const key = dateKey(date);

        if (key > today()) continue;
        if (key < habit.createdAt) continue;
        if (!getScheduleForDate(habit, key)) continue;

        const status = habit.records?.[key];

        if (status === "completed") completed++;
        else if (status === "missed") missed++;
        else unrecorded++;
    }

    const recorded = completed + missed;

    const percentage = recorded
        ? Math.round((completed / recorded) * 100)
        : null;

    return { completed, missed, unrecorded, percentage };
}

/* =====================================
   ADD / EDIT HABIT FORM
===================================== */

function openHabitForm(habit = null) {
    editingHabitId = habit ? habit.id : null;

    document.getElementById("habitFormOverlay")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "habitFormOverlay";
    overlay.className = "habit-overlay";

    const selectedDays = habit?.schedules?.slice(-1)[0]?.days || [1,2,3,4,5,6,0];

    overlay.innerHTML = `
        <div class="habit-modal">
            <div class="modal-heading">
                <h2>${habit ? "Edit Habit" : "Create a Habit"}</h2>
                <button type="button" class="close-modal" id="closeHabitForm">×</button>
            </div>

            <form id="habitForm">
                <label for="habitName">Habit name</label>
                <input
                    id="habitName"
                    type="text"
                    maxlength="45"
                    placeholder="e.g. Read Books"
                    required
                    value="${escapeHTML(habit?.name || "")}"
                >

                <label for="habitCategory">Category</label>
                <input
                    id="habitCategory"
                    type="text"
                    list="habitCategories"
                    placeholder="e.g. Personal Growth"
                    value="${escapeHTML(habit?.category || "")}"
                >

                <datalist id="habitCategories">
                       ${getCategories().map(c => `<option value="${escapeHTML(c)}"></option>`).join("")}
                </datalist>

                <label>Schedule</label>
                <select id="habitSchedule">
                    <option value="daily">Every day</option>
                    <option value="selected">Selected weekdays</option>
                </select>

                <div id="weekdayPicker" class="weekday-picker">
                    ${weekdays.map((day, index) => `
                        <label class="weekday-option">
                            <input
                                type="checkbox"
                                value="${[1,2,3,4,5,6,0][index]}"
                                ${selectedDays.includes([1,2,3,4,5,6,0][index]) ? "checked" : ""}
                            >
                            <span>${day}</span>
                        </label>
                    `).join("")}
                </div>

                <label for="habitDescription">Description (optional)</label>
                <textarea
                    id="habitDescription"
                    maxlength="120"
                    placeholder="A little note about this habit..."
                >${escapeHTML(habit?.description || "")}</textarea>

                <button type="submit" class="save-habit-button">
                    ${habit ? "Save Changes" : "Create Habit"}
                </button>
            </form>
        </div>
    `;

    document.body.appendChild(overlay);

    const scheduleSelect = document.getElementById("habitSchedule");
    const weekdayPicker = document.getElementById("weekdayPicker");

    scheduleSelect.value =
        selectedDays.length === 7 ? "daily" : "selected";

    function updateWeekdayPicker() {
        weekdayPicker.style.display =
            scheduleSelect.value === "selected" ? "flex" : "none";
    }

    scheduleSelect.addEventListener("change", updateWeekdayPicker);
    updateWeekdayPicker();

    document.getElementById("closeHabitForm").onclick = () => overlay.remove();

    overlay.addEventListener("click", e => {
        if (e.target === overlay) overlay.remove();
    });

    document.getElementById("habitForm").addEventListener("submit", e => {
        e.preventDefault();

        const name = document.getElementById("habitName").value.trim();
        const category = document.getElementById("habitCategory").value.trim() || "Personal";
        const availableCategories = getCategories();

if (!availableCategories.some(
    c => c.toLowerCase() === category.toLowerCase()
)) {
    availableCategories.push(category);
}

saveCategories(availableCategories);
        const description = document.getElementById("habitDescription").value.trim();

        let days = [1,2,3,4,5,6,0];

        if (scheduleSelect.value === "selected") {
            days = [...weekdayPicker.querySelectorAll("input:checked")]
                .map(input => Number(input.value));

            if (!days.length) {
                alert("Please select at least one weekday.");
                return;
            }
        }

        const duplicate = habits.some(h =>
            !h.archived &&
            h.name.toLowerCase() === name.toLowerCase() &&
            h.id !== editingHabitId
        );

        if (duplicate) {
            alert("A habit with this name already exists.");
            return;
        }

        const key = today();

        if (editingHabitId) {
            const existing = habits.find(h => h.id === editingHabitId);

            if (!existing) return;

            existing.name = name;
            existing.category = category;
            existing.description = description;

            if (!existing.schedules) existing.schedules = [];

            const lastSchedule = existing.schedules
                .slice()
                .sort((a, b) => a.from.localeCompare(b.from))
                .slice(-1)[0];

            if (!lastSchedule || lastSchedule.days.join(",") !== days.join(",")) {
                existing.schedules.push({
                    from: key,
                    days
                });
            }
        } else {
            habits.push({
                id: makeId(),
                name,
                category,
                description,
                createdAt: key,
                archived: false,
                records: {},
                schedules: [{
                    from: key,
                    days
                }]
            });
        }

        saveData();
        overlay.remove();
        renderAll();
    });
}

/* =====================================
   MONTH CALENDAR
===================================== */

function renderCalendar(habit) {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Convert Sunday-first to Monday-first
    const offset = (firstDay + 6) % 7;

    let html = `
        <div class="habit-calendar">
            <div class="calendar-grid calendar-weekdays">
                ${weekdays.map(day => `<span>${day}</span>`).join("")}
            </div>
            <div class="calendar-grid calendar-days">
    `;

    for (let i = 0; i < offset; i++) {
        html += `<span class="calendar-empty"></span>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const key = dateKey(date);
        const status = habit.records?.[key];
        const scheduled = getScheduleForDate(habit, key);

        const future = key > today();
        const beforeCreation = key < habit.createdAt;

        let className = "calendar-day";
        let symbol = day;

        if (status === "completed") {
            className += " status-completed";
            symbol = "✓";
        } else if (status === "missed") {
            className += " status-missed";
            symbol = "×";
        } else {
            className += " status-empty";
        }

        if (!scheduled || future || beforeCreation) {
            className += " date-disabled";
        }

        html += `
            <button
                type="button"
                class="${className}"
                data-date="${key}"
                ${!scheduled || future || beforeCreation ? "disabled" : ""}
                aria-label="${key}"
            >${symbol}</button>
        `;
    }

    html += `</div></div>`;

    return html;
}

/* =====================================
   DATE STATUS MENU
===================================== */

function showStatusMenu(habitId, key, button) {
    document.getElementById("statusMenu")?.remove();

    const menu = document.createElement("div");
    menu.id = "statusMenu";
    menu.className = "status-menu";

    menu.innerHTML = `
        <button data-status="completed">✓ &nbsp; Completed</button>
        <button data-status="missed">× &nbsp; Missed</button>
        <button data-status="none">○ &nbsp; Not recorded</button>
    `;

    button.insertAdjacentElement("afterend", menu);

    menu.addEventListener("click", e => {
        const choice = e.target.closest("[data-status]");
        if (!choice) return;

        const habit = habits.find(h => h.id === habitId);
        if (!habit) return;

        if (!habit.records) habit.records = {};

        const status = choice.dataset.status;

        if (status === "none") {
            delete habit.records[key];
        } else {
            habit.records[key] = status;
        }

        saveData();
        menu.remove();
        renderAll();
    });

    document.addEventListener("click", function closeMenu(e) {
        if (!menu.contains(e.target) && e.target !== button) {
            menu.remove();
            document.removeEventListener("click", closeMenu);
        }
    });
}

/* =====================================
   HABIT CARD
===================================== */

function renderHabitCard(habit) {
    const stats = getHabitStats(habit);

    const percentage = stats.percentage === null
        ? "—"
        : stats.percentage + "%";

    return `
        <article class="habit-card" data-habit-id="${habit.id}">

            <div class="habit-card-heading">
                <div>
                    <h3>${escapeHTML(habit.name)}</h3>
                    <p class="habit-category">${escapeHTML(habit.category)}</p>
                </div>

                <div class="habit-percentage">${percentage}</div>
            </div>

            <div class="habit-progress-track">
                <div
                    class="habit-progress-fill"
                    style="width:${stats.percentage ?? 0}%"
                ></div>
            </div>

            <div class="habit-stats">
                <span>✓ ${stats.completed}</span>
                <span>× ${stats.missed}</span>
                <span>○ ${stats.unrecorded}</span>
            </div>

            <div class="habit-actions">
                <button data-action="edit">Edit</button>
                <button data-action="archive">Archive</button>
            </div>

            ${renderCalendar(habit)}

        </article>
    `;
}

/* =====================================
   ARCHIVE SCREEN
===================================== */

function openArchive() {
    document.getElementById("archiveOverlay")?.remove();

    const archived = habits.filter(h => h.archived);

    const overlay = document.createElement("div");
    overlay.id = "archiveOverlay";
    overlay.className = "habit-overlay";

    overlay.innerHTML = `
        <div class="habit-modal">
            <div class="modal-heading">
                <h2>Archived Habits</h2>
                <button class="close-modal" id="closeArchive">×</button>
            </div>

            <div class="archive-list">
                ${archived.length ? archived.map(h => `
                    <div class="archive-item">
                        <div>
                            <strong>${escapeHTML(h.name)}</strong>
                            <p>${escapeHTML(h.category)}</p>
                        </div>
                        <button data-restore="${h.id}">Restore</button>
                        <button data-delete="${h.id}">Delete</button>
                    </div>
                `).join("") : `
                    <p class="muted">No archived habits yet.</p>
                `}
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("closeArchive").onclick = () => overlay.remove();

    overlay.addEventListener("click", e => {
        if (e.target === overlay) overlay.remove();

        const restoreId = e.target.dataset.restore;
        const deleteId = e.target.dataset.delete;

        if (restoreId) {
            const habit = habits.find(h => h.id === restoreId);
            if (habit) habit.archived = false;

            saveData();
            overlay.remove();
            renderAll();
        }

        if (deleteId) {
            if (!confirm("Permanently delete this habit and all its history?")) return;

            habits = habits.filter(h => h.id !== deleteId);
            saveData();
            overlay.remove();
            renderAll();
        }
    });
}

/* =====================================
   RENDER EVERYTHING
===================================== */

function renderAll() {
    const activeHabits = habits.filter(h => !h.archived);

    monthTitle.textContent = currentDate.toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
    );

    document.getElementById("totalHabits").textContent =
        activeHabits.length;

    let totalCompleted = 0;
    let totalMissed = 0;

    activeHabits.forEach(h => {
        const stats = getHabitStats(h);
        totalCompleted += stats.completed;
        totalMissed += stats.missed;
    });

    const recorded = totalCompleted + totalMissed;

    document.getElementById("completedCount").textContent =
        totalCompleted;

    document.getElementById("overallProgress").textContent =
        recorded
            ? Math.round(totalCompleted / recorded * 100) + "%"
            : "—";

    container.innerHTML = activeHabits.length
        ? activeHabits.map(renderHabitCard).join("")
        : `
            <div class="empty-state">
                <div class="empty-icon">✧</div>
                <h3>Start with one habit</h3>
                <p>Create a habit and begin tracking your progress.</p>
            </div>
        `;
}

/* =====================================
   EVENT LISTENERS
===================================== */


/* =====================================
   CATEGORY MANAGEMENT
===================================== */

const CATEGORY_STORAGE_KEY = "dayTrackerCategoriesV1";

function getCategories() {
    let saved = [];

    try {
        saved = JSON.parse(
            localStorage.getItem(CATEGORY_STORAGE_KEY)
        ) || [];
    } catch (error) {
        saved = [];
    }

    if (!Array.isArray(saved)) saved = [];

    saved = saved.filter(
        c => typeof c === "string" && c.trim()
    );

    // Include categories already used by existing habits
    habits.forEach(h => {
        const category = (h.category || "").trim();

        if (category && !saved.some(
            c => c.toLowerCase() === category.toLowerCase()
        )) {
            saved.push(category);
        }
    });

    ["Personal", "Uncategorized"].forEach(defaultCategory => {
        if (!saved.some(
            c => c.toLowerCase() === defaultCategory.toLowerCase()
        )) {
            saved.push(defaultCategory);
        }
    });

    return saved;
}

function saveCategories(categories) {
    localStorage.setItem(
        CATEGORY_STORAGE_KEY,
        JSON.stringify(categories)
    );
}

function openCategoryManager() {
    document.getElementById("categoryOverlay")?.remove();

    let categories = getCategories();
    saveCategories(categories);

    const overlay = document.createElement("div");
    overlay.id = "categoryOverlay";
    overlay.className = "habit-overlay";

    function renderCategoryList() {
        const list = overlay.querySelector("#categoryList");

        list.innerHTML = categories.map((category, index) => `
            <div class="archive-item">
                <div>
                    <strong>${escapeHTML(category)}</strong>
                </div>

                <button
                    type="button"
                    data-rename="${index}"
                >Rename</button>

                ${category.toLowerCase() !== "uncategorized"
                    ? `<button
                        type="button"
                        data-delete-category="${index}"
                    >Delete</button>`
                    : ""
                }
            </div>
        `).join("");
    }

    overlay.innerHTML = `
        <div class="habit-modal">
            <div class="modal-heading">
                <h2>Manage Categories</h2>

                <button
                    type="button"
                    class="close-modal"
                    id="closeCategory"
                >×</button>
            </div>

            <form id="categoryForm">
                <label for="newCategoryName">
                    Create a new category
                </label>

                <input
                    id="newCategoryName"
                    type="text"
                    maxlength="30"
                    placeholder="e.g. Fitness"
                    required
                >

                <button
                    type="submit"
                    class="save-habit-button"
                >Add Category</button>
            </form>

            <h3 style="margin-top: 22px;">
                Your Categories
            </h3>

            <div id="categoryList" class="archive-list"></div>
        </div>
    `;

    document.body.appendChild(overlay);

    renderCategoryList();

    document.getElementById("closeCategory").onclick = () => {
        overlay.remove();
    };

    overlay.addEventListener("click", e => {
        if (e.target === overlay) {
            overlay.remove();
        }
    });

    document.getElementById("categoryForm").addEventListener(
        "submit",
        e => {
            e.preventDefault();

            const input = document.getElementById("newCategoryName");
            const name = input.value.trim();

            if (!name) return;

            const exists = categories.some(
                c => c.toLowerCase() === name.toLowerCase()
            );

            if (exists) {
                alert("This category already exists.");
                return;
            }

            categories.push(name);

            saveCategories(categories);
            renderCategoryList();

            input.value = "";
        }
    );

    overlay.querySelector("#categoryList").addEventListener(
        "click",
        e => {
            const renameButton = e.target.closest("[data-rename]");
            const deleteButton = e.target.closest(
                "[data-delete-category]"
            );

            if (renameButton) {
                const index = Number(renameButton.dataset.rename);
                const oldName = categories[index];

                const newName = prompt(
                    "Enter the new category name:",
                    oldName
                );

                if (newName === null) return;

                const cleanName = newName.trim();

                if (!cleanName) {
                    alert("Category name cannot be empty.");
                    return;
                }

                const duplicate = categories.some(
                    (c, i) =>
                        i !== index &&
                        c.toLowerCase() === cleanName.toLowerCase()
                );

                if (duplicate) {
                    alert("This category already exists.");
                    return;
                }

                categories[index] = cleanName;

                habits.forEach(h => {
                    if (
                        (h.category || "").toLowerCase() ===
                        oldName.toLowerCase()
                    ) {
                        h.category = cleanName;
                    }
                });

                saveCategories(categories);
                saveData();
                renderCategoryList();
                renderAll();
            }

            if (deleteButton) {
                const index = Number(
                    deleteButton.dataset.deleteCategory
                );

                const category = categories[index];

                if (!category) return;

                if (!confirm(
                    `Delete "${category}"? Its habits will move to Uncategorized.`
                )) return;

                habits.forEach(h => {
                    if (
                        (h.category || "").toLowerCase() ===
                        category.toLowerCase()
                    ) {
                        h.category = "Uncategorized";
                    }
                });

                categories.splice(index, 1);

                saveCategories(categories);
                saveData();
                renderCategoryList();
                renderAll();
            }
        }
    );
}

document.getElementById("addHabitButton").addEventListener("click", () => {
    openHabitForm();
});

document.getElementById("prevMonth").addEventListener("click", () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderAll();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderAll();
});

document.getElementById("archiveButton").addEventListener("click", openArchive);

const categoryButton = document.getElementById("categoryButton");

if (categoryButton) {
    categoryButton.addEventListener("click", openCategoryManager);
}

document.getElementById("backButton").addEventListener("click", () => {
    window.location.href = "../index.html";
});

container.addEventListener("click", e => {
    const card = e.target.closest(".habit-card");
    if (!card) return;

    const habit = habits.find(h => h.id === card.dataset.habitId);
    if (!habit) return;

    const action = e.target.dataset.action;

    if (action === "edit") {
        openHabitForm(habit);
        return;
    }

    if (action === "archive") {
        if (!confirm(`Archive "${habit.name}"? Its history will be saved.`)) return;

        habit.archived = true;
        saveData();
        renderAll();
        return;
    }

    const dateButton = e.target.closest("[data-date]");

    if (dateButton && !dateButton.disabled) {
        showStatusMenu(habit.id, dateButton.dataset.date, dateButton);
    }
});

/* =====================================
   START
===================================== */

renderAll();
