// =============================================
//  NutriFlow — Calorie Tracker (Vanilla JS)
//  Persistence: localStorage
// =============================================

(() => {
    'use strict';

    // ---------- Constants ----------
    const STORAGE_KEYS = {
        entries: 'nutriflow_entries',
        goals: 'nutriflow_goals',
    };

    const DEFAULT_GOALS = {
        calories: 2000,
        protein: 150,
        carbs: 250,
        fat: 65,
    };

    const MEAL_ORDER = ['breakfast', 'lunch', 'dinner', 'snacks'];

    const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTH_NAMES = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
    ];

    // ---------- State ----------
    let currentDate = new Date();
    let goals = loadGoals();

    // ---------- DOM Refs ----------
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    // -- Header --
    const btnSettings = $('#btn-settings');

    // -- Date Nav --
    const btnPrevDay = $('#btn-prev-day');
    const btnNextDay = $('#btn-next-day');
    const dateLabel = $('#date-label');
    const dateFull = $('#date-full');

    // -- Summary --
    const ringProgress = $('#ring-progress');
    const caloriesConsumed = $('#calories-consumed');
    const caloriesGoalDisplay = $('#calories-goal-display');
    const caloriesRemaining = $('#calories-remaining');
    const proteinConsumed = $('#protein-consumed');
    const proteinGoalDisplay = $('#protein-goal-display');
    const barProtein = $('#bar-protein');
    const carbsConsumed = $('#carbs-consumed');
    const carbsGoalDisplay = $('#carbs-goal-display');
    const barCarbs = $('#bar-carbs');
    const fatConsumed = $('#fat-consumed');
    const fatGoalDisplay = $('#fat-goal-display');
    const barFat = $('#bar-fat');

    // -- Add Food --
    const btnAddFood = $('#btn-add-food');
    const modalAddFood = $('#modal-add-food');
    const btnCloseFood = $('#btn-close-food');
    const formAddFood = $('#form-add-food');
    const inputFoodName = $('#food-name');
    const inputFoodCalories = $('#food-calories');
    const inputFoodMeal = $('#food-meal');
    const inputFoodProtein = $('#food-protein');
    const inputFoodCarbs = $('#food-carbs');
    const inputFoodFat = $('#food-fat');
    const quickChips = $('#quick-chips');

    // -- Settings --
    const modalSettings = $('#modal-settings');
    const btnCloseSettings = $('#btn-close-settings');
    const formSettings = $('#form-settings');
    const inputGoalCalories = $('#goal-calories');
    const inputGoalProtein = $('#goal-protein');
    const inputGoalCarbs = $('#goal-carbs');
    const inputGoalFat = $('#goal-fat');
    const btnClearToday = $('#btn-clear-today');
    const btnClearAll = $('#btn-clear-all');

    // -- Weekly --
    const weeklyChart = $('#weekly-chart');

    // -- Toast --
    const toastContainer = $('#toast-container');

    // ---------- SVG Gradient for ring ----------
    function injectRingGradient() {
        const svg = $('.progress-ring');
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.setAttribute('id', 'ring-gradient');
        gradient.setAttribute('x1', '0%');
        gradient.setAttribute('y1', '0%');
        gradient.setAttribute('x2', '100%');
        gradient.setAttribute('y2', '100%');

        const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', '#f97316');

        const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', '#ef4444');

        gradient.appendChild(stop1);
        gradient.appendChild(stop2);
        defs.appendChild(gradient);
        svg.insertBefore(defs, svg.firstChild);
    }

    // ---------- localStorage Helpers ----------
    function loadEntries() {
        try {
            const data = localStorage.getItem(STORAGE_KEYS.entries);
            return data ? JSON.parse(data) : {};
        } catch {
            return {};
        }
    }

    function saveEntries(entries) {
        localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
    }

    function loadGoals() {
        try {
            const data = localStorage.getItem(STORAGE_KEYS.goals);
            return data ? JSON.parse(data) : { ...DEFAULT_GOALS };
        } catch {
            return { ...DEFAULT_GOALS };
        }
    }

    function saveGoals(g) {
        localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(g));
    }

    // ---------- Date Helpers ----------
    function dateKey(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function isToday(date) {
        const now = new Date();
        return dateKey(date) === dateKey(now);
    }

    function isYesterday(date) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        return dateKey(date) === dateKey(yesterday);
    }

    function isTomorrow(date) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return dateKey(date) === dateKey(tomorrow);
    }

    function formatDateLabel(date) {
        if (isToday(date)) return 'Today';
        if (isYesterday(date)) return 'Yesterday';
        if (isTomorrow(date)) return 'Tomorrow';
        return DAY_LABELS[date.getDay()];
    }

    function formatDateFull(date) {
        return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
    }

    // ---------- Entry Helpers ----------
    function getEntriesForDate(date) {
        const entries = loadEntries();
        const key = dateKey(date);
        return entries[key] || [];
    }

    function addEntry(date, entry) {
        const entries = loadEntries();
        const key = dateKey(date);
        if (!entries[key]) entries[key] = [];
        entry.id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
        entry.timestamp = Date.now();
        entries[key].push(entry);
        saveEntries(entries);
    }

    function deleteEntry(date, entryId) {
        const entries = loadEntries();
        const key = dateKey(date);
        if (entries[key]) {
            entries[key] = entries[key].filter((e) => e.id !== entryId);
            if (entries[key].length === 0) delete entries[key];
            saveEntries(entries);
        }
    }

    function clearDateEntries(date) {
        const entries = loadEntries();
        const key = dateKey(date);
        delete entries[key];
        saveEntries(entries);
    }

    function clearAllEntries() {
        localStorage.removeItem(STORAGE_KEYS.entries);
    }

    // ---------- Totals ----------
    function calculateTotals(dateEntries) {
        return dateEntries.reduce(
            (acc, e) => {
                acc.calories += Number(e.calories) || 0;
                acc.protein += Number(e.protein) || 0;
                acc.carbs += Number(e.carbs) || 0;
                acc.fat += Number(e.fat) || 0;
                return acc;
            },
            { calories: 0, protein: 0, carbs: 0, fat: 0 }
        );
    }

    function mealTotals(dateEntries, meal) {
        return dateEntries
            .filter((e) => e.meal === meal)
            .reduce((acc, e) => acc + (Number(e.calories) || 0), 0);
    }

    // ---------- Animated Number ----------
    function animateNumber(el, target) {
        const start = parseInt(el.textContent) || 0;
        if (start === target) return;
        const duration = 500;
        const startTime = performance.now();

        function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            const current = Math.round(start + (target - start) * eased);
            el.textContent = current;
            if (progress < 1) requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
    }

    // ---------- Render: Summary ----------
    function renderSummary() {
        const entries = getEntriesForDate(currentDate);
        const totals = calculateTotals(entries);

        // Calorie ring
        const calPercent = Math.min(totals.calories / goals.calories, 1);
        const circumference = 2 * Math.PI * 58;
        const offset = circumference * (1 - calPercent);
        ringProgress.style.strokeDashoffset = offset;

        animateNumber(caloriesConsumed, totals.calories);
        caloriesGoalDisplay.textContent = goals.calories;
        const remaining = Math.max(goals.calories - totals.calories, 0);
        caloriesRemaining.textContent = totals.calories > goals.calories
            ? `${totals.calories - goals.calories} over goal`
            : `${remaining} remaining`;

        // Change ring color if over
        if (totals.calories > goals.calories) {
            ringProgress.style.stroke = '#ef4444';
            ringProgress.style.filter = 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.3))';
        } else {
            ringProgress.style.stroke = 'url(#ring-gradient)';
            ringProgress.style.filter = 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.25))';
        }

        // Macros
        animateNumber(proteinConsumed, Math.round(totals.protein));
        proteinGoalDisplay.textContent = goals.protein;
        barProtein.style.width = `${Math.min((totals.protein / goals.protein) * 100, 100)}%`;

        animateNumber(carbsConsumed, Math.round(totals.carbs));
        carbsGoalDisplay.textContent = goals.carbs;
        barCarbs.style.width = `${Math.min((totals.carbs / goals.carbs) * 100, 100)}%`;

        animateNumber(fatConsumed, Math.round(totals.fat));
        fatGoalDisplay.textContent = goals.fat;
        barFat.style.width = `${Math.min((totals.fat / goals.fat) * 100, 100)}%`;
    }

    // ---------- Render: Meals ----------
    function renderMeals() {
        const entries = getEntriesForDate(currentDate);

        MEAL_ORDER.forEach((meal) => {
            const container = $(`#${meal}-entries`);
            const totalEl = $(`#${meal}-total`);
            const mealEntries = entries.filter((e) => e.meal === meal);
            const total = mealTotals(entries, meal);

            totalEl.textContent = `${total} kcal`;
            container.innerHTML = '';

            if (mealEntries.length === 0) {
                container.innerHTML = `<div class="empty-meal"><p>No entries yet</p></div>`;
                return;
            }

            mealEntries.forEach((entry, idx) => {
                const div = document.createElement('div');
                div.className = 'meal-entry';
                div.style.animationDelay = `${idx * 0.05}s`;

                const proteinVal = Number(entry.protein) || 0;
                const carbsVal = Number(entry.carbs) || 0;
                const fatVal = Number(entry.fat) || 0;

                div.innerHTML = `
                    <div class="entry-info">
                        <span class="entry-name">${escapeHtml(entry.name)}</span>
                        <div class="entry-macros">
                            <span class="entry-macro">
                                <span class="entry-macro-dot" style="background: var(--protein)"></span>
                                ${proteinVal}g
                            </span>
                            <span class="entry-macro">
                                <span class="entry-macro-dot" style="background: var(--carbs)"></span>
                                ${carbsVal}g
                            </span>
                            <span class="entry-macro">
                                <span class="entry-macro-dot" style="background: var(--fat)"></span>
                                ${fatVal}g
                            </span>
                        </div>
                    </div>
                    <div class="entry-right">
                        <span class="entry-calories">${entry.calories} <small>kcal</small></span>
                        <button class="btn-delete-entry" data-id="${entry.id}" aria-label="Delete ${escapeHtml(entry.name)}">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                                <path d="M10 11v6"/>
                                <path d="M14 11v6"/>
                                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                            </svg>
                        </button>
                    </div>
                `;

                container.appendChild(div);
            });
        });

        // Attach delete handlers
        $$('.btn-delete-entry').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                const entryDiv = btn.closest('.meal-entry');
                entryDiv.style.transition = 'all 0.3s ease';
                entryDiv.style.opacity = '0';
                entryDiv.style.transform = 'translateX(40px)';
                setTimeout(() => {
                    deleteEntry(currentDate, id);
                    renderAll();
                    showToast('Entry deleted', 'success');
                }, 250);
            });
        });
    }

    // ---------- Render: Date Nav ----------
    function renderDateNav() {
        dateLabel.textContent = formatDateLabel(currentDate);
        dateFull.textContent = formatDateFull(currentDate);

        // Disable next day button if it's tomorrow or later than today
        // Actually, let users navigate freely
    }

    // ---------- Render: Weekly ----------
    function renderWeekly() {
        weeklyChart.innerHTML = '';
        const today = new Date();
        const entries = loadEntries();

        // Get last 7 days
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            days.push(d);
        }

        // Find max for scaling
        let maxCal = goals.calories;
        days.forEach((d) => {
            const key = dateKey(d);
            const dayEntries = entries[key] || [];
            const total = calculateTotals(dayEntries).calories;
            if (total > maxCal) maxCal = total;
        });

        days.forEach((d) => {
            const key = dateKey(d);
            const dayEntries = entries[key] || [];
            const total = calculateTotals(dayEntries).calories;
            const heightPercent = maxCal > 0 ? (total / maxCal) * 100 : 0;
            const isActiveDay = dateKey(d) === dateKey(today);
            const isOverGoal = total > goals.calories;

            const dayDiv = document.createElement('div');
            dayDiv.className = `week-day${isActiveDay ? ' today' : ''}`;

            dayDiv.innerHTML = `
                <span class="week-cal">${total > 0 ? total : ''}</span>
                <div class="week-bar-container">
                    <div class="week-bar${isActiveDay ? ' active' : ''}${isOverGoal ? ' over-goal' : ''}" 
                         style="height: ${Math.max(heightPercent, 3)}%">
                    </div>
                </div>
                <span class="week-label">${DAY_LABELS[d.getDay()]}</span>
            `;

            weeklyChart.appendChild(dayDiv);
        });
    }

    // ---------- Render All ----------
    function renderAll() {
        renderDateNav();
        renderSummary();
        renderMeals();
        renderWeekly();
    }

    // ---------- Modal Helpers ----------
    function openModal(modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        // Focus first input
        setTimeout(() => {
            const firstInput = modal.querySelector('input, select');
            if (firstInput) firstInput.focus();
        }, 350);
    }

    function closeModal(modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    // ---------- Toast ----------
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icon = type === 'success'
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
        toast.innerHTML = `${icon} ${escapeHtml(message)}`;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }

    // ---------- Utility ----------
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ---------- Auto-select meal based on time ----------
    function getDefaultMeal() {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 11) return 'breakfast';
        if (hour >= 11 && hour < 15) return 'lunch';
        if (hour >= 15 && hour < 20) return 'dinner';
        return 'snacks';
    }

    // ---------- Event Listeners ----------

    // Date navigation
    btnPrevDay.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() - 1);
        renderAll();
    });

    btnNextDay.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() + 1);
        renderAll();
    });

    // Add food modal
    btnAddFood.addEventListener('click', () => {
        formAddFood.reset();
        inputFoodMeal.value = getDefaultMeal();
        openModal(modalAddFood);
    });

    btnCloseFood.addEventListener('click', () => closeModal(modalAddFood));
    modalAddFood.addEventListener('click', (e) => {
        if (e.target === modalAddFood) closeModal(modalAddFood);
    });

    // Quick chips
    quickChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;

        inputFoodName.value = chip.dataset.name;
        inputFoodCalories.value = chip.dataset.cal;
        inputFoodProtein.value = chip.dataset.p;
        inputFoodCarbs.value = chip.dataset.c;
        inputFoodFat.value = chip.dataset.f;

        // Visual feedback
        chip.style.background = 'rgba(249, 115, 22, 0.15)';
        chip.style.borderColor = 'rgba(249, 115, 22, 0.4)';
        setTimeout(() => {
            chip.style.background = '';
            chip.style.borderColor = '';
        }, 400);
    });

    // Submit food
    formAddFood.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = inputFoodName.value.trim();
        const calories = parseInt(inputFoodCalories.value) || 0;
        const meal = inputFoodMeal.value;
        const protein = parseFloat(inputFoodProtein.value) || 0;
        const carbs = parseFloat(inputFoodCarbs.value) || 0;
        const fat = parseFloat(inputFoodFat.value) || 0;

        if (!name || calories <= 0) {
            showToast('Please enter a food name and calories', 'error');
            return;
        }

        addEntry(currentDate, { name, calories, meal, protein, carbs, fat });
        closeModal(modalAddFood);
        renderAll();
        showToast(`${name} added to ${meal}`);
    });

    // Settings modal
    btnSettings.addEventListener('click', () => {
        inputGoalCalories.value = goals.calories;
        inputGoalProtein.value = goals.protein;
        inputGoalCarbs.value = goals.carbs;
        inputGoalFat.value = goals.fat;
        openModal(modalSettings);
    });

    btnCloseSettings.addEventListener('click', () => closeModal(modalSettings));
    modalSettings.addEventListener('click', (e) => {
        if (e.target === modalSettings) closeModal(modalSettings);
    });

    // Save settings
    formSettings.addEventListener('submit', (e) => {
        e.preventDefault();

        goals.calories = parseInt(inputGoalCalories.value) || DEFAULT_GOALS.calories;
        goals.protein = parseInt(inputGoalProtein.value) || DEFAULT_GOALS.protein;
        goals.carbs = parseInt(inputGoalCarbs.value) || DEFAULT_GOALS.carbs;
        goals.fat = parseInt(inputGoalFat.value) || DEFAULT_GOALS.fat;

        saveGoals(goals);
        closeModal(modalSettings);
        renderAll();
        showToast('Goals updated');
    });

    // Clear data
    btnClearToday.addEventListener('click', () => {
        if (confirm('Clear all entries for the current day?')) {
            clearDateEntries(currentDate);
            closeModal(modalSettings);
            renderAll();
            showToast('Today\'s data cleared');
        }
    });

    btnClearAll.addEventListener('click', () => {
        if (confirm('This will permanently delete ALL tracked data. Are you sure?')) {
            clearAllEntries();
            closeModal(modalSettings);
            renderAll();
            showToast('All data cleared');
        }
    });

    // Keyboard: Escape to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (modalAddFood.classList.contains('active')) closeModal(modalAddFood);
            if (modalSettings.classList.contains('active')) closeModal(modalSettings);
        }
    });

    // ---------- Init ----------
    function init() {
        injectRingGradient();
        renderAll();
    }

    // Run when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
