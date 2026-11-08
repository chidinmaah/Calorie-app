(function () {
    'use strict';

    /* ============ Constants ============ */
    const MICROS = [
        { key: 'vitaminA', name: 'Vitamin A', unit: 'µg', rda: 900, cat: 'vitamin' },
        { key: 'vitaminC', name: 'Vitamin C', unit: 'mg', rda: 90, cat: 'vitamin' },
        { key: 'vitaminD', name: 'Vitamin D', unit: 'µg', rda: 15, cat: 'vitamin' },
        { key: 'vitaminE', name: 'Vitamin E', unit: 'mg', rda: 15, cat: 'vitamin' },
        { key: 'vitaminK', name: 'Vitamin K', unit: 'µg', rda: 120, cat: 'vitamin' },
        { key: 'thiamin', name: 'Vitamin B1', unit: 'mg', rda: 1.2, cat: 'vitamin' },
        { key: 'riboflavin', name: 'Vitamin B2', unit: 'mg', rda: 1.3, cat: 'vitamin' },
        { key: 'niacin', name: 'Vitamin B3', unit: 'mg', rda: 16, cat: 'vitamin' },
        { key: 'vitaminB6', name: 'Vitamin B6', unit: 'mg', rda: 1.3, cat: 'vitamin' },
        { key: 'folate', name: 'Folate (B9)', unit: 'µg', rda: 400, cat: 'vitamin' },
        { key: 'vitaminB12', name: 'Vitamin B12', unit: 'µg', rda: 2.4, cat: 'vitamin' },
        { key: 'calcium', name: 'Calcium', unit: 'mg', rda: 1000, cat: 'mineral' },
        { key: 'iron', name: 'Iron', unit: 'mg', rda: 18, cat: 'mineral' },
        { key: 'magnesium', name: 'Magnesium', unit: 'mg', rda: 400, cat: 'mineral' },
        { key: 'phosphorus', name: 'Phosphorus', unit: 'mg', rda: 700, cat: 'mineral' },
        { key: 'potassium', name: 'Potassium', unit: 'mg', rda: 3400, cat: 'mineral' },
        { key: 'zinc', name: 'Zinc', unit: 'mg', rda: 11, cat: 'mineral' },
        { key: 'copper', name: 'Copper', unit: 'mg', rda: 0.9, cat: 'mineral' },
        { key: 'manganese', name: 'Manganese', unit: 'mg', rda: 2.3, cat: 'mineral' },
        { key: 'selenium', name: 'Selenium', unit: 'µg', rda: 55, cat: 'mineral' },
        { key: 'fiber', name: 'Fiber', unit: 'g', rda: 28, cat: 'other' },
        { key: 'sugar', name: 'Sugar', unit: 'g', rda: 50, cat: 'other' },
    ];

    const MEALS = [
        { key: 'breakfast', name: 'Breakfast', icon: '🌅' },
        { key: 'lunch', name: 'Lunch', icon: '☀️' },
        { key: 'dinner', name: 'Dinner', icon: '🌙' },
        { key: 'snacks', name: 'Snacks', icon: '🍎' },
    ];

    const MOODS = ['', '😫', '😔', '😐', '🙂', '😄'];
    const MOOD_LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Great'];

    const USERS_KEY = 'nt_users';
    const SESSION_KEY = 'nt_session';
    const dataPrefix = 'nt_data_';

    /* ============ State ============ */
    let currentUser = null;          // { name, email, password }
    let userData = null;             // { profile, goals, entries }
    let selectedDate = new Date();
    let authMode = 'login';
    let microFilter = 'all';
    let selectedIntensity = 'medium';
    let onboarding = { sex: 'male', goal: 0 };

    /* ============ Helpers ============ */
    function $(id) { return document.getElementById(id); }

    function localDateKey(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function todayKey() { return localDateKey(new Date()); }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text == null ? '' : String(text);
        return div.innerHTML;
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function showToast(msg) {
        const t = $('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), 2200);
    }

    /* ============ View switching ============ */
    function showView(id) {
        ['view-landing', 'view-auth', 'view-onboarding', 'view-app'].forEach(v => {
            $(v).style.display = v === id ? '' : 'none';
        });
    }

    /* ============ Storage ============ */
    function getUsers() {
        try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
        catch (e) { return []; }
    }

    function saveUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function loadUserData(email) {
        try {
            return JSON.parse(localStorage.getItem(dataPrefix + email)) || null;
        } catch (e) { return null; }
    }

    function saveUserData() {
        localStorage.setItem(dataPrefix + currentUser.email, JSON.stringify(userData));
    }

    function defaultGoals(profile) {
        const cals = Math.round(profile.tdee + profile.goal);
        return {
            calories: cals,
            protein: Math.round((cals * 0.3) / 4),
            carbs: Math.round((cals * 0.4) / 4),
            fat: Math.round((cals * 0.3) / 9),
            water: 2000,
            weight: profile.weight,
        };
    }

    function getDayData(dateKey) {
        if (!userData.entries[dateKey]) {
            userData.entries[dateKey] = {
                foods: [],
                exercises: [],
                water: [],
                biometrics: {},
                mood: null,
            };
        }
        return userData.entries[dateKey];
    }

    function currentDay() { return getDayData(localDateKey(selectedDate)); }

    function calculateTotals(day) {
        const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
        MICROS.forEach(m => { totals[m.key] = 0; });
        (day.foods || []).forEach(f => {
            totals.calories += f.calories || 0;
            totals.protein += f.protein || 0;
            totals.carbs += f.carbs || 0;
            totals.fat += f.fat || 0;
            MICROS.forEach(m => { totals[m.key] += f[m.key] || 0; });
        });
        return totals;
    }

    function dayBurned(day) {
        return (day.exercises || []).reduce((s, e) => s + (e.calories || 0), 0);
    }

    function dayWater(day) {
        return (day.water || []).reduce((s, w) => s + (w.amount || 0), 0);
    }

    /* ============ Auth ============ */
    function setAuthMode(mode) {
        authMode = mode;
        $('tabLogin').classList.toggle('active', mode === 'login');
        $('tabSignup').classList.toggle('active', mode === 'signup');
        $('signupNameField').style.display = mode === 'signup' ? '' : 'none';
        $('authSubmit').textContent = mode === 'login' ? 'Log In' : 'Create Account';
        $('authSwitch').innerHTML = mode === 'login'
            ? `Don't have an account? <button data-auth-open="signup">Sign Up</button>`
            : `Already have an account? <button data-auth-open="login">Log In</button>`;
        $('authError').style.display = 'none';
    }

    function openAuth(mode) {
        setAuthMode(mode);
        showView('view-auth');
    }

    function handleAuthSubmit(e) {
        e.preventDefault();
        const name = $('authName').value.trim();
        const email = $('authEmail').value.trim().toLowerCase();
        const password = $('authPassword').value;
        const err = $('authError');

        if (!email || !password) {
            err.textContent = 'Please fill in all fields.';
            err.style.display = 'block';
            return;
        }

        const users = getUsers();
        const existing = users.find(u => u.email === email);

        if (authMode === 'signup') {
            if (!name) {
                err.textContent = 'Please enter your name.';
                err.style.display = 'block';
                return;
            }
            if (password.length < 4) {
                err.textContent = 'Password must be at least 4 characters.';
                err.style.display = 'block';
                return;
            }
            if (existing) {
                err.textContent = 'An account with this email already exists.';
                err.style.display = 'block';
                return;
            }
            const user = { name, email, password };
            users.push(user);
            saveUsers(users);
            currentUser = user;
            showView('view-onboarding');
            $('onboardingForm').reset();
            return;
        }

        // login
        if (!existing || existing.password !== password) {
            err.textContent = 'Invalid email or password.';
            err.style.display = 'block';
            return;
        }
        currentUser = existing;
        userData = loadUserData(email);
        if (!userData) {
            showView('view-onboarding');
            return;
        }
        finishLogin();
    }

    function finishLogin() {
        localStorage.setItem(SESSION_KEY, currentUser.email);
        showView('view-app');
        $('authForm').reset();
        setupAppUI();
        renderAll();
    }

    function handleOnboarding(e) {
        e.preventDefault();
        const age = parseInt($('obAge').value);
        const height = parseInt($('obHeight').value);
        const weight = parseFloat($('obWeight').value);
        const activity = parseFloat($('obActivity').value);

        if (!age || !height || !weight) {
            showToast('Please fill in all fields');
            return;
        }

        // Mifflin-St Jeor
        const sexFactor = onboarding.sex === 'male' ? 5 : -161;
        const bmr = 10 * weight + 6.25 * height - 5 * age + sexFactor;
        const tdee = Math.round(bmr * activity);

        const profile = {
            name: currentUser.name,
            email: currentUser.email,
            sex: onboarding.sex,
            age, height, weight, activity,
            goal: onboarding.goal,
            tdee,
        };

        userData = {
            profile,
            goals: defaultGoals(profile),
            entries: {},
        };
        saveUserData();
        finishLogin();
    }

    function logout() {
        localStorage.removeItem(SESSION_KEY);
        currentUser = null;
        userData = null;
        showView('view-landing');
    }

    /* ============ Navigation ============ */
    function switchSection(sectionId) {
        document.querySelectorAll('.nav-item[data-section]').forEach(n => {
            n.classList.toggle('active', n.dataset.section === sectionId);
        });
        document.querySelectorAll('.section').forEach(s => {
            s.style.display = s.id === 'section-' + sectionId ? '' : 'none';
        });
        if (sectionId === 'settings') renderSettings();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function setDate(d) {
        selectedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        renderAll();
    }

    function updateDateLabel() {
        const key = localDateKey(selectedDate);
        const today = todayKey();
        const label = key === today ? 'Today' : selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        $('dateLabel').textContent = label;
        $('dashDate').textContent = key === today ? "Today's overview" : 'Overview for ' + label;
    }

    /* ============ App setup ============ */
    function setupAppUI() {
        $('userAvatar').textContent = (currentUser.name || '?').charAt(0).toUpperCase();
    }

    function renderAll() {
        updateDateLabel();
        renderDashboard();
        renderDiary();
        renderMicros();
        renderWater();
        renderExercise();
        renderBody();
        renderMood();
        renderTrends();
    }

    /* ============ Dashboard ============ */
    function renderDashboard() {
        const day = currentDay();
        const totals = calculateTotals(day);
        const burned = dayBurned(day);
        const water = dayWater(day);
        const g = userData.goals;

        const consumed = totals.calories;
        const remaining = g.calories - consumed + burned;

        $('energyGoal').textContent = g.calories + ' kcal';
        $('energyConsumed').textContent = consumed + ' kcal';
        $('energyBurned').textContent = burned + ' kcal';
        $('energyRemaining').textContent = remaining;
        const rem2 = $('energyRemaining2');
        rem2.textContent = (remaining >= 0 ? '' : '') + remaining + ' kcal';
        rem2.classList.toggle('over', remaining < 0);

        // ring
        const ring = $('energyRing');
        const circumference = 2 * Math.PI * 66;
        ring.style.strokeDasharray = circumference;
        const pct = Math.min(consumed / g.calories, 1);
        ring.style.strokeDashoffset = circumference - pct * circumference;
        ring.classList.toggle('over', consumed > g.calories);

        // macros
        const setMacro = (valId, goalId, barId, val, goal) => {
            $(valId).textContent = Math.round(val);
            $(goalId).textContent = Math.round(goal);
            $(barId).style.width = Math.min((val / goal) * 100, 100) + '%';
        };
        setMacro('dashProtein', 'dashProteinGoal', 'dashProteinBar', totals.protein, g.protein);
        setMacro('dashCarbs', 'dashCarbsGoal', 'dashCarbsBar', totals.carbs, g.carbs);
        setMacro('dashFat', 'dashFatGoal', 'dashFatBar', totals.fat, g.fat);

        // water
        $('dashWater').textContent = water;
        $('dashWaterGoal').textContent = g.water;
        $('dashWaterBar').style.width = Math.min((water / g.water) * 100, 100) + '%';

        // quick stats
        const b = day.biometrics || {};
        $('qsWeight').textContent = b.weight ? b.weight : '--';
        $('qsBurned').textContent = burned;
        $('qsMood').textContent = day.mood ? MOODS[day.mood.level] : '--';
    }

    /* ============ Diary ============ */
    function renderDiary() {
        const day = currentDay();
        const foods = day.foods || [];
        const container = $('mealContainer');
        container.innerHTML = '';

        MEALS.forEach(meal => {
            const mealFoods = foods.filter(f => f.meal === meal.key);
            const mealCal = mealFoods.reduce((s, f) => s + (f.calories || 0), 0);

            const card = document.createElement('div');
            card.className = 'meal-card';

            let itemsHtml = '';
            if (mealFoods.length === 0) {
                itemsHtml = '<div class="meal-items"><p class="empty-meal">No items logged</p></div>';
            } else {
                itemsHtml = '<div class="meal-items">' + mealFoods.map(f => {
                    const micros = MICROS.filter(m => f[m.key]).map(m => f[m.key] + m.unit).join(' · ');
                    return `
                        <div class="meal-item">
                            <div style="flex:1;">
                                <div class="fi-name">${escapeHtml(f.name)}</div>
                                <div class="fi-macros">P ${f.protein}g · C ${f.carbs}g · F ${f.fat}g${micros ? ' · ' + micros : ''}</div>
                            </div>
                            <span class="fi-cal">${f.calories} kcal</span>
                            <button class="fi-del" data-del-food="${f.id}">&times;</button>
                        </div>`;
                }).join('') + '</div>';
            }

            card.innerHTML = `
                <div class="meal-card-head">
                    <span class="meal-icon">${meal.icon}</span>
                    <span class="meal-name">${meal.name}</span>
                    <span class="meal-cal">${mealCal} kcal</span>
                </div>
                ${itemsHtml}
                <button class="meal-add" data-add-meal="${meal.key}">+ Add ${meal.name}</button>`;
            container.appendChild(card);
        });
    }

    /* ============ Micros ============ */
    function renderMicros() {
        const day = currentDay();
        const totals = calculateTotals(day);

        // categories
        const cats = [
            { key: 'all', label: 'All' },
            { key: 'vitamin', label: 'Vitamins' },
            { key: 'mineral', label: 'Minerals' },
            { key: 'other', label: 'Other' },
        ];
        $('microCategories').innerHTML = cats.map(c =>
            `<button class="micro-cat ${c.key === microFilter ? 'active' : ''}" data-micro-cat="${c.key}">${c.label}</button>`
        ).join('');

        const list = MICROS.filter(m => microFilter === 'all' || m.cat === microFilter);

        let met = 0;
        $('microList').innerHTML = list.map(m => {
            const val = totals[m.key] || 0;
            const pct = Math.min((val / m.rda) * 100, 100);
            if (val >= m.rda) met++;
            const fillClass = pct >= 100 ? 'micro-fill-good' : (pct >= 50 ? 'micro-fill-mid' : 'micro-fill-low');
            return `
                <div class="micro-row">
                    <span class="name">${m.name}</span>
                    <div class="bar"><div class="fill ${fillClass}" style="width:${pct}%"></div></div>
                    <span class="val"><span class="pct">${Math.round(val)}</span> / ${m.rda} ${m.unit}</span>
                </div>`;
        }).join('');

        $('microTotal').textContent = list.length;
        $('microMetCount').textContent = met;
    }

    /* ============ Water ============ */
    function renderWater() {
        const day = currentDay();
        const water = dayWater(day);
        const g = userData.goals;

        $('waterTotal').textContent = water;
        $('waterGoal').textContent = g.water;
        $('waterBar').style.width = Math.min((water / g.water) * 100, 100) + '%';

        const list = $('waterLogList');
        const logs = (day.water || []).slice().reverse();
        if (logs.length === 0) {
            list.innerHTML = '<p class="empty-meal" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:16px;text-align:center;">No water logged yet</p>';
        } else {
            list.innerHTML = logs.map(w => `
                <div class="water-log-item">
                    <span class="amt">+${w.amount} ml</span>
                    <span class="time">${new Date(w.time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                    <button class="del" data-del-water="${w.id}">&times;</button>
                </div>`).join('');
        }
    }

    /* ============ Exercise ============ */
    function renderExercise() {
        const day = currentDay();
        const exercises = day.exercises || [];
        const burned = dayBurned(day);
        const minutes = exercises.reduce((s, e) => s + (e.duration || 0), 0);

        $('exBurned').textContent = burned;
        $('exMinutes').textContent = minutes;
        $('exCount').textContent = exercises.length;

        const list = $('exerciseList');
        if (exercises.length === 0) {
            list.innerHTML = '<p class="empty-meal" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:20px;text-align:center;">No exercises logged yet</p>';
        } else {
            list.innerHTML = exercises.slice().reverse().map(e => `
                <div class="entry-item">
                    <div class="e-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6.5 6.5 17.5 17.5M6.5 17.5 17.5 6.5"/></svg></div>
                    <div class="e-info">
                        <div class="e-name">${escapeHtml(e.name)}</div>
                        <div class="e-detail">${e.duration} min · ${e.intensity}</div>
                    </div>
                    <span class="e-val">${e.calories} kcal</span>
                    <button class="e-del" data-del-exercise="${e.id}">&times;</button>
                </div>`).join('');
        }
    }

    /* ============ Body ============ */
    function renderBody() {
        const day = currentDay();
        const b = day.biometrics || {};
        $('bodyWeight').textContent = b.weight || '--';
        $('bioBodyFat').value = b.bodyFat || '';
        $('bioWaist').value = b.waist || '';
        $('bioHeartRate').value = b.heartRate || '';
        $('bioSys').value = b.sys || '';
        $('bioDia').value = b.dia || '';
        $('bioSleep').value = b.sleep || '';
    }

    /* ============ Mood ============ */
    function renderMood() {
        const day = currentDay();
        const mood = day.mood;
        document.querySelectorAll('#moodSelector .mood-btn').forEach(btn => {
            btn.classList.toggle('active', mood && parseInt(btn.dataset.mood) === mood.level);
        });
        const display = $('moodDisplay');
        if (mood) {
            display.innerHTML = `
                <div style="display:flex;align-items:center;gap:12px;background:var(--bg);border-radius:var(--radius-md);padding:14px;">
                    <span style="font-size:28px;">${MOODS[mood.level]}</span>
                    <div>
                        <div style="font-weight:600;">Feeling ${MOOD_LABELS[mood.level]}</div>
                        <div style="font-size:12px;color:var(--muted);">${new Date(mood.time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}${mood.notes ? ' · ' + escapeHtml(mood.notes) : ''}</div>
                    </div>
                </div>`;
        } else {
            display.innerHTML = '';
        }
    }

    /* ============ Trends ============ */
    function renderTrends() {
        const chart = $('calorieChart');
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = localDateKey(d);
            const day = userData.entries[key];
            const cal = day ? calculateTotals(day).calories : 0;
            days.push({ key, cal, label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1) });
        }

        const max = Math.max(...days.map(d => d.cal), userData.goals.calories, 1);
        chart.innerHTML = days.map(d => {
            const h = d.cal > 0 ? Math.max((d.cal / max) * 140, 6) : 4;
            const over = d.cal > userData.goals.calories;
            return `
                <div class="bar-col">
                    <span class="cal">${d.cal || ''}</span>
                    <div class="bar ${over ? 'over' : ''}" style="height:${h}px;"></div>
                    <span class="day">${d.label}</span>
                </div>`;
        }).join('');

        // weekly summary
        let totalCal = 0, calDays = 0, workouts = 0, sleepTotal = 0, sleepDays = 0, waterHits = 0;
        days.forEach(d => {
            const day = userData.entries[d.key];
            if (!day) return;
            const cal = calculateTotals(day).calories;
            if (cal > 0) { totalCal += cal; calDays++; }
            workouts += (day.exercises || []).length;
            const b = day.biometrics || {};
            if (b.sleep) { sleepTotal += b.sleep; sleepDays++; }
            if (dayWater(day) >= userData.goals.water) waterHits++;
        });

        $('trendAvgCal').textContent = calDays ? Math.round(totalCal / calDays) + ' kcal' : '--';
        $('trendWorkouts').textContent = workouts;
        $('trendSleep').textContent = sleepDays ? (sleepTotal / sleepDays).toFixed(1) + ' hrs' : '--';
        $('trendWater').textContent = waterHits + '/7';

        // weight progress
        const today = userData.entries[days[6].key];
        const first = userData.entries[days[0].key];
        const curW = today && today.biometrics && today.biometrics.weight;
        const startW = first && first.biometrics && first.biometrics.weight;
        $('trendWeightCur').textContent = curW ? curW + ' kg' : '--';
        $('trendWeightStart').textContent = startW ? startW + ' kg' : '--';
        if (curW && startW) {
            const diff = Math.round((curW - startW) * 10) / 10;
            $('trendWeightChange').textContent = (diff > 0 ? '+' : '') + diff + ' kg';
            $('trendWeightChange').style.color = diff > 0 ? 'var(--danger)' : 'var(--success)';
        } else {
            $('trendWeightChange').textContent = '--';
            $('trendWeightChange').style.color = '';
        }
    }

    /* ============ Settings ============ */
    function renderSettings() {
        $('goalCalories').value = userData.goals.calories;
        $('goalProtein').value = userData.goals.protein;
        $('goalCarbs').value = userData.goals.carbs;
        $('goalFat').value = userData.goals.fat;
        $('goalWater').value = userData.goals.water;
        $('goalWeight').value = userData.goals.weight || '';
        $('settingsName').textContent = currentUser.name;
        $('settingsEmail').textContent = currentUser.email;
    }

    /* ============ Actions ============ */
    function addWater(amount) {
        const day = currentDay();
        day.water.push({ id: generateId(), amount, time: Date.now() });
        saveUserData();
        renderAll();
        showToast(`+${amount} ml water`);
    }

    function handleFoodSubmit(e) {
        e.preventDefault();
        const name = $('foodName').value.trim();
        const calories = parseInt($('foodCal').value) || 0;
        if (!name || calories <= 0) return;

        const food = {
            id: generateId(),
            name,
            calories,
            meal: $('foodMeal').value,
            serving: $('foodServing').value.trim(),
            protein: parseFloat($('foodProtein').value) || 0,
            carbs: parseFloat($('foodCarbs').value) || 0,
            fat: parseFloat($('foodFat').value) || 0,
        };
        MICROS.forEach(m => {
            food[m.key] = parseFloat($('foodMicro_' + m.key).value) || 0;
        });

        currentDay().foods.push(food);
        saveUserData();
        renderAll();
        closeModal('foodModal');
        showToast('Food added');
    }

    function handleExerciseSubmit(e) {
        e.preventDefault();
        const name = $('exName').value.trim();
        const duration = parseInt($('exDuration').value) || 0;
        const calories = parseInt($('exCal').value) || 0;
        if (!name || duration <= 0) return;

        currentDay().exercises.push({
            id: generateId(),
            name, duration, calories,
            intensity: selectedIntensity,
            time: Date.now(),
        });
        saveUserData();
        renderAll();
        closeModal('exerciseModal');
        showToast('Exercise logged');
    }

    function handleWeightSubmit(e) {
        e.preventDefault();
        const w = parseFloat($('weightInput').value);
        if (!w || w <= 0) return;
        currentDay().biometrics.weight = w;
        saveUserData();
        renderAll();
        $('weightInput').value = '';
        showToast('Weight logged');
    }

    function handleBiometricsSubmit(e) {
        e.preventDefault();
        const b = currentDay().biometrics;
        b.bodyFat = parseFloat($('bioBodyFat').value) || null;
        b.waist = parseFloat($('bioWaist').value) || null;
        b.heartRate = parseInt($('bioHeartRate').value) || null;
        b.sys = parseInt($('bioSys').value) || null;
        b.dia = parseInt($('bioDia').value) || null;
        b.sleep = parseFloat($('bioSleep').value) || null;
        saveUserData();
        renderAll();
        showToast('Biometrics saved');
    }

    function handleGoalsSubmit(e) {
        e.preventDefault();
        userData.goals.calories = parseInt($('goalCalories').value) || userData.goals.calories;
        userData.goals.protein = parseInt($('goalProtein').value) || 0;
        userData.goals.carbs = parseInt($('goalCarbs').value) || 0;
        userData.goals.fat = parseInt($('goalFat').value) || 0;
        userData.goals.water = parseInt($('goalWater').value) || 2000;
        userData.goals.weight = parseFloat($('goalWeight').value) || userData.goals.weight;
        saveUserData();
        renderAll();
        showToast('Goals saved');
    }

    /* ============ Modal ============ */
    function openModal(id) { $(id).classList.add('active'); }
    function closeModal(id) { $(id).classList.remove('active'); }

    /* ============ Event delegation ============ */
    function setupGlobalEvents() {
        // auth open buttons (landing)
        document.querySelectorAll('[data-auth-open]').forEach(btn => {
            btn.addEventListener('click', () => openAuth(btn.dataset.authOpen));
        });

        // auth tabs
        $('tabLogin').addEventListener('click', () => setAuthMode('login'));
        $('tabSignup').addEventListener('click', () => setAuthMode('signup'));
        $('authForm').addEventListener('submit', handleAuthSubmit);

        // onboarding segmented controls
        document.querySelectorAll('#segSex button').forEach(b => b.addEventListener('click', () => {
            document.querySelectorAll('#segSex button').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            onboarding.sex = b.dataset.val;
        }));
        document.querySelectorAll('#segGoal button').forEach(b => b.addEventListener('click', () => {
            document.querySelectorAll('#segGoal button').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            onboarding.goal = parseInt(b.dataset.val);
        }));
        $('onboardingForm').addEventListener('submit', handleOnboarding);

        // nav
        $('sidebar').addEventListener('click', (e) => {
            const item = e.target.closest('[data-section]');
            if (item) switchSection(item.dataset.section);
        });

        // date nav
        $('datePrev').addEventListener('click', () => {
            const d = new Date(selectedDate); d.setDate(d.getDate() - 1); setDate(d);
        });
        $('dateNext').addEventListener('click', () => {
            const d = new Date(selectedDate); d.setDate(d.getDate() + 1); setDate(d);
        });
        $('dateToday').addEventListener('click', () => setDate(new Date()));

        // settings & logout
        $('settingsBtn').addEventListener('click', () => switchSection('settings'));
        $('logoutBtn').addEventListener('click', logout);
        $('settingsLogout').addEventListener('click', logout);

        // water quick-add (delegated, includes dashboard buttons)
        document.addEventListener('click', (e) => {
            const wbtn = e.target.closest('[data-water]');
            if (wbtn) addWater(parseInt(wbtn.dataset.water));
        });

        // meal add
        document.addEventListener('click', (e) => {
            const add = e.target.closest('[data-add-meal]');
            if (add) {
                $('foodMeal').value = add.dataset.addMeal;
                openModal('foodModal');
            }
        });

        // delete food
        document.addEventListener('click', (e) => {
            const del = e.target.closest('[data-del-food]');
            if (del) {
                currentDay().foods = currentDay().foods.filter(f => f.id !== del.dataset.delFood);
                saveUserData(); renderAll();
            }
        });

        // delete exercise
        document.addEventListener('click', (e) => {
            const del = e.target.closest('[data-del-exercise]');
            if (del) {
                currentDay().exercises = currentDay().exercises.filter(x => x.id !== del.dataset.delExercise);
                saveUserData(); renderAll();
            }
        });

        // delete water
        document.addEventListener('click', (e) => {
            const del = e.target.closest('[data-del-water]');
            if (del) {
                currentDay().water = currentDay().water.filter(w => w.id !== del.dataset.delWater);
                saveUserData(); renderAll();
            }
        });

        // micro category filter
        $('microCategories').addEventListener('click', (e) => {
            const cat = e.target.closest('[data-micro-cat]');
            if (cat) {
                microFilter = cat.dataset.microCat;
                renderMicros();
            }
        });

        // add exercise button
        $('addExerciseBtn').addEventListener('click', () => openModal('exerciseModal'));
        $('exerciseForm').addEventListener('submit', handleExerciseSubmit);
        document.querySelectorAll('#exIntensity button').forEach(b => b.addEventListener('click', () => {
            document.querySelectorAll('#exIntensity button').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            selectedIntensity = b.dataset.val;
        }));

        // forms
        $('foodForm').addEventListener('submit', handleFoodSubmit);
        $('weightForm').addEventListener('submit', handleWeightSubmit);
        $('biometricsForm').addEventListener('submit', handleBiometricsSubmit);
        $('goalsForm').addEventListener('submit', handleGoalsSubmit);

        // mood
        document.querySelectorAll('#moodSelector .mood-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const level = parseInt(btn.dataset.mood);
                currentDay().mood = {
                    level,
                    notes: $('moodNotes').value.trim(),
                    time: Date.now(),
                };
                saveUserData(); renderAll();
                showToast('Mood saved');
            });
        });
        $('saveMoodBtn').addEventListener('click', () => {
            const active = document.querySelector('#moodSelector .mood-btn.active');
            if (!active) { showToast('Select a mood first'); return; }
            const level = parseInt(active.dataset.mood);
            currentDay().mood = { level, notes: $('moodNotes').value.trim(), time: Date.now() };
            saveUserData(); renderAll();
            showToast('Mood saved');
        });

        // modal close buttons
        document.querySelectorAll('[data-close]').forEach(btn => {
            btn.addEventListener('click', () => closeModal(btn.dataset.close));
        });
        document.querySelectorAll('.modal').forEach(m => {
            m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('active'); });
        });

        // collapsible micros
        $('microCollapsible').querySelector('.collapsible-head').addEventListener('click', () => {
            $('microCollapsible').classList.toggle('open');
        });
    }

    /* ============ Build micro inputs ============ */
    function buildMicroInputs() {
        $('foodMicroInputs').innerHTML = MICROS.map(m => `
            <div class="form-field">
                <label for="foodMicro_${m.key}">${m.name} (${m.unit})</label>
                <input type="number" id="foodMicro_${m.key}" min="0" step="0.1" placeholder="0">
            </div>`).join('');
    }

    /* ============ Init ============ */
    function init() {
        buildMicroInputs();
        setupGlobalEvents();

        // restore session
        const sessionEmail = localStorage.getItem(SESSION_KEY);
        if (sessionEmail) {
            const user = getUsers().find(u => u.email === sessionEmail);
            if (user) {
                currentUser = user;
                userData = loadUserData(user.email);
                if (userData) {
                    finishLogin();
                    return;
                }
            }
            localStorage.removeItem(SESSION_KEY);
        }
        showView('view-landing');
    }

    document.addEventListener('DOMContentLoaded', init);
})();
