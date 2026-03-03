function openFeatures(){
    var allElems = document.querySelectorAll('.elem')
var allFullElems = document.querySelectorAll('.fullElem')
var allFullElemsBackBtn = document.querySelectorAll('.fullElem .back')
allFullElems.forEach(function(page){
    page.style.display = 'none'
})
allElems.forEach(function(elem){
    elem.addEventListener('click',function(){
        var targetPage = allFullElems[elem.id]
        if (!targetPage) return
        var useFlexLayout = targetPage.classList.contains('daily-planner-fullpage') || targetPage.classList.contains('pomodoro-fullpage') || targetPage.classList.contains('goals-fullpage')
        targetPage.style.display = useFlexLayout ? 'flex' : 'block'
    })
})
allFullElemsBackBtn.forEach(function(back){
    back.addEventListener('click',function(){
        var targetPage = allFullElems[back.id]
        if (!targetPage) return
        targetPage.style.display = 'none'
    })
})

} 
openFeatures()

function dashboardWeatherCard() {
    var hero = document.querySelector('.dashboard-hero');
    if (!hero) return;

    var dateEl = hero.querySelector('.hero-date');
    var timeEl = hero.querySelector('.hero-time');
    var dayEl = hero.querySelector('.hero-day');
    var locationEl = hero.querySelector('.hero-location');
    var tempEl = hero.querySelector('.hero-temp');
    var conditionEl = hero.querySelector('.hero-condition');
    var humidityEl = hero.querySelector('.hero-humidity');
    var windEl = hero.querySelector('.hero-wind');
    var statusEl = hero.querySelector('.hero-status');
    var refreshBtn = hero.querySelector('#refresh-weather');
    var defaultWeatherLocation = {
        lat: 26.7606,
        lon: 83.3732,
        label: 'Gorakhpur, UP'
    };

    if (!dateEl || !timeEl || !dayEl || !locationEl || !tempEl || !conditionEl || !humidityEl || !windEl || !statusEl || !refreshBtn) return;

    var weatherCodeMap = {
        0: 'Clear Sky',
        1: 'Mainly Clear',
        2: 'Partly Cloudy',
        3: 'Overcast',
        45: 'Fog',
        48: 'Rime Fog',
        51: 'Light Drizzle',
        53: 'Drizzle',
        55: 'Heavy Drizzle',
        61: 'Light Rain',
        63: 'Rain',
        65: 'Heavy Rain',
        71: 'Light Snow',
        73: 'Snow',
        75: 'Heavy Snow',
        80: 'Rain Showers',
        81: 'Rain Showers',
        82: 'Heavy Showers',
        95: 'Thunderstorm'
    };

    function updateDateTime() {
        var now = new Date();
        dateEl.textContent = now.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        timeEl.textContent = now.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
        dayEl.textContent = now.toLocaleDateString('en-IN', {
            weekday: 'long'
        });
    }

    async function getLocationName(lat, lon) {
        try {
            var locationResponse = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + lat + '&lon=' + lon);
            if (!locationResponse.ok) throw new Error('Location API failed');
            var locationData = await locationResponse.json();
            var address = locationData.address || {};
            var city = address.city || address.town || address.village || address.county || 'Current Location';
            var state = address.state ? ', ' + address.state : '';
            return city + state;
        } catch (error) {
            return 'Current Location';
        }
    }

    async function getWeather(lat, lon) {
        var weatherResponse = await fetch(
            'https://api.open-meteo.com/v1/forecast?latitude=' + lat +
            '&longitude=' + lon +
            '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto'
        );
        if (!weatherResponse.ok) {
            throw new Error('Weather API failed');
        }
        var weatherData = await weatherResponse.json();
        return weatherData.current;
    }

    async function getIpApproxLocation() {
        try {
            var ipResponse = await fetch('https://ipapi.co/json/');
            if (!ipResponse.ok) throw new Error('IP location API failed');
            var ipData = await ipResponse.json();
            var lat = Number(ipData.latitude);
            var lon = Number(ipData.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

            var city = ipData.city || 'Approx Location';
            var region = ipData.region ? ', ' + ipData.region : '';
            return {
                lat: lat,
                lon: lon,
                label: city + region
            };
        } catch (error) {
            return null;
        }
    }

    async function loadWeather(lat, lon, placeFallback) {
        statusEl.textContent = 'Updating weather...';
        try {
            var weatherPromise = getWeather(lat, lon);
            var locationPromise = getLocationName(lat, lon);
            var results = await Promise.all([weatherPromise, locationPromise]);
            var current = results[0];
            var place = results[1];
            locationEl.textContent = placeFallback || place;
            tempEl.textContent = Math.round(current.temperature_2m) + '\u00b0C';
            conditionEl.textContent = weatherCodeMap[current.weather_code] || 'Weather Updated';
            humidityEl.textContent = Math.round(current.relative_humidity_2m) + '%';
            windEl.textContent = Math.round(current.wind_speed_10m) + ' km/h';
            statusEl.textContent = 'Last updated at ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        } catch (error) {
            statusEl.textContent = 'Unable to fetch weather right now.';
        }
    }

    async function loadIpOrDefault(reasonText) {
        statusEl.textContent = reasonText + ' Trying approximate location...';
        var ipLocation = await getIpApproxLocation();
        if (ipLocation) {
            loadWeather(ipLocation.lat, ipLocation.lon, ipLocation.label);
            return;
        }
        loadWeather(defaultWeatherLocation.lat, defaultWeatherLocation.lon, defaultWeatherLocation.label);
        statusEl.textContent = reasonText + ' Showing default city.';
    }

    function detectAndLoadWeather() {
        if (!window.isSecureContext) {
            loadIpOrDefault('Insecure host.');
            return;
        }

        if (!navigator.geolocation) {
            loadIpOrDefault('Geolocation unsupported.');
            return;
        }

        statusEl.textContent = 'Detecting location...';
        navigator.geolocation.getCurrentPosition(
            function (position) {
                loadWeather(position.coords.latitude, position.coords.longitude);
            },
            function () {
                loadIpOrDefault('Location blocked.');
            },
            {
                enableHighAccuracy: true,
                timeout: 12000,
                maximumAge: 300000
            }
        );
    }

    updateDateTime();
    setInterval(updateDateTime, 1000);
    refreshBtn.addEventListener('click', detectAndLoadWeather);
    detectAndLoadWeather();
}
dashboardWeatherCard()

