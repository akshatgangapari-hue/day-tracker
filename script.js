document.addEventListener("DOMContentLoaded", () => {

    // =========================
    // HTML ELEMENTS
    // =========================

    const addTaskButton = document.querySelector(".add-task");

    const taskModal = document.querySelector("#taskModal");
    const closeModal = document.querySelector("#closeModal");
    const confirmTask = document.querySelector("#confirmTask");

    const taskName = document.querySelector("#taskName");
    const taskTime = document.querySelector("#taskTime");
    const taskCategory = document.querySelector("#taskCategory");

    const modalTitle = document.querySelector("#modalTitle");

    const actionMenuOverlay =
        document.querySelector("#actionMenuOverlay");

    const closeActionMenu =
        document.querySelector("#closeActionMenu");

    const editTaskButton =
        document.querySelector("#editTaskButton");

    const deleteTaskButton =
        document.querySelector("#deleteTaskButton");

    const deleteModal =
        document.querySelector("#deleteModal");

    const cancelDelete =
        document.querySelector("#cancelDelete");

    const confirmDelete =
        document.querySelector("#confirmDelete");

    const progressText =
        document.querySelector(".progress-info strong");

    const progressBar =
        document.querySelector(".progress");

    const taskCount =
        document.querySelector(".section-title span");

    const tasksSection =
        document.querySelector(".tasks");


    // =========================
    // STORAGE
    // =========================

    const STORAGE_KEY = "dayTrackerTasks";

    let editingTaskId = null;
    let selectedTaskId = null;

    function getTodayDateKey() {

        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    function getTasks() {

        const savedTasks =
            localStorage.getItem(STORAGE_KEY);

        if (!savedTasks) {
            return [];
        }

        let tasks;

        try {
            tasks = JSON.parse(savedTasks);
        } catch (error) {
            return [];
        }

        if (!Array.isArray(tasks)) {
            return [];
        }

        let migrated = false;
        const today = getTodayDateKey();
        const datedTasks = tasks.map(task => {
            if (task.date) {
                return task;
            }

            migrated = true;
            return { ...task, date: today };
        });

        if (migrated) {
            saveTasks(datedTasks);
        }

        return datedTasks;
    }


    function saveTasks(tasks) {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );
    }


    // =========================
    // UPDATE PROGRESS
    // =========================

    function updateProgress() {

        const todayTasks = getTasks().filter(
            task => task.date === getTodayDateKey()
        );

        const total = todayTasks.length;

        const completed = todayTasks.filter(
            task => task.completed
        ).length;

        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        progressText.textContent =
            percentage + "%";

        progressBar.style.width =
            percentage + "%";

        taskCount.textContent =
            completed + "/" + total;
    }


    // =========================
    // TASK COMPLETION
    // =========================

    function updateTaskCompletion(taskId, completed) {

        const tasks = getTasks();

        const task = tasks.find(
            item => item.id === taskId
        );

        if (task) {
            task.completed = completed;
            saveTasks(tasks);
        }
    }


    function activateCheckbox(button, taskId) {

        button.addEventListener("click", () => {

            const taskCard = button.closest(".task");

            const isCompleted =
                taskCard.classList.contains("completed");

            const newStatus = !isCompleted;

            taskCard.classList.toggle(
                "completed",
                newStatus
            );

            button.style.background =
                newStatus ? "#36CFC9" : "transparent";

            button.style.borderColor =
                newStatus ? "#36CFC9" : "#64777D";

            updateTaskCompletion(
                taskId,
                newStatus
            );

            updateProgress();
        });
    }


    // =========================
    // OPEN ADD TASK MODAL
    // =========================

    function openAddTaskModal() {

        editingTaskId = null;

        taskName.value = "";
        taskTime.value = "";
        taskCategory.value = "Study";

        modalTitle.textContent = "Add Task";
        confirmTask.textContent = "Add Task";

        taskModal.classList.add("active");

        taskName.focus();
    }


    // =========================
    // OPEN EDIT TASK MODAL
    // =========================

    function openEditTaskModal(taskId) {

        const tasks = getTasks();

        const task = tasks.find(
            item => item.id === taskId
        );

        if (!task) {
            return;
        }

        editingTaskId = taskId;

        taskName.value = task.name;

        taskTime.value =
            task.time === "Anytime" ? "" : task.time;

        taskCategory.value = task.category;

        modalTitle.textContent = "Edit Task";
        confirmTask.textContent = "Save Changes";

        taskModal.classList.add("active");

        taskName.focus();
    }


    // =========================
    // CLOSE TASK MODAL
    // =========================

    function closeTaskModal() {

        taskModal.classList.remove("active");

        editingTaskId = null;
    }


    // =========================
    // SAVE NEW OR EDITED TASK
    // =========================

    confirmTask.addEventListener("click", () => {

        const name = taskName.value.trim();

        if (name === "") {
            taskName.focus();
            return;
        }

        const time = taskTime.value || "Anytime";
        const category = taskCategory.value;

        const tasks = getTasks();


        // EDIT EXISTING TASK

        if (editingTaskId !== null) {

            const task = tasks.find(
                item => item.id === editingTaskId
            );

            if (!task) {
                closeTaskModal();
                return;
            }

            task.name = name;
            task.time = time;
            task.category = category;

            saveTasks(tasks);

        }

        // CREATE NEW TASK

        else {

            const newTaskData = {
                id: Date.now().toString(),
                name: name,
                time: time,
                category: category,
                completed: false,
                date: getTodayDateKey()
            };

            tasks.push(newTaskData);

            saveTasks(tasks);
        }


        renderAllTasks();

        closeTaskModal();
    });


    // =========================
    // OPEN ACTION MENU
    // =========================

    function openActionMenu(taskId) {

        selectedTaskId = taskId;

        actionMenuOverlay.classList.add("active");
    }


    // =========================
    // CLOSE ACTION MENU
    // =========================

    function closeMenu() {

        actionMenuOverlay.classList.remove("active");
    }


    // =========================
    // EDIT BUTTON
    // =========================

    editTaskButton.addEventListener("click", () => {

        const taskId = selectedTaskId;

        closeMenu();

        if (taskId !== null) {
            openEditTaskModal(taskId);
        }
    });


    // =========================
    // DELETE BUTTON
    // =========================

    deleteTaskButton.addEventListener("click", () => {

        closeMenu();

        deleteModal.classList.add("active");
    });


    // =========================
    // CLOSE DELETE MODAL
    // =========================

    function closeDeleteModal() {

        deleteModal.classList.remove("active");

        selectedTaskId = null;
    }


    cancelDelete.addEventListener("click", () => {

        closeDeleteModal();
    });


    // =========================
    // CONFIRM DELETE
    // =========================

    confirmDelete.addEventListener("click", () => {

        if (selectedTaskId === null) {
            closeDeleteModal();
            return;
        }

        const updatedTasks = getTasks().filter(
            task => task.id !== selectedTaskId
        );

        saveTasks(updatedTasks);

        closeDeleteModal();

        renderAllTasks();
    });


    // =========================
    // CREATE TASK CARD
    // =========================

    function createTask(taskData) {

        const newTask = document.createElement("div");

        newTask.className = "task";

        if (taskData.completed) {
            newTask.classList.add("completed");
        }


        // CHECKBOX

        const checkbox = document.createElement("button");

        checkbox.className = "check";
        checkbox.setAttribute(
            "aria-label",
            "Mark task as complete"
        );


        // TASK INFORMATION

        const taskInfo = document.createElement("div");

        const taskTitle = document.createElement("h3");

        taskTitle.textContent = taskData.name;

        const taskDetails = document.createElement("p");

        taskDetails.textContent =
            taskData.time + " • " + taskData.category;

        taskInfo.appendChild(taskTitle);
        taskInfo.appendChild(taskDetails);


        // THREE DOTS BUTTON

        const actionButton = document.createElement("button");

        actionButton.className = "task-actions";
        actionButton.textContent = "⋮";

        actionButton.setAttribute(
            "aria-label",
            "Task options"
        );

        actionButton.addEventListener("click", () => {

            openActionMenu(taskData.id);
        });


        // RESTORE COMPLETED STATE

        if (taskData.completed) {

            checkbox.style.background = "#36CFC9";
            checkbox.style.borderColor = "#36CFC9";
        }


        // BUILD TASK CARD

        newTask.appendChild(checkbox);
        newTask.appendChild(taskInfo);
        newTask.appendChild(actionButton);

        tasksSection.appendChild(newTask);


        // ACTIVATE CHECKBOX

        activateCheckbox(
            checkbox,
            taskData.id
        );
    }


    // =========================
    // RENDER ALL TASKS
    // =========================

    function renderAllTasks() {

        const oldTasks =
            tasksSection.querySelectorAll(".task");

        oldTasks.forEach(task => {
            task.remove();
        });

        const today = getTodayDateKey();
        const savedTasks = getTasks().filter(
            task => task.date === today
        );

        savedTasks.forEach(task => {
            createTask(task);
        });

        updateProgress();
    }


    // =========================
    // LOAD SAVED TASKS
    // =========================

    function loadTasks() {

        renderAllTasks();
    }


    // =========================
    // BUTTON EVENTS
    // =========================

    addTaskButton.addEventListener("click", () => {

        openAddTaskModal();
    });


    closeModal.addEventListener("click", () => {

        closeTaskModal();
    });


    closeActionMenu.addEventListener("click", () => {

        closeMenu();
    });


    // Close overlays by tapping outside their content

    taskModal.addEventListener("click", event => {

        if (event.target === taskModal) {
            closeTaskModal();
        }
    });


    actionMenuOverlay.addEventListener("click", event => {

        if (event.target === actionMenuOverlay) {
            closeMenu();
        }
    });


    deleteModal.addEventListener("click", event => {

        if (event.target === deleteModal) {
            closeDeleteModal();
        }
    });


    // Close overlays with Escape key

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeTaskModal();
            closeMenu();
            closeDeleteModal();
        }
    });

    // =========================
    // START APP
    // =========================

    loadTasks();
  
    // Day Tracker signature opening
    const openingScreen = document.getElementById("openingScreen");

    if (openingScreen) {
        openingScreen.addEventListener("animationend", function (event) {
            if (event.animationName === "openingFade") {
                openingScreen.remove();

document.querySelector(".app").classList.add("app-visible");
            }
        });
    }


});



if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./service-worker.js")
            .then(() => {
                console.log("Day Tracker offline support enabled!");
            })
            .catch(error => {
                console.error("Service Worker registration failed:", error);
            });
    });
}

