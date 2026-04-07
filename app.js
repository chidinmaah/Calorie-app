(function() {
    'use strict';

    const STORAGE_KEY = 'nutriTrack';
    const today = new Date().toISOString().split('T')[0];

    const defaultGoals = {
        calories: 2000,
        protein: 150,
        carbs: 250,
        fat: 65,
        sugar: 50,
        fiber: 30,
        sodium: 2300
    };

    let state = {
        goals: { ...defaultGoals },
        entries: {},
        settings: {
            unit: 'metric',
            fastingGoal: 16
        },
        snackPresets: []
    };

    let currentTab = 'dashboard';
    let selectedMood = null;
    let selectedIntensity = 'medium';
    let selectedActivity = 'cardio';
    let fastingInterval = null;

    function init() {
        loadData();
        setupDate();
        setupTabs();
        setupForms();
        setupModals();
        setupQuickActions();
        setupActivityButtons();
        setupIntensityButtons();
        setupFastingPresets();
        setupMoodSelector();
        setupSnackPresets();
        setupSectionToggles();
        updateAllDisplays();
        startFastingTimer();
    }

    function getTodayKey() {
        return `nutriTrack_${today}`;
    }

    function loadData() {
        const savedData = localStorage.getItem(getTodayKey());
        if (savedData) {
            const data = JSON.parse(savedData);
            state.entries = data.entries || {};
            state.goals = { ...defaultGoals, ...data.goals };
            state.settings = { ...state.settings, ...data.settings };
        }
        
        const globalSettings = localStorage.getItem(STORAGE_KEY + '_settings');
        if (globalSettings) {
            state.settings = { ...state.settings, ...JSON.parse(globalSettings) };
        }
        
        const presets = localStorage.getItem(STORAGE_KEY + '_presets');
        if (presets) {
            state.snackPresets = JSON.parse(presets);
        }
    }

    function saveData() {
        const data = {
            entries: state.entries,
            goals: state.goals,
            settings: state.settings
        };
        localStorage.setItem(getTodayKey(), JSON.stringify(data));
    }

    function saveSettings() {
        localStorage.setItem(STORAGE_KEY + '_settings', JSON.stringify(state.settings));
    }

    function savePresets() {
        localStorage.setItem(STORAGE_KEY + '_presets', JSON.stringify(state.snackPresets));
    }

    function setupDate() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('dateDisplay').textContent = new Date().toLocaleDateString('en-US', options);
    }

    function setupTabs() {
        const tabs = document.querySelectorAll('.tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const tabId = tab.dataset.tab;
                switchTab(tabId);
            });
        });
    }

    function switchTab(tabId) {
        currentTab = tabId;
        
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');
        
        updateAllDisplays();
    }

    function setupForms() {
        document.getElementById('foodForm').addEventListener('submit', handleFoodSubmit);
        document.getElementById('exerciseForm').addEventListener('submit', handleExerciseSubmit);
        document.getElementById('weightForm').addEventListener('submit', handleWeightSubmit);
        document.getElementById('measurementsForm').addEventListener('submit', handleMeasurementsSubmit);
        document.getElementById('vitalsForm').addEventListener('submit', handleVitalsSubmit);
        document.getElementById('modalWeightForm').addEventListener('submit', handleModalWeightSubmit);
        document.getElementById('modalMoodForm').addEventListener('submit', handleModalMoodSubmit);
        document.getElementById('modalExerciseForm').addEventListener('submit', handleModalExerciseSubmit);
        document.getElementById('customSnackForm').addEventListener('submit', handleCustomSnackSubmit);
        
        document.getElementById('saveMood').addEventListener('click', handleSaveMood);
        document.getElementById('startFast').addEventListener('click', startFasting);
        document.getElementById('stopFast').addEventListener('click', stopFasting);
        document.getElementById('addSnackBtn').addEventListener('click', () => openModal('customSnackModal'));
    }

    function setupModals() {
        document.querySelectorAll('[data-close]').forEach(btn => {
            btn.addEventListener('click', () => {
                const modalId = btn.dataset.close;
                closeModal(modalId);
            });
        });
        
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });
        
        document.querySelectorAll('.add-meal-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const meal = btn.dataset.meal;
                document.getElementById('modalMealType').value = meal;
                openModal('foodModal');
            });
        });
    }

    function setupQuickActions() {
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                switch(action) {
                    case 'add-food':
                        openModal('foodModal');
                        break;
                    case 'add-exercise':
                        openModal('exerciseModal');
                        break;
                    case 'log-weight':
                        openModal('weightModal');
                        break;
                    case 'log-mood':
                        openModal('moodModal');
                        break;
                }
            });
        });
        
        document.getElementById('fabMain').addEventListener('click', () => {
            openModal('foodModal');
        });
    }

    function setupActivityButtons() {
        document.querySelectorAll('.activity-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.activity-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedActivity = btn.dataset.type;
            });
        });
    }

    function setupIntensityButtons() {
        document.querySelectorAll('.intensity-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.intensity-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedIntensity = btn.dataset.intensity;
            });
        });
    }

    function setupFastingPresets() {
        document.querySelectorAll('.fasting-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.fasting-preset').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.settings.fastingGoal = parseInt(btn.dataset.hours);
                saveSettings();
            });
        });
    }

    function setupMoodSelector() {
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedMood = parseInt(btn.dataset.mood);
            });
        });
    }

    function setupSnackPresets() {
        document.querySelectorAll('.snack-item').forEach(item => {
            item.addEventListener('click', () => {
                const snack = {
                    name: item.dataset.name,
                    calories: parseInt(item.dataset.calories),
                    protein: parseFloat(item.dataset.protein),
                    carbs: parseFloat(item.dataset.carbs),
                    fat: parseFloat(item.dataset.fat)
                };
                addFoodEntry(snack, 'snacks');
            });
        });
        
        renderCustomSnacks();
    }

    function setupSectionToggles() {
        document.querySelectorAll('.section-toggle').forEach(toggle => {
            toggle.addEventListener('click', () => {
                const section = toggle.dataset.section;
                const content = document.getElementById(section + 'Section');
                toggle.classList.toggle('active');
                if (content.style.display === 'none') {
                    content.style.display = 'block';
                } else {
                    content.style.display = 'none';
                }
            });
        });
    }

    function openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }

    function closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function getTodayData() {
        if (!state.entries[today]) {
            state.entries[today] = {
                foods: [],
                exercises: [],
                biometrics: {
                    weight: null,
                    bodyFat: null,
                    measurements: {},
                    bloodPressure: null,
                    heartRate: null,
                    sleep: null
                },
                mood: null,
                fasting: {
                    active: false,
                    startTime: null
                }
            };
        }
        return state.entries[today];
    }

    function addFoodEntry(food, mealType = null) {
        const todayData = getTodayData();
        const entry = {
            id: generateId(),
            name: food.name,
            calories: food.calories || 0,
            protein: food.protein || 0,
            carbs: food.carbs || 0,
            fat: food.fat || 0,
            sugar: food.sugar || 0,
            fiber: food.fiber || 0,
            sodium: food.sodium || 0,
            mealType: mealType || document.getElementById('modalMealType')?.value || 'snacks',
            timestamp: Date.now()
        };
        
        todayData.foods.push(entry);
        saveData();
        updateAllDisplays();
        return entry;
    }

    function handleFoodSubmit(e) {
        e.preventDefault();
        
        const name = document.getElementById('modalFoodName').value.trim();
        const calories = parseInt(document.getElementById('modalFoodCalories').value) || 0;
        const protein = parseFloat(document.getElementById('modalFoodProtein').value) || 0;
        const carbs = parseFloat(document.getElementById('modalFoodCarbs').value) || 0;
        const fat = parseFloat(document.getElementById('modalFoodFat').value) || 0;
        const sugar = parseFloat(document.getElementById('modalFoodSugar').value) || 0;
        const fiber = parseFloat(document.getElementById('modalFoodFiber').value) || 0;
        const sodium = parseFloat(document.getElementById('modalFoodSodium').value) || 0;
        const mealType = document.getElementById('modalMealType').value;
        
        if (name && calories > 0) {
            addFoodEntry({ name, calories, protein, carbs, fat, sugar, fiber, sodium }, mealType);
            e.target.reset();
            closeModal('foodModal');
        }
    }

    function handleExerciseSubmit(e) {
        e.preventDefault();
        
        const todayData = getTodayData();
        const entry = {
            id: generateId(),
            name: document.getElementById('exerciseName').value.trim(),
            type: selectedActivity,
            duration: parseInt(document.getElementById('exerciseDuration').value) || 0,
            calories: parseInt(document.getElementById('exerciseCalories').value) || 0,
            intensity: selectedIntensity,
            timestamp: Date.now()
        };
        
        if (entry.name && entry.duration > 0) {
            todayData.exercises.push(entry);
            saveData();
            e.target.reset();
            updateAllDisplays();
        }
    }

    function handleWeightSubmit(e) {
        e.preventDefault();
        const weight = parseFloat(document.getElementById('weightInput').value);
        if (weight > 0) {
            logWeight(weight);
            e.target.reset();
        }
    }

    function handleModalWeightSubmit(e) {
        e.preventDefault();
        const weight = parseFloat(document.getElementById('modalWeight').value);
        if (weight > 0) {
            logWeight(weight);
            closeModal('weightModal');
        }
    }

    function logWeight(weight) {
        const todayData = getTodayData();
        todayData.biometrics.weight = weight;
        todayData.biometrics.weightTimestamp = Date.now();
        saveData();
        updateAllDisplays();
    }

    function handleMeasurementsSubmit(e) {
        e.preventDefault();
        const todayData = getTodayData();
        
        todayData.biometrics.bodyFat = parseFloat(document.getElementById('bodyFat').value) || null;
        todayData.biometrics.measurements = {
            waist: parseFloat(document.getElementById('waist').value) || null,
            chest: parseFloat(document.getElementById('chest').value) || null,
            arms: parseFloat(document.getElementById('arms').value) || null,
            thighs: parseFloat(document.getElementById('thighs').value) || null
        };
        
        saveData();
        updateAllDisplays();
    }

    function handleVitalsSubmit(e) {
        e.preventDefault();
        const todayData = getTodayData();
        
        const systolic = parseInt(document.getElementById('bpSystolic').value);
        const diastolic = parseInt(document.getElementById('bpDiastolic').value);
        if (systolic && diastolic) {
            todayData.biometrics.bloodPressure = { systolic, diastolic };
        }
        
        todayData.biometrics.heartRate = parseInt(document.getElementById('heartRate').value) || null;
        todayData.biometrics.sleep = parseFloat(document.getElementById('sleepHours').value) || null;
        
        saveData();
        updateAllDisplays();
    }

    function handleModalMoodSubmit(e) {
        e.preventDefault();
        if (selectedMood) {
            const notes = document.getElementById('modalMoodNotes').value.trim();
            logMood(selectedMood, notes);
            closeModal('moodModal');
        }
    }

    function handleSaveMood() {
        if (selectedMood) {
            const notes = document.getElementById('moodNotes').value.trim();
            logMood(selectedMood, notes);
        }
    }

    function logMood(level, notes = '') {
        const todayData = getTodayData();
        todayData.mood = {
            level,
            notes,
            timestamp: Date.now()
        };
        saveData();
        updateAllDisplays();
    }

    function handleModalExerciseSubmit(e) {
        e.preventDefault();
        
        const todayData = getTodayData();
        const entry = {
            id: generateId(),
            name: document.getElementById('modalExerciseName').value.trim(),
            type: 'cardio',
            duration: parseInt(document.getElementById('modalExerciseDuration').value) || 0,
            calories: parseInt(document.getElementById('modalExerciseCalories').value) || 0,
            intensity: 'medium',
            timestamp: Date.now()
        };
        
        if (entry.name && entry.duration > 0) {
            todayData.exercises.push(entry);
            saveData();
            e.target.reset();
            closeModal('exerciseModal');
            updateAllDisplays();
        }
    }

    function handleCustomSnackSubmit(e) {
        e.preventDefault();
        
        const name = document.getElementById('customSnackName').value.trim();
        const calories = parseInt(document.getElementById('customSnackCalories').value) || 0;
        const protein = parseFloat(document.getElementById('customSnackProtein').value) || 0;
        
        if (name && calories > 0) {
            const snack = {
                id: generateId(),
                name,
                calories,
                protein,
                carbs: 0,
                fat: 0
            };
            
            state.snackPresets.push(snack);
            savePresets();
            renderCustomSnacks();
            
            addFoodEntry(snack, 'snacks');
            e.target.reset();
            closeModal('customSnackModal');
        }
    }

    function renderCustomSnacks() {
        const container = document.getElementById('snackPresets');
        const defaultSnacks = 4;
        
        document.querySelectorAll('.snack-item').forEach((item, index) => {
            if (index >= defaultSnacks) {
                item.remove();
            }
        });
        
        state.snackPresets.forEach(snack => {
            const item = document.createElement('div');
            item.className = 'snack-item';
            item.dataset.name = snack.name;
            item.dataset.calories = snack.calories;
            item.dataset.protein = snack.protein;
            item.dataset.carbs = snack.carbs;
            item.dataset.fat = snack.fat;
            item.innerHTML = `
                <span class="snack-emoji">🍪</span>
                <span class="snack-name">${escapeHtml(snack.name)}</span>
                <span class="snack-cal">${snack.calories} kcal</span>
            `;
            item.addEventListener('click', () => {
                addFoodEntry(snack, 'snacks');
            });
            container.appendChild(item);
        });
    }

    function deleteFoodEntry(id) {
        const todayData = getTodayData();
        todayData.foods = todayData.foods.filter(f => f.id !== id);
        saveData();
        updateAllDisplays();
    }

    function deleteExerciseEntry(id) {
        const todayData = getTodayData();
        todayData.exercises = todayData.exercises.filter(e => e.id !== id);
        saveData();
        updateAllDisplays();
    }

    function startFasting() {
        const todayData = getTodayData();
        todayData.fasting = {
            active: true,
            startTime: Date.now()
        };
        saveData();
        updateFastingDisplay();
        startFastingTimer();
    }

    function stopFasting() {
        const todayData = getTodayData();
        todayData.fasting = {
            active: false,
            startTime: null,
            completed: todayData.fasting.startTime ? Date.now() - todayData.fasting.startTime : 0
        };
        saveData();
        updateFastingDisplay();
        if (fastingInterval) {
            clearInterval(fastingInterval);
            fastingInterval = null;
        }
    }

    function startFastingTimer() {
        if (fastingInterval) {
            clearInterval(fastingInterval);
        }
        
        updateFastingDisplay();
        
        const todayData = getTodayData();
        if (todayData.fasting && todayData.fasting.active) {
            fastingInterval = setInterval(updateFastingDisplay, 1000);
        }
    }

    function updateFastingDisplay() {
        const todayData = getTodayData();
        const fasting = todayData.fasting || { active: false, startTime: null };
        
        const stateIndicator = document.querySelector('.state-indicator');
        const stateText = document.querySelector('.state-text');
        const timerValue = document.querySelector('.timer-value');
        const startBtn = document.getElementById('startFast');
        const stopBtn = document.getElementById('stopFast');
        
        if (fasting.active && fasting.startTime) {
            stateIndicator.classList.add('fasting');
            stateText.textContent = 'Fasting';
            startBtn.style.display = 'none';
            stopBtn.style.display = 'block';
            
            const elapsed = Date.now() - fasting.startTime;
            const hours = Math.floor(elapsed / 3600000);
            const minutes = Math.floor((elapsed % 3600000) / 60000);
            const seconds = Math.floor((elapsed % 60000) / 1000);
            
            timerValue.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        } else {
            stateIndicator.classList.remove('fasting');
            stateText.textContent = 'Not Fasting';
            timerValue.textContent = '00:00:00';
            startBtn.style.display = 'block';
            startBtn.style.flex = '1';
            stopBtn.style.display = 'none';
        }
    }

    function updateAllDisplays() {
        updateCalorieDisplay();
        updateMacroDisplay();
        updateNutrientsDisplay();
        updateMealDisplay();
        updateExerciseDisplay();
        updateBiometricsDisplay();
        updateMoodDisplay();
        updateFastingDisplay();
        updateWeeklySummary();
    }

    function updateCalorieDisplay() {
        const todayData = getTodayData();
        const totals = calculateTotals(todayData);
        
        const consumed = totals.calories;
        const goal = state.goals.calories;
        const remaining = goal - consumed;
        
        document.getElementById('currentCal').textContent = consumed;
        document.getElementById('goalCal').textContent = goal;
        
        const remainingEl = document.getElementById('remainingCal');
        if (remaining >= 0) {
            remainingEl.textContent = `${remaining} kcal remaining`;
            remainingEl.classList.remove('over');
        } else {
            remainingEl.textContent = `${Math.abs(remaining)} kcal over`;
            remainingEl.classList.add('over');
        }
        
        const progressRing = document.getElementById('mainProgress');
        const circumference = 2 * Math.PI * 90;
        const percentage = Math.min((consumed / goal) * 100, 100);
        const offset = circumference - (percentage / 100) * circumference;
        
        progressRing.style.strokeDashoffset = offset;
        
        progressRing.classList.remove('over', 'complete');
        if (consumed > goal) {
            progressRing.classList.add('over');
        } else if (percentage >= 100) {
            progressRing.classList.add('complete');
        }
    }

    function calculateTotals(todayData) {
        const foods = todayData.foods || [];
        return foods.reduce((acc, food) => ({
            calories: acc.calories + (food.calories || 0),
            protein: acc.protein + (food.protein || 0),
            carbs: acc.carbs + (food.carbs || 0),
            fat: acc.fat + (food.fat || 0),
            sugar: acc.sugar + (food.sugar || 0),
            fiber: acc.fiber + (food.fiber || 0),
            sodium: acc.sodium + (food.sodium || 0)
        }), { calories: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, fiber: 0, sodium: 0 });
    }

    function updateMacroDisplay() {
        const todayData = getTodayData();
        const totals = calculateTotals(todayData);
        
        document.getElementById('currentProtein').textContent = Math.round(totals.protein);
        document.getElementById('currentCarbs').textContent = Math.round(totals.carbs);
        document.getElementById('currentFat').textContent = Math.round(totals.fat);
        
        document.getElementById('goalProtein').textContent = state.goals.protein;
        document.getElementById('goalCarbs').textContent = state.goals.carbs;
        document.getElementById('goalFat').textContent = state.goals.fat;
        
        const proteinPercent = Math.min((totals.protein / state.goals.protein) * 100, 100);
        const carbsPercent = Math.min((totals.carbs / state.goals.carbs) * 100, 100);
        const fatPercent = Math.min((totals.fat / state.goals.fat) * 100, 100);
        
        document.getElementById('proteinBar').style.width = proteinPercent + '%';
        document.getElementById('carbsBar').style.width = carbsPercent + '%';
        document.getElementById('fatBar').style.width = fatPercent + '%';
    }

    function updateNutrientsDisplay() {
        const todayData = getTodayData();
        const totals = calculateTotals(todayData);
        
        document.getElementById('currentSugar').textContent = Math.round(totals.sugar);
        document.getElementById('currentFiber').textContent = Math.round(totals.fiber);
        document.getElementById('currentSodium').textContent = Math.round(totals.sodium);
    }

    function updateMealDisplay() {
        const todayData = getTodayData();
        const foods = todayData.foods || [];
        
        const meals = ['breakfast', 'lunch', 'dinner', 'snacks'];
        const mealNames = {
            breakfast: 'breakfast',
            lunch: 'lunch',
            dinner: 'dinner',
            snacks: 'snacks'
        };
        
        meals.forEach(meal => {
            const mealFoods = foods.filter(f => f.mealType === meal);
            const totalCal = mealFoods.reduce((sum, f) => sum + (f.calories || 0), 0);
            
            document.getElementById(meal + 'Cal').textContent = totalCal;
            
            const container = document.getElementById(meal + 'Items');
            container.innerHTML = '';
            
            if (mealFoods.length === 0) {
                container.innerHTML = '<p class="empty-meal">No items logged</p>';
            } else {
                mealFoods.forEach(food => {
                    const item = document.createElement('div');
                    item.className = 'meal-item';
                    item.innerHTML = `
                        <div class="meal-item-info">
                            <div class="meal-item-name">${escapeHtml(food.name)}</div>
                            <div class="meal-item-macros">P: ${food.protein}g | C: ${food.carbs}g | F: ${food.fat}g</div>
                        </div>
                        <span class="meal-item-cal">${food.calories} kcal</span>
                        <button class="meal-item-delete" data-id="${food.id}">&times;</button>
                    `;
                    container.appendChild(item);
                });
            }
        });
        
        document.querySelectorAll('.meal-item-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                deleteFoodEntry(btn.dataset.id);
            });
        });
    }

    function updateExerciseDisplay() {
        const todayData = getTodayData();
        const exercises = todayData.exercises || [];
        
        const totalBurned = exercises.reduce((sum, e) => sum + (e.calories || 0), 0);
        const totalMinutes = exercises.reduce((sum, e) => sum + (e.duration || 0), 0);
        
        document.getElementById('totalBurned').textContent = totalBurned;
        document.getElementById('totalMinutes').textContent = totalMinutes;
        
        const container = document.getElementById('exerciseList');
        container.innerHTML = '';
        
        if (exercises.length === 0) {
            container.innerHTML = '<p class="empty-message">No exercises logged today</p>';
        } else {
            exercises.forEach(exercise => {
                const item = document.createElement('div');
                item.className = 'exercise-item';
                item.innerHTML = `
                    <div class="exercise-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M6.5 6.5L17.5 17.5M6.5 17.5L17.5 6.5"/>
                        </svg>
                    </div>
                    <div class="exercise-info">
                        <div class="exercise-name">${escapeHtml(exercise.name)}</div>
                        <div class="exercise-details">${exercise.duration} min • ${exercise.intensity}</div>
                    </div>
                    <span class="exercise-cal">${exercise.calories} kcal</span>
                    <button class="meal-item-delete" data-id="${exercise.id}">&times;</button>
                `;
                container.appendChild(item);
            });
        }
        
        container.querySelectorAll('.meal-item-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                deleteExerciseEntry(btn.dataset.id);
            });
        });
    }

    function updateBiometricsDisplay() {
        const todayData = getTodayData();
        const biometrics = todayData.biometrics || {};
        
        const weightEl = document.getElementById('currentWeight');
        const weightChangeEl = document.getElementById('weightChange');
        
        if (biometrics.weight) {
            weightEl.textContent = biometrics.weight;
            weightChangeEl.style.display = 'none';
        } else {
            weightEl.textContent = '--';
        }
        
        if (biometrics.bodyFat) {
            document.getElementById('bodyFat').value = biometrics.bodyFat;
        }
        
        if (biometrics.measurements) {
            if (biometrics.measurements.waist) document.getElementById('waist').value = biometrics.measurements.waist;
            if (biometrics.measurements.chest) document.getElementById('chest').value = biometrics.measurements.chest;
            if (biometrics.measurements.arms) document.getElementById('arms').value = biometrics.measurements.arms;
            if (biometrics.measurements.thighs) document.getElementById('thighs').value = biometrics.measurements.thighs;
        }
        
        if (biometrics.bloodPressure) {
            document.getElementById('bpSystolic').value = biometrics.bloodPressure.systolic;
            document.getElementById('bpDiastolic').value = biometrics.bloodPressure.diastolic;
        }
        
        if (biometrics.heartRate) {
            document.getElementById('heartRate').value = biometrics.heartRate;
        }
        
        if (biometrics.sleep) {
            document.getElementById('sleepHours').value = biometrics.sleep;
        }
    }

    function updateMoodDisplay() {
        const todayData = getTodayData();
        const mood = todayData.mood;
        
        const display = document.getElementById('currentMoodDisplay');
        
        if (mood) {
            const moodTexts = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Great'];
            const moodEmojis = ['', '😫', '😔', '😐', '🙂', '😄'];
            
            const time = new Date(mood.timestamp);
            const timeStr = time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
            
            display.innerHTML = `
                <div class="current-mood">
                    <span class="current-mood-emoji">${moodEmojis[mood.level]}</span>
                    <div class="current-mood-info">
                        <div class="current-mood-text">Feeling ${moodTexts[mood.level]}</div>
                        <div class="current-mood-time">Logged at ${timeStr}</div>
                    </div>
                </div>
                ${mood.notes ? `<p style="margin-top: 8px; font-size: 13px; color: var(--text-muted);">${escapeHtml(mood.notes)}</p>` : ''}
            `;
            
            document.querySelectorAll('.mood-btn').forEach(btn => {
                btn.classList.remove('active');
                if (parseInt(btn.dataset.mood) === mood.level) {
                    btn.classList.add('active');
                }
            });
            selectedMood = mood.level;
        } else {
            display.innerHTML = '<p class="no-mood">No mood logged today</p>';
        }
    }

    function updateWeeklySummary() {
        let totalCalories = 0;
        let totalWorkouts = 0;
        let totalSleep = 0;
        let daysWithData = 0;
        let daysWithSleep = 0;
        
        for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateKey = date.toISOString().split('T')[0];
            
            if (state.entries[dateKey]) {
                const data = state.entries[dateKey];
                const foods = data.foods || [];
                const calories = foods.reduce((sum, f) => sum + (f.calories || 0), 0);
                
                if (calories > 0) {
                    totalCalories += calories;
                    daysWithData++;
                }
                
                if (data.exercises && data.exercises.length > 0) {
                    totalWorkouts += data.exercises.length;
                }
                
                if (data.biometrics && data.biometrics.sleep) {
                    totalSleep += data.biometrics.sleep;
                    daysWithSleep++;
                }
            }
        }
        
        const avgCalories = daysWithData > 0 ? Math.round(totalCalories / daysWithData) : 0;
        const avgSleep = daysWithSleep > 0 ? (totalSleep / daysWithSleep).toFixed(1) : '--';
        
        document.getElementById('avgCalories').textContent = avgCalories || '--';
        document.getElementById('weeklyWorkouts').textContent = totalWorkouts;
        document.getElementById('avgSleep').textContent = avgSleep;
    }

    document.addEventListener('DOMContentLoaded', init);
})();