function todoList(){
    var form = document.querySelector('.addTask form');
    var allTask = document.querySelector('.allTask');
    var taskInput = document.querySelector('.addTask form #task-input');
    var taskDetailsInput = document.querySelector('.addTask form #task-details-input');
    var taskCheckbox = document.querySelector('.addTask form #check');
    if (!form || !allTask || !taskInput || !taskDetailsInput || !taskCheckbox) return;

    var storageKey = 'todoTasksV2';
    var legacyTasks = JSON.parse(localStorage.getItem('currentTask') || '[]');
    var currentTask = JSON.parse(localStorage.getItem(storageKey) || 'null');
    var activeFilter = 'all';
    var searchQuery = '';

    function safeText(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeTask(item, idx) {
        return {
            id: item.id || ('task_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 10000)),
            task: String(item.task || '').trim(),
            details: String(item.details || '').trim(),
            imp: !!item.imp,
            completed: !!item.completed,
            createdAt: item.createdAt || new Date().toISOString()
        };
    }

    if (!Array.isArray(currentTask)) {
        currentTask = Array.isArray(legacyTasks) ? legacyTasks.map(normalizeTask).filter(function (task) { return task.task; }) : [];
    } else {
        currentTask = currentTask.map(normalizeTask).filter(function (task) { return task.task; });
    }

    function saveTask() {
        localStorage.setItem(storageKey, JSON.stringify(currentTask));
        // Keep old key for compatibility with earlier version.
        localStorage.setItem('currentTask', JSON.stringify(currentTask));
    }

    function getTaskById(taskId) {
        return currentTask.find(function (task) {
            return task.id === taskId;
        });
    }

    function getFilteredTasks() {
        var search = searchQuery.trim().toLowerCase();
        return currentTask
            .filter(function (task) {
                if (activeFilter === 'pending' && task.completed) return false;
                if (activeFilter === 'completed' && !task.completed) return false;
                if (activeFilter === 'important' && !task.imp) return false;
                if (!search) return true;
                return task.task.toLowerCase().includes(search) || task.details.toLowerCase().includes(search);
            })
            .sort(function (a, b) {
                if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
                if (a.imp !== b.imp) return Number(b.imp) - Number(a.imp);
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
    }

    function getSummary() {
        var total = currentTask.length;
        var completed = currentTask.filter(function (task) { return task.completed; }).length;
        var important = currentTask.filter(function (task) { return task.imp; }).length;
        return {
            total: total,
            pending: total - completed,
            completed: completed,
            important: important
        };
    }

    function renderTaskCard(task) {
        var taskClasses = 'task';
        if (task.completed) taskClasses += ' is-completed';
        var impBadge = task.imp ? '<span class="task-chip chip-important">Important</span>' : '';
        var completedBadge = task.completed ? '<span class="task-chip chip-complete">Done</span>' : '';
        var detailsHtml = task.details ? safeText(task.details) : 'No details added';

        return `
            <article class="${taskClasses}">
                <div class="task-main">
                    <h5>${safeText(task.task)} ${impBadge} ${completedBadge}</h5>
                    <p class="task-details">${detailsHtml}</p>
                </div>
                <div class="task-actions">
                    <button class="task-btn toggle-btn" data-action="toggle" data-id="${task.id}" type="button">${task.completed ? 'Undo' : 'Done'}</button>
                    <button class="task-btn priority-btn" data-action="priority" data-id="${task.id}" type="button">${task.imp ? 'Unmark' : 'Priority'}</button>
                    <button class="task-btn edit-btn" data-action="edit" data-id="${task.id}" type="button">Edit</button>
                    <button class="task-btn delete-btn" data-action="delete" data-id="${task.id}" type="button">Delete</button>
                </div>
            </article>
        `;
    }

    function renderTask() {
        var summary = getSummary();
        var visibleTasks = getFilteredTasks();

        allTask.innerHTML = `
            <div class="todo-board-header">
                <div class="todo-summary">
                    <p><span>${summary.total}</span>Total</p>
                    <p><span>${summary.pending}</span>Pending</p>
                    <p><span>${summary.completed}</span>Completed</p>
                    <p><span>${summary.important}</span>Important</p>
                </div>
                <div class="todo-search-row">
                    <input id="todo-search" type="search" placeholder="Search tasks..." value="${safeText(searchQuery)}">
                    <button class="todo-clear-completed" type="button">Clear Completed</button>
                </div>
                <div class="todo-filter-row">
                    <button class="todo-filter-btn ${activeFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">All</button>
                    <button class="todo-filter-btn ${activeFilter === 'pending' ? 'active' : ''}" data-filter="pending" type="button">Pending</button>
                    <button class="todo-filter-btn ${activeFilter === 'completed' ? 'active' : ''}" data-filter="completed" type="button">Completed</button>
                    <button class="todo-filter-btn ${activeFilter === 'important' ? 'active' : ''}" data-filter="important" type="button">Important</button>
                </div>
            </div>
            <div class="todo-task-list">
                ${visibleTasks.length ? visibleTasks.map(renderTaskCard).join('') : '<p class="todo-empty">No tasks found for this filter.</p>'}
            </div>
        `;

        var searchInput = allTask.querySelector('#todo-search');
        var filterButtons = allTask.querySelectorAll('.todo-filter-btn');
        var clearCompletedBtn = allTask.querySelector('.todo-clear-completed');
        var taskActionButtons = allTask.querySelectorAll('.task-btn[data-action]');

        searchInput.addEventListener('input', function () {
            searchQuery = searchInput.value;
            var cursorPos = searchInput.selectionStart || searchQuery.length;
            renderTask();
            var newSearchInput = allTask.querySelector('#todo-search');
            if (newSearchInput) {
                newSearchInput.focus();
                newSearchInput.setSelectionRange(cursorPos, cursorPos);
            }
        });

        filterButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                activeFilter = button.dataset.filter;
                renderTask();
            });
        });

        clearCompletedBtn.addEventListener('click', function () {
            var hasCompleted = currentTask.some(function (task) { return task.completed; });
            if (!hasCompleted) return;
            currentTask = currentTask.filter(function (task) {
                return !task.completed;
            });
            saveTask();
            renderTask();
        });

        taskActionButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                var taskId = button.dataset.id;
                var action = button.dataset.action;
                var task = getTaskById(taskId);
                if (!task) return;

                if (action === 'toggle') {
                    task.completed = !task.completed;
                } else if (action === 'priority') {
                    task.imp = !task.imp;
                } else if (action === 'edit') {
                    var updatedTitle = prompt('Edit task title', task.task);
                    if (updatedTitle === null) return;
                    updatedTitle = updatedTitle.trim();
                    if (!updatedTitle) return;

                    var updatedDetails = prompt('Edit task details', task.details || '');
                    if (updatedDetails === null) return;

                    task.task = updatedTitle;
                    task.details = updatedDetails.trim();
                } else if (action === 'delete') {
                    currentTask = currentTask.filter(function (item) {
                        return item.id !== taskId;
                    });
                }

                saveTask();
                renderTask();
            });
        });
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = taskInput.value.trim();
        var details = taskDetailsInput.value.trim();
        if (!title) return;

        currentTask.push({
            id: 'task_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            task: title,
            details: details,
            imp: taskCheckbox.checked,
            completed: false,
            createdAt: new Date().toISOString()
        });

        saveTask();
        renderTask();

        taskInput.value = '';
        taskDetailsInput.value = '';
        taskCheckbox.checked = false;
    });

    saveTask();
    renderTask();
}
todoList()
function dailyPlanner(){
    var plannerPage = document.querySelector('.daily-planner-fullpage');
    if (!plannerPage) return;

    var dayPlanner = plannerPage.querySelector('.day-planner');
    var dateLabel = plannerPage.querySelector('.planner-date');
    var statsLabel = plannerPage.querySelector('.planner-stats');
    var progressFill = plannerPage.querySelector('.planner-progress-fill');
    var filterButtons = plannerPage.querySelectorAll('.planner-filter-btn');
    var focusCurrentHourBtn = plannerPage.querySelector('#focusCurrentHour');
    var clearCompletedBtn = plannerPage.querySelector('#clearCompleted');
    var clearPlannerBtn = plannerPage.querySelector('#clearPlanner');

    var storageKey = 'dayPlanDataV2';
    var legacyData = JSON.parse(localStorage.getItem('dayPlanData')) || {};
    var state = JSON.parse(localStorage.getItem(storageKey));

    if (!state || typeof state !== 'object' || !state.slots) {
        state = { slots: {} };
        Object.keys(legacyData).forEach(function (idx) {
            var text = String(legacyData[idx] || '').trim();
            if (text) {
                state.slots[idx] = { text: text, done: false };
            }
        });
    }

    var activeFilter = 'all';
    var midnightRefreshTimer = null;

    var hours = Array.from({ length: 24 }, function (_, idx) {
        var start = String(idx).padStart(2, '0');
        var end = String((idx + 1) % 24).padStart(2, '0');
        return start + ':00-' + end + ':00';
    });

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getSlot(idx) {
        if (!state.slots[idx]) {
            state.slots[idx] = { text: '', done: false };
        }
        return state.slots[idx];
    }

    function save() {
        localStorage.setItem(storageKey, JSON.stringify(state));
        var legacyShape = {};
        Object.keys(state.slots).forEach(function (idx) {
            legacyShape[idx] = state.slots[idx].text || '';
        });
        localStorage.setItem('dayPlanData', JSON.stringify(legacyShape));
    }

    function refreshSummary() {
        var doneCount = 0;
        var plannedCount = 0;
        for (var i = 0; i < 24; i++) {
            var slot = getSlot(i);
            if (slot.text.trim()) plannedCount++;
            if (slot.done) doneCount++;
        }
        statsLabel.textContent = doneCount + ' of 24 slots completed';
        progressFill.style.width = ((doneCount / 24) * 100).toFixed(1) + '%';
        dateLabel.textContent = new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }) + ' | Planned: ' + plannedCount;
    }

    function scheduleMidnightRefresh() {
        if (midnightRefreshTimer) {
            clearTimeout(midnightRefreshTimer);
        }

        var now = new Date();
        var nextMidnight = new Date(now);
        nextMidnight.setHours(24, 0, 0, 0);
        var msUntilMidnight = nextMidnight.getTime() - now.getTime() + 50;

        midnightRefreshTimer = setTimeout(function () {
            renderPlanner();
            scheduleMidnightRefresh();
        }, msUntilMidnight);
    }

    function slotVisible(slot) {
        if (activeFilter === 'planned') return !!slot.text.trim() && !slot.done;
        if (activeFilter === 'done') return !!slot.done;
        return true;
    }

    function bindPlannerEvents() {
        var textareas = dayPlanner.querySelectorAll('textarea[data-slot]');
        var doneButtons = dayPlanner.querySelectorAll('.slot-done');

        textareas.forEach(function (textarea) {
            textarea.addEventListener('input', function () {
                var idx = textarea.dataset.slot;
                var slot = getSlot(idx);
                slot.text = textarea.value;
                if (!slot.text.trim()) slot.done = false;
                textarea.closest('.day-planner-time').classList.toggle('done', !!slot.done);
                save();
                refreshSummary();
            });
        });

        doneButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                var idx = button.dataset.slot;
                var slot = getSlot(idx);
                if (!slot.text.trim()) return;
                slot.done = !slot.done;
                save();
                renderPlanner();
            });
        });
    }

    function renderPlanner() {
        var currentHour = new Date().getHours();
        var html = '';

        hours.forEach(function (label, idx) {
            var slot = getSlot(idx);
            if (!slotVisible(slot)) return;

            var rowClass = 'day-planner-time';
            if (idx === currentHour) rowClass += ' current-hour';
            if (slot.done) rowClass += ' done';

            html += '<div class="' + rowClass + '">';
            html += '<p>' + label + '</p>';
            html += '<textarea data-slot="' + idx + '" placeholder="What is the plan for this hour?">' + escapeHtml(slot.text) + '</textarea>';
            html += '<button class="slot-done" data-slot="' + idx + '" type="button" title="Mark done">\u2713</button>';
            html += '</div>';
        });

        if (!html) {
            html = '<p class="day-planner-empty">No slots match this filter.</p>';
        }

        dayPlanner.innerHTML = html;
        bindPlannerEvents();
        refreshSummary();
    }

    filterButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            activeFilter = button.dataset.filter;
            filterButtons.forEach(function (btn) {
                btn.classList.toggle('active', btn === button);
            });
            renderPlanner();
        });
    });

    focusCurrentHourBtn.addEventListener('click', function () {
        var currentSlot = dayPlanner.querySelector('.day-planner-time.current-hour');
        if (currentSlot) {
            currentSlot.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });

    clearCompletedBtn.addEventListener('click', function () {
        Object.keys(state.slots).forEach(function (idx) {
            if (state.slots[idx].done) {
                state.slots[idx] = { text: '', done: false };
            }
        });
        save();
        renderPlanner();
    });

    clearPlannerBtn.addEventListener('click', function () {
        var shouldClear = confirm('Clear all planner slots?');
        if (!shouldClear) return;
        state = { slots: {} };
        save();
        renderPlanner();
    });

    renderPlanner();
    scheduleMidnightRefresh();
}
dailyPlanner()

function dailyGoalsTracker() {
    var goalsPage = document.querySelector('.goals-fullpage');
    if (!goalsPage) return;

    var goalsForm = goalsPage.querySelector('.goals-form');
    var goalsList = goalsPage.querySelector('.goals-list');
    var filterButtons = goalsPage.querySelectorAll('.goals-filter-btn');
    var clearCompletedBtn = goalsPage.querySelector('#goals-clear-completed');

    var dateLabel = goalsPage.querySelector('.goals-date-label');
    var totalEl = goalsPage.querySelector('#goals-total');
    var pendingEl = goalsPage.querySelector('#goals-pending');
    var completedEl = goalsPage.querySelector('#goals-completed');
    var progressEl = goalsPage.querySelector('#goals-progress');

    var titleInput = goalsPage.querySelector('#goal-title');
    var noteInput = goalsPage.querySelector('#goal-note');
    var categoryInput = goalsPage.querySelector('#goal-category');
    var targetInput = goalsPage.querySelector('#goal-target');
    var progressInput = goalsPage.querySelector('#goal-progress');
    var priorityInput = goalsPage.querySelector('#goal-priority');

    if (!goalsForm || !goalsList || !dateLabel || !totalEl) return;

    var storageKey = 'dailyGoalsStateV1';
    var activeFilter = 'all';
    var midnightRefreshTimer = null;

    function getDateKey() {
        var now = new Date();
        var year = now.getFullYear();
        var month = String(now.getMonth() + 1).padStart(2, '0');
        var day = String(now.getDate()).padStart(2, '0');
        return year + '-' + month + '-' + day;
    }

    function safeText(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function clamp(value, min, max, fallback) {
        var parsed = Number(value);
        if (!Number.isFinite(parsed)) return fallback;
        return Math.min(max, Math.max(min, Math.round(parsed)));
    }

    function normalizeGoal(goal, idx) {
        var target = clamp(goal.target, 1, 500, 1);
        var progress = clamp(goal.progress, 0, 10000, 0);
        return {
            id: goal.id || ('goal_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 10000)),
            title: String(goal.title || '').trim(),
            note: String(goal.note || '').trim(),
            category: String(goal.category || 'Personal'),
            target: target,
            progress: progress,
            priority: !!goal.priority,
            completed: !!goal.completed || progress >= target,
            createdAt: goal.createdAt || new Date().toISOString()
        };
    }

    function loadState() {
        var todayKey = getDateKey();
        var saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (!saved || typeof saved !== 'object') {
            return { date: todayKey, goals: [], history: [] };
        }

        var state = {
            date: saved.date || todayKey,
            goals: Array.isArray(saved.goals) ? saved.goals.map(normalizeGoal).filter(function (goal) { return goal.title; }) : [],
            history: Array.isArray(saved.history) ? saved.history : []
        };

        if (state.date !== todayKey) {
            if (state.goals.length) {
                var completedCount = state.goals.filter(function (goal) { return goal.completed || goal.progress >= goal.target; }).length;
                state.history.unshift({
                    date: state.date,
                    total: state.goals.length,
                    completed: completedCount
                });
                state.history = state.history.slice(0, 15);
            }
            state.date = todayKey;
            state.goals = [];
        }

        return state;
    }

    var state = loadState();

    function saveState() {
        localStorage.setItem(storageKey, JSON.stringify(state));
    }

    function scheduleMidnightRefresh() {
        if (midnightRefreshTimer) {
            clearTimeout(midnightRefreshTimer);
        }

        var now = new Date();
        var nextMidnight = new Date(now);
        nextMidnight.setHours(24, 0, 0, 0);
        var msUntilMidnight = nextMidnight.getTime() - now.getTime() + 50;

        midnightRefreshTimer = setTimeout(function () {
            state = loadState();
            saveState();
            renderGoals();
            scheduleMidnightRefresh();
        }, msUntilMidnight);
    }

    function isDone(goal) {
        return !!goal.completed || goal.progress >= goal.target;
    }

    function goalPercent(goal) {
        if (!goal.target) return 0;
        return Math.min(100, Math.round((goal.progress / goal.target) * 100));
    }

    function getSummary(goals) {
        var total = goals.length;
        var completed = goals.filter(function (goal) { return isDone(goal); }).length;
        var pending = total - completed;
        var overall = total ? Math.round((completed / total) * 100) : 0;
        return {
            total: total,
            completed: completed,
            pending: pending,
            overall: overall
        };
    }

    function updateHeader(summary) {
        var lastHistory = state.history[0];
        var todayText = new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        if (lastHistory && lastHistory.date) {
            dateLabel.textContent = todayText + ' | Yesterday: ' + lastHistory.completed + '/' + lastHistory.total + ' done';
        } else {
            dateLabel.textContent = todayText + ' | Fresh daily board';
        }

        totalEl.textContent = String(summary.total);
        pendingEl.textContent = String(summary.pending);
        completedEl.textContent = String(summary.completed);
        progressEl.textContent = summary.overall + '%';
    }

    function getFilteredGoals() {
        return state.goals
            .filter(function (goal) {
                if (activeFilter === 'pending' && isDone(goal)) return false;
                if (activeFilter === 'completed' && !isDone(goal)) return false;
                if (activeFilter === 'priority' && !goal.priority) return false;
                return true;
            })
            .sort(function (a, b) {
                if (isDone(a) !== isDone(b)) return Number(isDone(a)) - Number(isDone(b));
                if (a.priority !== b.priority) return Number(b.priority) - Number(a.priority);
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
    }

    function renderGoalCard(goal) {
        var done = isDone(goal);
        var percent = goalPercent(goal);
        var classes = 'goal-item';
        if (done) classes += ' done';
        if (goal.priority) classes += ' priority';
        var noteHtml = goal.note ? safeText(goal.note) : 'No note added';

        return `
            <article class="${classes}">
                <div class="goal-head">
                    <h4>${safeText(goal.title)}</h4>
                    <div class="goal-chips">
                        <span class="goal-chip category">${safeText(goal.category)}</span>
                        ${goal.priority ? '<span class="goal-chip priority">High Priority</span>' : ''}
                        ${done ? '<span class="goal-chip done">Done</span>' : ''}
                    </div>
                </div>
                <p class="goal-note">${noteHtml}</p>
                <div class="goal-progress-row">
                    <div class="goal-progress-track"><span style="width:${percent}%;"></span></div>
                    <p>${goal.progress}/${goal.target} (${percent}%)</p>
                </div>
                <div class="goal-actions">
                    <button class="goal-btn add" data-action="add-progress" data-id="${goal.id}" type="button">+1</button>
                    <button class="goal-btn toggle" data-action="toggle-done" data-id="${goal.id}" type="button">${done ? 'Undo' : 'Done'}</button>
                    <button class="goal-btn priority" data-action="toggle-priority" data-id="${goal.id}" type="button">${goal.priority ? 'Normal' : 'Priority'}</button>
                    <button class="goal-btn edit" data-action="edit" data-id="${goal.id}" type="button">Edit</button>
                    <button class="goal-btn delete" data-action="delete" data-id="${goal.id}" type="button">Delete</button>
                </div>
            </article>
        `;
    }

    function renderGoals() {
        var summary = getSummary(state.goals);
        updateHeader(summary);
        filterButtons.forEach(function (button) {
            button.classList.toggle('active', button.dataset.filter === activeFilter);
        });

        var filtered = getFilteredGoals();
        goalsList.innerHTML = filtered.length
            ? filtered.map(renderGoalCard).join('')
            : '<p class="goals-empty">No goals in this view. Add a new goal to start your day.</p>';
    }

    goalsForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = titleInput.value.trim();
        if (!title) return;

        var target = clamp(targetInput.value, 1, 500, 1);
        var startProgress = clamp(progressInput.value, 0, 10000, 0);
        var goal = {
            id: 'goal_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            title: title,
            note: noteInput.value.trim(),
            category: categoryInput.value || 'Personal',
            target: target,
            progress: startProgress,
            priority: !!priorityInput.checked,
            completed: startProgress >= target,
            createdAt: new Date().toISOString()
        };

        state.goals.push(goal);
        saveState();
        renderGoals();

        goalsForm.reset();
        categoryInput.value = 'Study';
        targetInput.value = '1';
        progressInput.value = '0';
    });

    filterButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            activeFilter = button.dataset.filter || 'all';
            renderGoals();
        });
    });

    clearCompletedBtn.addEventListener('click', function () {
        var before = state.goals.length;
        state.goals = state.goals.filter(function (goal) {
            return !isDone(goal);
        });
        if (state.goals.length === before) return;
        saveState();
        renderGoals();
    });

    goalsList.addEventListener('click', function (event) {
        var actionBtn = event.target.closest('button[data-action]');
        if (!actionBtn) return;
        var goalId = actionBtn.dataset.id;
        var action = actionBtn.dataset.action;

        var goal = state.goals.find(function (item) { return item.id === goalId; });
        if (!goal) return;

        if (action === 'add-progress') {
            goal.progress += 1;
            if (goal.progress >= goal.target) goal.completed = true;
        } else if (action === 'toggle-done') {
            if (isDone(goal)) {
                goal.completed = false;
                if (goal.progress >= goal.target) {
                    goal.progress = Math.max(0, goal.target - 1);
                }
            } else {
                goal.completed = true;
                if (goal.progress < goal.target) goal.progress = goal.target;
            }
        } else if (action === 'toggle-priority') {
            goal.priority = !goal.priority;
        } else if (action === 'edit') {
            var nextTitle = prompt('Edit goal title', goal.title);
            if (nextTitle === null) return;
            nextTitle = nextTitle.trim();
            if (!nextTitle) return;

            var nextNote = prompt('Edit note', goal.note || '');
            if (nextNote === null) return;

            var nextTarget = prompt('Edit target number', String(goal.target));
            if (nextTarget === null) return;
            var parsedTarget = clamp(nextTarget, 1, 500, goal.target);

            var nextProgress = prompt('Edit current progress', String(goal.progress));
            if (nextProgress === null) return;
            var parsedProgress = clamp(nextProgress, 0, 10000, goal.progress);

            goal.title = nextTitle;
            goal.note = nextNote.trim();
            goal.target = parsedTarget;
            goal.progress = parsedProgress;
            goal.completed = parsedProgress >= parsedTarget;
        } else if (action === 'delete') {
            state.goals = state.goals.filter(function (item) {
                return item.id !== goalId;
            });
        }

        saveState();
        renderGoals();
    });

    saveState();
    renderGoals();
    scheduleMidnightRefresh();
}
dailyGoalsTracker()

function pomodoroTimer() {
    var pomoPage = document.querySelector('.pomodoro-fullpage');
    if (!pomoPage) return;

    var modeButtons = pomoPage.querySelectorAll('.pomo-mode-btn');
    var timeValue = pomoPage.querySelector('.pomo-time-value');
    var currentLabel = pomoPage.querySelector('.pomo-current-label');
    var cycleMeta = pomoPage.querySelector('.pomo-cycle-meta');
    var statusMsg = pomoPage.querySelector('.pomo-status-msg');
    var controlButtons = pomoPage.querySelectorAll('.pomo-ctrl[data-action]');
    var ringProgress = pomoPage.querySelector('.pomo-ring-progress');

    var focusInput = pomoPage.querySelector('#pomo-focus-min');
    var shortInput = pomoPage.querySelector('#pomo-short-min');
    var longInput = pomoPage.querySelector('#pomo-long-min');
    var cyclesInput = pomoPage.querySelector('#pomo-cycles');
    var autoBreakInput = pomoPage.querySelector('#pomo-auto-break');
    var autoFocusInput = pomoPage.querySelector('#pomo-auto-focus');
    var saveSettingsBtn = pomoPage.querySelector('#pomo-save-settings');
    var resetSettingsBtn = pomoPage.querySelector('#pomo-reset-settings');

    var todayFocusEl = pomoPage.querySelector('#pomo-today-focus');
    var todaySessionsEl = pomoPage.querySelector('#pomo-today-sessions');
    var totalSessionsEl = pomoPage.querySelector('#pomo-total-sessions');

    if (!timeValue || !ringProgress || !saveSettingsBtn || !resetSettingsBtn) return;

    var defaults = {
        focusMin: 25,
        shortBreakMin: 5,
        longBreakMin: 15,
        longBreakEvery: 4,
        autoStartBreak: false,
        autoStartFocus: false
    };

    var settingsKey = 'pomoSettingsV1';
    var statsKey = 'pomoStatsV1';
    var runtimeKey = 'pomoRuntimeV1';

    var settings = Object.assign({}, defaults, JSON.parse(localStorage.getItem(settingsKey) || '{}'));
    var stats = JSON.parse(localStorage.getItem(statsKey) || '{}');
    var runtime = JSON.parse(localStorage.getItem(runtimeKey) || 'null');

    var modeLabelMap = {
        focus: 'Focus Session',
        shortBreak: 'Short Break',
        longBreak: 'Long Break'
    };

    var state = {
        mode: 'focus',
        timeLeft: Math.max(1, Number(settings.focusMin) || defaults.focusMin) * 60,
        cycleIndex: 0,
        isRunning: false,
        status: 'Ready to focus.'
    };

    if (runtime && typeof runtime === 'object') {
        if (runtime.mode && modeLabelMap[runtime.mode]) state.mode = runtime.mode;
        if (typeof runtime.cycleIndex === 'number') state.cycleIndex = Math.max(0, runtime.cycleIndex);
        if (typeof runtime.timeLeft === 'number') state.timeLeft = Math.max(0, Math.floor(runtime.timeLeft));
        if (typeof runtime.status === 'string' && runtime.status.trim()) state.status = runtime.status;
    }

    var timerRef = null;
    var audioCtxRef = null;
    var radius = 118;
    var circumference = 2 * Math.PI * radius;
    ringProgress.style.strokeDasharray = String(circumference);

    function clamp(number, min, max, fallback) {
        var n = Number(number);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
    }

    function normalizeSettings() {
        settings.focusMin = clamp(settings.focusMin, 1, 120, defaults.focusMin);
        settings.shortBreakMin = clamp(settings.shortBreakMin, 1, 60, defaults.shortBreakMin);
        settings.longBreakMin = clamp(settings.longBreakMin, 1, 90, defaults.longBreakMin);
        settings.longBreakEvery = clamp(settings.longBreakEvery, 2, 12, defaults.longBreakEvery);
        settings.autoStartBreak = !!settings.autoStartBreak;
        settings.autoStartFocus = !!settings.autoStartFocus;
    }

    function getTodayKey() {
        var now = new Date();
        var year = now.getFullYear();
        var month = String(now.getMonth() + 1).padStart(2, '0');
        var day = String(now.getDate()).padStart(2, '0');
        return year + '-' + month + '-' + day;
    }

    function ensureStatsShape() {
        if (!stats || typeof stats !== 'object') stats = {};
        if (!stats.date) stats.date = getTodayKey();
        if (stats.date !== getTodayKey()) {
            stats.date = getTodayKey();
            stats.todayFocusMin = 0;
            stats.todaySessions = 0;
        }
        if (typeof stats.todayFocusMin !== 'number') stats.todayFocusMin = 0;
        if (typeof stats.todaySessions !== 'number') stats.todaySessions = 0;
        if (typeof stats.totalSessions !== 'number') stats.totalSessions = 0;
    }

    function saveSettings() {
        normalizeSettings();
        localStorage.setItem(settingsKey, JSON.stringify(settings));
    }

    function saveStats() {
        ensureStatsShape();
        localStorage.setItem(statsKey, JSON.stringify(stats));
    }

    function saveRuntime() {
        localStorage.setItem(runtimeKey, JSON.stringify({
            mode: state.mode,
            timeLeft: state.timeLeft,
            cycleIndex: state.cycleIndex,
            status: state.status
        }));
    }

    function getModeSeconds(mode) {
        if (mode === 'shortBreak') return settings.shortBreakMin * 60;
        if (mode === 'longBreak') return settings.longBreakMin * 60;
        return settings.focusMin * 60;
    }

    function formatTime(totalSeconds) {
        var mins = Math.floor(totalSeconds / 60);
        var secs = totalSeconds % 60;
        return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    }

    function setStatus(message) {
        state.status = message;
        statusMsg.textContent = message;
    }

    function updateStatsUI() {
        ensureStatsShape();
        todayFocusEl.textContent = Math.round(stats.todayFocusMin) + ' min';
        todaySessionsEl.textContent = String(stats.todaySessions);
        totalSessionsEl.textContent = String(stats.totalSessions);
    }

    function updateSettingsInputs() {
        focusInput.value = settings.focusMin;
        shortInput.value = settings.shortBreakMin;
        longInput.value = settings.longBreakMin;
        cyclesInput.value = settings.longBreakEvery;
        autoBreakInput.checked = settings.autoStartBreak;
        autoFocusInput.checked = settings.autoStartFocus;
    }

    function updateModeButtons() {
        modeButtons.forEach(function (button) {
            button.classList.toggle('active', button.dataset.mode === state.mode);
        });
    }

    function updateTimerUI() {
        var modeTotal = getModeSeconds(state.mode);
        if (state.timeLeft > modeTotal) state.timeLeft = modeTotal;
        if (state.timeLeft < 0) state.timeLeft = 0;

        var progress = modeTotal ? ((modeTotal - state.timeLeft) / modeTotal) : 1;
        var dashOffset = circumference * (1 - progress);
        ringProgress.style.strokeDashoffset = String(dashOffset);

        currentLabel.textContent = modeLabelMap[state.mode];
        timeValue.textContent = formatTime(state.timeLeft);
        var cyclePosition = (state.cycleIndex % settings.longBreakEvery) + 1;
        cycleMeta.textContent = 'Cycle ' + cyclePosition + ' of ' + settings.longBreakEvery;
        statusMsg.textContent = state.status;
        updateModeButtons();
    }

    function stopTimer() {
        if (timerRef) {
            clearInterval(timerRef);
            timerRef = null;
        }
        state.isRunning = false;
    }

    function getAudioContext() {
        try {
            if (!audioCtxRef) {
                var AudioCtor = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtor) return null;
                audioCtxRef = new AudioCtor();
            }
            return audioCtxRef;
        } catch (error) {
            return null;
        }
    }

    function unlockAudio() {
        var ctx = getAudioContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
            ctx.resume().catch(function () {});
        }
    }

    function playBeep() {
        try {
            var audioCtx = getAudioContext();
            if (!audioCtx) return;
            if (audioCtx.state === 'suspended') {
                audioCtx.resume().catch(function () {});
            }

            // Simple ringtone-like sequence so timer completion is clearly audible.
            var notes = [880, 1046, 1318, 1046, 880, 740, 659, 740];
            var baseStart = audioCtx.currentTime + 0.02;
            var step = 0.17;

            for (var i = 0; i < notes.length; i++) {
                var startAt = baseStart + (i * step);
                var endAt = startAt + 0.14;
                var osc = audioCtx.createOscillator();
                var gain = audioCtx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(notes[i], startAt);
                gain.gain.setValueAtTime(0.0001, startAt);
                gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(startAt);
                osc.stop(endAt + 0.02);
            }

            if (navigator.vibrate) {
                navigator.vibrate([180, 70, 180]);
            }
        } catch (error) {
            // Ignore sound failure on unsupported browsers.
        }
    }

    function maybeNotify(title, body) {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'granted') {
            new Notification(title, { body: body });
        }
    }

    function switchMode(nextMode, autoStart, message) {
        stopTimer();
        state.mode = nextMode;
        state.timeLeft = getModeSeconds(nextMode);
        setStatus(message);
        saveRuntime();
        updateTimerUI();
        if (autoStart) startTimer();
    }

    function handleModeCompletion() {
        playBeep();
        if (state.mode === 'focus') {
            ensureStatsShape();
            stats.todayFocusMin += settings.focusMin;
            stats.todaySessions += 1;
            stats.totalSessions += 1;
            saveStats();
            updateStatsUI();

            state.cycleIndex += 1;
            var longBreakTurn = state.cycleIndex % settings.longBreakEvery === 0;
            var nextBreakMode = longBreakTurn ? 'longBreak' : 'shortBreak';
            maybeNotify('Focus Complete', 'Time for your ' + (longBreakTurn ? 'long' : 'short') + ' break.');
            switchMode(nextBreakMode, settings.autoStartBreak, 'Focus done. ' + (longBreakTurn ? 'Long break started.' : 'Short break started.'));
        } else {
            maybeNotify('Break Complete', 'Back to focus mode.');
            switchMode('focus', settings.autoStartFocus, 'Break complete. Back to focus.');
        }
    }

    function tick() {
        if (!state.isRunning) return;
        if (state.timeLeft <= 0) {
            handleModeCompletion();
            return;
        }
        state.timeLeft -= 1;
        saveRuntime();
        updateTimerUI();
        if (state.timeLeft <= 0) {
            handleModeCompletion();
        }
    }

    function startTimer() {
        if (state.isRunning) return;
        unlockAudio();
        state.isRunning = true;
        setStatus('Timer running...');
        updateTimerUI();
        saveRuntime();
        if ('Notification' in window && Notification.permission === 'default') {
            try {
                var req = Notification.requestPermission();
                if (req && typeof req.catch === 'function') {
                    req.catch(function () {});
                }
            } catch (error) {}
        }
        timerRef = setInterval(tick, 1000);
    }

    function pauseTimer() {
        if (!state.isRunning) return;
        stopTimer();
        setStatus('Paused.');
        saveRuntime();
        updateTimerUI();
    }

    function resetTimer() {
        stopTimer();
        state.timeLeft = getModeSeconds(state.mode);
        setStatus('Timer reset.');
        saveRuntime();
        updateTimerUI();
    }

    function skipCurrentPhase() {
        stopTimer();
        if (state.mode === 'focus') {
            state.cycleIndex += 1;
            var longBreakTurn = state.cycleIndex % settings.longBreakEvery === 0;
            var nextBreakMode = longBreakTurn ? 'longBreak' : 'shortBreak';
            switchMode(nextBreakMode, false, 'Focus skipped. ' + (longBreakTurn ? 'Long break ready.' : 'Short break ready.'));
        } else {
            switchMode('focus', false, 'Break skipped. Focus ready.');
        }
    }

    modeButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            var nextMode = button.dataset.mode;
            if (!nextMode || !modeLabelMap[nextMode]) return;
            switchMode(nextMode, false, 'Switched to ' + modeLabelMap[nextMode] + '.');
        });
    });

    controlButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            var action = button.dataset.action;
            if (action === 'start') startTimer();
            if (action === 'pause') pauseTimer();
            if (action === 'reset') resetTimer();
            if (action === 'skip') skipCurrentPhase();
        });
    });

    saveSettingsBtn.addEventListener('click', function () {
        settings.focusMin = clamp(focusInput.value, 1, 120, defaults.focusMin);
        settings.shortBreakMin = clamp(shortInput.value, 1, 60, defaults.shortBreakMin);
        settings.longBreakMin = clamp(longInput.value, 1, 90, defaults.longBreakMin);
        settings.longBreakEvery = clamp(cyclesInput.value, 2, 12, defaults.longBreakEvery);
        settings.autoStartBreak = !!autoBreakInput.checked;
        settings.autoStartFocus = !!autoFocusInput.checked;
        saveSettings();

        if (!state.isRunning) {
            state.timeLeft = getModeSeconds(state.mode);
        } else {
            state.timeLeft = Math.min(state.timeLeft, getModeSeconds(state.mode));
        }

        setStatus('Settings saved.');
        saveRuntime();
        updateTimerUI();
    });

    resetSettingsBtn.addEventListener('click', function () {
        settings = Object.assign({}, defaults);
        saveSettings();
        updateSettingsInputs();
        if (!state.isRunning) {
            state.timeLeft = getModeSeconds(state.mode);
        } else {
            state.timeLeft = Math.min(state.timeLeft, getModeSeconds(state.mode));
        }
        setStatus('Default settings restored.');
        saveRuntime();
        updateTimerUI();
    });

    normalizeSettings();
    ensureStatsShape();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    updateSettingsInputs();
    updateStatsUI();
    state.timeLeft = Math.min(state.timeLeft, getModeSeconds(state.mode));
    if (state.timeLeft <= 0) state.timeLeft = getModeSeconds(state.mode);
    updateTimerUI();
    saveRuntime();
}
pomodoroTimer()

function motivationalQuotes() {
    var motivationPage = document.querySelector('.motivational.full-page');
    if (!motivationPage) return;

    var motivationWrapper = motivationPage.querySelector('.motivational-wrapper');
    if (!motivationWrapper) return;

    var quotes = [
        { text: "Do the hard work now, your future self will thank you.", author: "Unknown" },
        { text: "Small progress every day creates big results.", author: "Satya Nani" },
        { text: "You do not need more time, you need more focus.", author: "Robin Sharma" },
        { text: "Discipline is choosing what you want most over what you want now.", author: "Abraham Lincoln (attributed)" },
        { text: "Your goals do not care how you feel today.", author: "Unknown" },
        { text: "Consistency beats intensity when intensity cannot be repeated.", author: "James Clear" },
        { text: "A year from now, you will wish you started today.", author: "Karen Lamb" },
        { text: "Win the morning, and the day follows.", author: "Tim Ferriss" }
    ];

    var motivationChange = Number(localStorage.getItem('motivationChange')) || 0;
    if (motivationChange < 0 || motivationChange >= quotes.length) {
        motivationChange = 0;
    }
    var dailyQuoteDateKey = 'dailyMotivationDate';
    var dailyQuoteDataKey = 'dailyMotivationQuote';
    var onlineQuoteCacheKey = 'onlineMotivationQuote';
    var onlineQuoteDateKey = 'onlineMotivationDate';
    var currentQuote = null;
    var dailyQuoteRefreshTimer = null;

    motivationWrapper.innerHTML = `
        <p class="quote-badge">Daily Quote</p>
        <p class="quote-text"></p>
        <p class="quote-author"></p>
        <div class="quote-actions">
            <button class="quote-next-btn" type="button">Next</button>
            <button class="quote-random-btn" type="button">Random Quote</button>
            <button class="quote-daily-btn" type="button">Daily Quote</button>
            <button class="quote-online-btn" type="button">Fetch Online</button>
        </div>
        <p class="quote-status"></p>
    `;

    var quoteBadge = motivationWrapper.querySelector('.quote-badge');
    var quoteText = motivationWrapper.querySelector('.quote-text');
    var quoteAuthor = motivationWrapper.querySelector('.quote-author');
    var quoteStatus = motivationWrapper.querySelector('.quote-status');
    var nextBtn = motivationWrapper.querySelector('.quote-next-btn');
    var randomBtn = motivationWrapper.querySelector('.quote-random-btn');
    var dailyBtn = motivationWrapper.querySelector('.quote-daily-btn');
    var onlineBtn = motivationWrapper.querySelector('.quote-online-btn');

    function getLocalDateKey() {
        var now = new Date();
        var year = now.getFullYear();
        var month = String(now.getMonth() + 1).padStart(2, '0');
        var day = String(now.getDate()).padStart(2, '0');
        return year + '-' + month + '-' + day;
    }

    function hashDateToIndex(dateKey, size) {
        var hash = 0;
        for (var i = 0; i < dateKey.length; i++) {
            hash = ((hash << 5) - hash) + dateKey.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash) % size;
    }

    function paintQuote(sourceLabel, statusText) {
        if (!currentQuote) return;
        quoteBadge.textContent = sourceLabel;
        quoteText.textContent = '"' + currentQuote.text + '"';
        quoteAuthor.textContent = '- ' + (currentQuote.author || 'Unknown');
        quoteStatus.textContent = statusText || '';
    }

    function setDailyQuote() {
        var today = getLocalDateKey();
        var savedDate = localStorage.getItem(dailyQuoteDateKey);
        var savedDailyQuote = JSON.parse(localStorage.getItem(dailyQuoteDataKey) || 'null');

        if (savedDate === today && savedDailyQuote && savedDailyQuote.text) {
            currentQuote = savedDailyQuote;
            paintQuote('Daily Quote', 'Locked for today: ' + today);
            return;
        }

        var dailyIndex = hashDateToIndex(today, quotes.length);
        currentQuote = quotes[dailyIndex];
        localStorage.setItem(dailyQuoteDateKey, today);
        localStorage.setItem(dailyQuoteDataKey, JSON.stringify(currentQuote));
        paintQuote('Daily Quote', 'Auto changed for: ' + today);
    }

    function scheduleDailyQuoteRefresh() {
        if (dailyQuoteRefreshTimer) {
            clearTimeout(dailyQuoteRefreshTimer);
        }

        var now = new Date();
        var nextMidnight = new Date(now);
        nextMidnight.setHours(24, 0, 0, 0);
        var msUntilMidnight = nextMidnight.getTime() - now.getTime() + 50;

        dailyQuoteRefreshTimer = setTimeout(function () {
            setDailyQuote();
            scheduleDailyQuoteRefresh();
        }, msUntilMidnight);
    }

    async function fetchOnlineQuote() {
        onlineBtn.disabled = true;
        quoteStatus.textContent = 'Fetching online quote...';
        try {
            var response = await fetch('https://dummyjson.com/quotes/random', {
                method: 'GET',
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error('API returned status ' + response.status);
            }

            var data = await response.json();
            currentQuote = {
                text: data.quote || 'Keep moving forward.',
                author: data.author || 'Unknown'
            };

            localStorage.setItem(onlineQuoteCacheKey, JSON.stringify(currentQuote));
            localStorage.setItem(onlineQuoteDateKey, getLocalDateKey());
            paintQuote('Online Quote', 'Fetched live from API');
        } catch (error) {
            var cachedOnlineQuote = JSON.parse(localStorage.getItem(onlineQuoteCacheKey) || 'null');
            var cachedDate = localStorage.getItem(onlineQuoteDateKey);
            if (cachedOnlineQuote && cachedOnlineQuote.text) {
                currentQuote = cachedOnlineQuote;
                paintQuote('Online Quote (Cached)', 'API unavailable. Showing cached quote (' + (cachedDate || 'unknown date') + ')');
            } else {
                quoteStatus.textContent = 'Online fetch failed. Try again later.';
            }
        } finally {
            onlineBtn.disabled = false;
        }
    }

    nextBtn.addEventListener('click', function () {
        motivationChange = (motivationChange + 1) % quotes.length;
        localStorage.setItem('motivationChange', String(motivationChange));
        currentQuote = quotes[motivationChange];
        paintQuote('Sequential Quote', 'Switched to next quote');
    });

    randomBtn.addEventListener('click', function () {
        motivationChange = Math.floor(Math.random() * quotes.length);
        localStorage.setItem('motivationChange', String(motivationChange));
        currentQuote = quotes[motivationChange];
        paintQuote('Random Quote', 'Random quote generated');
    });

    dailyBtn.addEventListener('click', function () {
        setDailyQuote();
    });

    onlineBtn.addEventListener('click', function () {
        fetchOnlineQuote();
    });

    setDailyQuote();
    scheduleDailyQuoteRefresh();
}
motivationalQuotes()
