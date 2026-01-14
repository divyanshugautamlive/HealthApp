/* ========================================
   HealthApp - Main Application Logic
   ======================================== */

// ========================================
// App State
// ========================================
const AppState = {
    chatStep: 0,
    userData: {
        name: '',
        age: null,
        weight: null,
        height: null,
        activityLevel: '',
        healthGoals: [], // Changed to array for multi-select
        dietaryRestrictions: []
    },
    tasks: JSON.parse(localStorage.getItem('healthTasks')) || [],
    dietPlanGenerated: false,
    waitingForSelection: false,
    currentSelectionType: null,
    selectedOptions: []
};

// ========================================
// DOM Elements
// ========================================
const elements = {
    // Navigation
    navbar: document.getElementById('navbar'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    navLinks: document.getElementById('navLinks'),

    // Chat
    chatMessages: document.getElementById('chatMessages'),
    chatInput: document.getElementById('chatInput'),
    chatSendBtn: document.getElementById('chatSendBtn'),
    typingIndicator: document.getElementById('typingIndicator'),
    quickActionBtns: document.querySelectorAll('.quick-action-btn'),

    // BMI
    weightInput: document.getElementById('weight'),
    heightInput: document.getElementById('height'),
    weightUnit: document.getElementById('weightUnit'),
    heightUnit: document.getElementById('heightUnit'),
    calculateBmiBtn: document.getElementById('calculateBmi'),
    bmiValue: document.getElementById('bmiValue'),
    bmiCategory: document.getElementById('bmiCategory'),
    bmiMessage: document.getElementById('bmiMessage'),
    gaugeIndicator: document.getElementById('gaugeIndicator'),

    // Tasks
    taskInput: document.getElementById('taskInput'),
    taskTime: document.getElementById('taskTime'),
    addTaskBtn: document.getElementById('addTaskBtn'),
    tasksList: document.getElementById('tasksList'),
    emptyTasks: document.getElementById('emptyTasks'),
    totalTasks: document.getElementById('totalTasks'),
    completedTasks: document.getElementById('completedTasks'),
    pendingTasks: document.getElementById('pendingTasks'),

    // Diet
    dietLocked: document.getElementById('dietLocked'),
    dietPlan: document.getElementById('dietPlan'),
    dailyCalories: document.getElementById('dailyCalories'),
    proteinValue: document.getElementById('proteinValue'),
    carbsValue: document.getElementById('carbsValue'),
    fatsValue: document.getElementById('fatsValue'),
    mealsGrid: document.getElementById('mealsGrid'),

    // Toast
    toastContainer: document.getElementById('toastContainer')
};

// ========================================
// Selection Options Data
// ========================================
const selectionOptions = {
    activityLevel: [
        { id: 'sedentary', icon: '🪑', label: 'Sedentary', desc: 'Little to no exercise' },
        { id: 'light', icon: '🚶', label: 'Light', desc: 'Exercise 1-3 days/week' },
        { id: 'moderate', icon: '🏃', label: 'Moderate', desc: 'Exercise 3-5 days/week' },
        { id: 'active', icon: '💪', label: 'Active', desc: 'Exercise 6-7 days/week' },
        { id: 'veryActive', icon: '🔥', label: 'Very Active', desc: 'Intense exercise daily' }
    ],
    healthGoals: [
        { id: 'loseWeight', icon: '⚖️', label: 'Lose Weight', desc: 'Burn fat & slim down' },
        { id: 'gainMuscle', icon: '💪', label: 'Build Muscle', desc: 'Gain strength & mass' },
        { id: 'maintain', icon: '✨', label: 'Maintain Weight', desc: 'Keep current weight' },
        { id: 'improveHealth', icon: '❤️', label: 'Overall Health', desc: 'Feel better daily' },
        { id: 'increaseEnergy', icon: '⚡', label: 'More Energy', desc: 'Boost vitality' }
    ],
    dietaryRestrictions: [
        { id: 'none', icon: '✅', label: 'None', desc: 'I eat everything' },
        { id: 'vegetarian', icon: '🥬', label: 'Vegetarian', desc: 'No meat' },
        { id: 'vegan', icon: '🌱', label: 'Vegan', desc: 'No animal products' },
        { id: 'glutenFree', icon: '🌾', label: 'Gluten-Free', desc: 'No gluten' },
        { id: 'dairyFree', icon: '🥛', label: 'Dairy-Free', desc: 'No dairy' },
        { id: 'keto', icon: '🥑', label: 'Keto', desc: 'Low carb, high fat' }
    ]
};

// ========================================
// Chat Conversation Flow
// ========================================
const chatFlow = [
    {
        question: "Hey there! 👋 I'm your AI Health Coach. I'm here to help you on your wellness journey! What's your name?",
        key: 'name',
        type: 'text',
        validate: (input) => input.trim().length > 0,
        errorMsg: "I'd love to know your name! Please type it above. 😊"
    },
    {
        question: (data) => `Nice to meet you, ${data.name}! 🎉 How old are you?`,
        key: 'age',
        type: 'text',
        validate: (input) => {
            const age = parseInt(input);
            return !isNaN(age) && age >= 10 && age <= 120;
        },
        errorMsg: "Please enter a valid age between 10 and 120. 😊",
        transform: (input) => parseInt(input)
    },
    {
        question: (data) => `Great! At ${data.age}, you're at a ${data.age < 30 ? 'great' : 'wonderful'} age to focus on health! 💪 What's your current weight in kg?`,
        key: 'weight',
        type: 'text',
        validate: (input) => {
            const weight = parseFloat(input);
            return !isNaN(weight) && weight >= 20 && weight <= 300;
        },
        errorMsg: "Please enter a valid weight between 20 and 300 kg. 😊",
        transform: (input) => parseFloat(input)
    },
    {
        question: "Perfect! And what's your height in cm?",
        key: 'height',
        type: 'text',
        validate: (input) => {
            const height = parseFloat(input);
            return !isNaN(height) && height >= 100 && height <= 250;
        },
        errorMsg: "Please enter a valid height between 100 and 250 cm. 😊",
        transform: (input) => parseFloat(input)
    },
    {
        question: (data) => {
            const bmi = calculateBMI(data.weight, data.height);
            const category = getBMICategory(bmi);
            return `Thanks! Your BMI is ${bmi.toFixed(1)} (${category.label}). 📊\n\nNow, how would you describe your activity level? Just tap to select:`;
        },
        key: 'activityLevel',
        type: 'selection',
        selectionType: 'activityLevel',
        multiSelect: false
    },
    {
        question: "Awesome! 🎯 What are your health goals? You can select multiple!",
        key: 'healthGoals',
        type: 'selection',
        selectionType: 'healthGoals',
        multiSelect: true
    },
    {
        question: "Almost done! 🍽️ Do you have any dietary restrictions? Select all that apply:",
        key: 'dietaryRestrictions',
        type: 'selection',
        selectionType: 'dietaryRestrictions',
        multiSelect: true
    }
];

// ========================================
// Utility Functions
// ========================================
function calculateBMI(weight, height) {
    const heightInMeters = height / 100;
    return weight / (heightInMeters * heightInMeters);
}

function getBMICategory(bmi) {
    if (bmi < 18.5) return { label: 'Underweight', color: '#14b8a6', angle: 25 };
    if (bmi < 25) return { label: 'Normal', color: '#22c55e', angle: 70 };
    if (bmi < 30) return { label: 'Overweight', color: '#eab308', angle: 115 };
    return { label: 'Obese', color: '#ef4444', angle: 155 };
}

function formatTime(date) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ========================================
// Toast Notifications
// ========================================
function showToast(message, type = 'info') {
    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastSlide 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ========================================
// Chat Functions
// ========================================
function addMessage(content, isBot = false, includeSelection = false) {
    const message = document.createElement('div');
    message.className = `message ${isBot ? 'bot' : 'user'}`;
    message.innerHTML = `
        <div class="message-content">${content.replace(/\n/g, '<br>')}</div>
        <div class="message-time">${formatTime(new Date())}</div>
    `;
    elements.chatMessages.appendChild(message);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
    return message;
}

function addSelectionOptions(selectionType, multiSelect = false) {
    const options = selectionOptions[selectionType];
    if (!options) return;

    AppState.waitingForSelection = true;
    AppState.currentSelectionType = selectionType;
    AppState.selectedOptions = [];

    const container = document.createElement('div');
    container.className = 'chat-selection-container';
    container.id = 'currentSelection';

    const optionsGrid = document.createElement('div');
    optionsGrid.className = 'selection-options-grid';

    options.forEach(option => {
        const optionBtn = document.createElement('button');
        optionBtn.className = 'selection-option-btn';
        optionBtn.dataset.id = option.id;
        optionBtn.innerHTML = `
            <span class="option-icon">${option.icon}</span>
            <span class="option-label">${option.label}</span>
            <span class="option-desc">${option.desc}</span>
            ${multiSelect ? '<span class="option-check">✓</span>' : ''}
        `;

        optionBtn.addEventListener('click', () => handleOptionClick(option.id, multiSelect, optionBtn));
        optionsGrid.appendChild(optionBtn);
    });

    container.appendChild(optionsGrid);

    if (multiSelect) {
        const confirmBtn = document.createElement('button');
        confirmBtn.className = 'selection-confirm-btn';
        confirmBtn.innerHTML = '✨ Confirm Selection';
        confirmBtn.addEventListener('click', confirmMultiSelection);
        container.appendChild(confirmBtn);
    }

    elements.chatMessages.appendChild(container);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

function handleOptionClick(optionId, multiSelect, button) {
    if (multiSelect) {
        // Toggle selection
        button.classList.toggle('selected');

        if (button.classList.contains('selected')) {
            AppState.selectedOptions.push(optionId);

            // If "none" is selected for dietary restrictions, deselect others
            if (optionId === 'none') {
                document.querySelectorAll('.selection-option-btn.selected').forEach(btn => {
                    if (btn.dataset.id !== 'none') {
                        btn.classList.remove('selected');
                    }
                });
                AppState.selectedOptions = ['none'];
            } else {
                // If selecting something else, remove "none"
                const noneBtn = document.querySelector('.selection-option-btn[data-id="none"]');
                if (noneBtn && noneBtn.classList.contains('selected')) {
                    noneBtn.classList.remove('selected');
                    AppState.selectedOptions = AppState.selectedOptions.filter(id => id !== 'none');
                }
            }
        } else {
            AppState.selectedOptions = AppState.selectedOptions.filter(id => id !== optionId);
        }
    } else {
        // Single select - immediately process
        processSelection([optionId]);
    }
}

function confirmMultiSelection() {
    if (AppState.selectedOptions.length === 0) {
        showToast('Please select at least one option!', 'warning');
        return;
    }
    processSelection(AppState.selectedOptions);
}

function processSelection(selectedIds) {
    const currentStep = chatFlow[AppState.chatStep];
    const options = selectionOptions[AppState.currentSelectionType];

    // Get labels for selected options
    const selectedLabels = selectedIds.map(id => {
        const option = options.find(o => o.id === id);
        return option ? `${option.icon} ${option.label}` : id;
    });

    // Remove selection UI
    const selectionContainer = document.getElementById('currentSelection');
    if (selectionContainer) {
        selectionContainer.remove();
    }

    // Add user's selection as a message
    addMessage(selectedLabels.join(', '));

    // Store the value
    if (currentStep.multiSelect) {
        // Filter out 'none' for dietary restrictions
        const cleanedIds = selectedIds.filter(id => id !== 'none');
        AppState.userData[currentStep.key] = cleanedIds;
    } else {
        AppState.userData[currentStep.key] = selectedIds[0];
    }

    AppState.waitingForSelection = false;
    AppState.currentSelectionType = null;
    AppState.selectedOptions = [];

    // Move to next question
    AppState.chatStep++;
    askQuestion();
}

function showTyping() {
    elements.typingIndicator.classList.add('active');
}

function hideTyping() {
    elements.typingIndicator.classList.remove('active');
}

async function simulateTyping(duration = 1500) {
    showTyping();
    await new Promise(resolve => setTimeout(resolve, duration));
    hideTyping();
}

function initiateChat() {
    AppState.chatStep = 0;
    AppState.userData = {
        name: '',
        age: null,
        weight: null,
        height: null,
        activityLevel: '',
        healthGoals: [],
        dietaryRestrictions: []
    };
    elements.chatMessages.innerHTML = '';
    askQuestion();
}

async function askQuestion() {
    const currentStep = chatFlow[AppState.chatStep];
    if (!currentStep) {
        // All questions answered, generate plan
        await generateHealthPlan();
        return;
    }

    await simulateTyping();

    const question = typeof currentStep.question === 'function'
        ? currentStep.question(AppState.userData)
        : currentStep.question;

    addMessage(question, true);

    // If this is a selection type, show the options
    if (currentStep.type === 'selection') {
        setTimeout(() => {
            addSelectionOptions(currentStep.selectionType, currentStep.multiSelect);
        }, 300);
    }
}

async function handleUserInput(input) {
    if (!input.trim()) return;

    // Always accept and process user input
    const currentStep = chatFlow[AppState.chatStep];

    // If waiting for selection but user types something, try to understand it
    if (AppState.waitingForSelection) {
        // Try to match what user typed to an option
        const matchedOption = tryMatchUserInput(input, AppState.currentSelectionType);
        if (matchedOption) {
            // Remove selection UI and process
            const selectionContainer = document.getElementById('currentSelection');
            if (selectionContainer) {
                selectionContainer.remove();
            }
            addMessage(input);

            if (currentStep.multiSelect) {
                AppState.userData[currentStep.key] = [matchedOption];
            } else {
                AppState.userData[currentStep.key] = matchedOption;
            }

            AppState.waitingForSelection = false;
            AppState.currentSelectionType = null;
            AppState.selectedOptions = [];

            AppState.chatStep++;
            await askQuestion();
            return;
        } else {
            // Still accept the input and give helpful response
            addMessage(input);
            await simulateTyping(800);
            addMessage("I didn't quite catch that! 😊 Please use the buttons above to select, or try typing something like 'lose weight' or 'vegetarian'.", true);
            elements.chatInput.value = '';
            return;
        }
    }

    addMessage(input);
    elements.chatInput.value = '';

    if (!currentStep) {
        // Chat is complete, respond to any follow-up
        await handleFollowUp(input);
        return;
    }

    // For text inputs, always try to be helpful
    if (currentStep.type === 'text') {
        if (!currentStep.validate(input)) {
            await simulateTyping(800);
            addMessage(currentStep.errorMsg, true);
            return;
        }

        // Store the value
        const value = currentStep.transform ? currentStep.transform(input) : input.trim();
        AppState.userData[currentStep.key] = value;

        // Move to next question
        AppState.chatStep++;
        await askQuestion();
    }
}

function tryMatchUserInput(input, selectionType) {
    const normalizedInput = input.toLowerCase().trim();
    const options = selectionOptions[selectionType];

    // Try exact match first
    let match = options.find(o => o.id.toLowerCase() === normalizedInput);
    if (match) return match.id;

    // Try label match
    match = options.find(o => o.label.toLowerCase() === normalizedInput);
    if (match) return match.id;

    // Try partial match
    match = options.find(o =>
        o.label.toLowerCase().includes(normalizedInput) ||
        normalizedInput.includes(o.label.toLowerCase()) ||
        o.desc.toLowerCase().includes(normalizedInput)
    );
    if (match) return match.id;

    // Try common variations
    const variations = {
        'lose weight': 'loseWeight',
        'weight loss': 'loseWeight',
        'slim down': 'loseWeight',
        'build muscle': 'gainMuscle',
        'gain muscle': 'gainMuscle',
        'get stronger': 'gainMuscle',
        'maintain': 'maintain',
        'stay healthy': 'improveHealth',
        'more energy': 'increaseEnergy',
        'sedentary': 'sedentary',
        'light': 'light',
        'moderate': 'moderate',
        'active': 'active',
        'very active': 'veryActive',
        'vegetarian': 'vegetarian',
        'vegan': 'vegan',
        'no gluten': 'glutenFree',
        'gluten free': 'glutenFree',
        'no dairy': 'dairyFree',
        'dairy free': 'dairyFree',
        'keto': 'keto',
        'low carb': 'keto',
        'none': 'none',
        'no restrictions': 'none'
    };

    for (const [phrase, id] of Object.entries(variations)) {
        if (normalizedInput.includes(phrase)) {
            const option = options.find(o => o.id === id);
            if (option) return option.id;
        }
    }

    return null;
}

async function handleFollowUp(input) {
    // Handle conversation after assessment is complete
    await simulateTyping(1000);

    const lowerInput = input.toLowerCase();

    if (lowerInput.includes('change') || lowerInput.includes('update') || lowerInput.includes('restart')) {
        addMessage("No problem! Let's start fresh. 🔄", true);
        setTimeout(() => initiateChat(), 1000);
    } else if (lowerInput.includes('diet') || lowerInput.includes('food') || lowerInput.includes('eat')) {
        addMessage("Great question about your diet! 🥗 Check out the Diet Plan section below - I've personalized it based on your goals. The meals are designed to help you reach your targets while being delicious!", true);
    } else if (lowerInput.includes('exercise') || lowerInput.includes('workout') || lowerInput.includes('gym')) {
        addMessage("For exercise tips! 💪 Based on your activity level, I recommend starting with 30 minutes of activity daily. Mix cardio and strength training for best results. Remember to rest on recovery days!", true);
    } else if (lowerInput.includes('water') || lowerInput.includes('drink') || lowerInput.includes('hydrat')) {
        addMessage("Hydration is key! 💧 Aim for 8-10 glasses of water daily. More if you exercise. Try keeping a water bottle with you at all times!", true);
    } else {
        addMessage(`Thank you for your message! 😊 Feel free to ask me about diet, exercise, hydration, or type 'restart' if you want to update your health profile. You can also explore the BMI Calculator, Tasks, and Diet Plan sections below!`, true);
    }
}

async function generateHealthPlan() {
    await simulateTyping(2000);

    const { name, age, weight, height, activityLevel, healthGoals } = AppState.userData;
    const bmi = calculateBMI(weight, height);
    const calories = calculateDailyCalories();

    // Handle multiple goals
    let goalText = '';
    if (healthGoals.length === 1) {
        goalText = getGoalText(healthGoals[0]);
    } else {
        const goalTexts = healthGoals.map(g => getGoalText(g));
        goalText = goalTexts.slice(0, -1).join(', ') + ' and ' + goalTexts[goalTexts.length - 1];
    }

    const response = `🎉 Amazing, ${name}! I've analyzed your profile and created a personalized plan for you!\n\n` +
        `📊 **Your Stats:**\n` +
        `• BMI: ${bmi.toFixed(1)}\n` +
        `• Daily Calories: ${calories} kcal\n` +
        `• Goals: ${goalText}\n\n` +
        `✨ I've unlocked your personalized diet plan! Check it out in the "Diet Plan" section below.\n\n` +
        `💡 **Quick Tips:**\n` +
        `• Drink at least 8 glasses of water daily\n` +
        `• Get 7-9 hours of sleep\n` +
        `• Stay consistent with your plan\n\n` +
        `Feel free to ask me anything about nutrition or fitness! Type 'restart' to update your profile anytime. 🏃‍♂️`;

    addMessage(response, true);

    // Unlock diet plan
    AppState.dietPlanGenerated = true;
    unlockDietPlan();

    showToast('Your personalized diet plan is ready!', 'success');
}

function getGoalText(goal) {
    const goalMap = {
        'loseWeight': 'lose weight',
        'gainMuscle': 'build muscle',
        'maintain': 'maintain your weight',
        'improveHealth': 'improve your overall health',
        'increaseEnergy': 'boost your energy levels'
    };
    return goalMap[goal] || goal;
}

function handleQuickAction(message) {
    if (AppState.chatStep === 0) {
        initiateChat();
    }

    // Special handling for quick actions when chat hasn't started
    if (AppState.chatStep === 0 && message !== 'Start my health assessment') {
        setTimeout(() => {
            addMessage(message);
            simulateTyping().then(() => {
                addMessage("Great choice! Let's start by getting to know you better first. " + chatFlow[0].question, true);
            });
        }, 500);
        return;
    }

    handleUserInput(message);
}

// ========================================
// BMI Calculator
// ========================================
function calculateAndDisplayBMI() {
    let weight = parseFloat(elements.weightInput.value);
    let height = parseFloat(elements.heightInput.value);

    if (!weight || !height) {
        showToast('Please enter both weight and height', 'warning');
        return;
    }

    // Convert units if needed
    if (elements.weightUnit.value === 'lbs') {
        weight = weight * 0.453592;
    }

    if (elements.heightUnit.value === 'ft') {
        height = height * 30.48;
    }

    const bmi = calculateBMI(weight, height);
    const category = getBMICategory(bmi);

    // Update display
    elements.bmiValue.textContent = bmi.toFixed(1);
    elements.bmiCategory.textContent = category.label;
    elements.bmiCategory.style.color = category.color;

    // Update gauge indicator
    const angle = category.angle * (Math.PI / 180);
    const radius = 80;
    const cx = 100 + radius * Math.cos(Math.PI - angle);
    const cy = 100 - radius * Math.sin(angle);
    elements.gaugeIndicator.setAttribute('cx', cx);
    elements.gaugeIndicator.setAttribute('cy', cy);

    // Show message
    const messages = {
        'Underweight': "You're a bit underweight. Focus on nutrient-rich foods and healthy fats!",
        'Normal': "Great job! Your weight is in the healthy range. Keep up the good work! 🌟",
        'Overweight': "You're slightly overweight. Small changes in diet and exercise can help!",
        'Obese': "Consider consulting a healthcare professional for personalized guidance."
    };
    elements.bmiMessage.textContent = messages[category.label];

    showToast(`Your BMI is ${bmi.toFixed(1)} - ${category.label}`, 'info');
}

// ========================================
// Task Management
// ========================================
function renderTasks() {
    const tasks = AppState.tasks;

    if (tasks.length === 0) {
        elements.emptyTasks.style.display = 'block';
    } else {
        elements.emptyTasks.style.display = 'none';
    }

    // Clear existing tasks (except empty state)
    const taskItems = elements.tasksList.querySelectorAll('.task-item');
    taskItems.forEach(item => item.remove());

    // Render tasks
    tasks.forEach(task => {
        const taskEl = document.createElement('div');
        taskEl.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskEl.innerHTML = `
            <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-id="${task.id}"></div>
            <div class="task-content">
                <div class="task-text">${task.text}</div>
                ${task.time ? `<div class="task-time-display">⏰ ${task.time}</div>` : ''}
            </div>
            <div class="task-actions">
                <button class="task-action-btn delete" data-id="${task.id}" title="Delete task">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    </svg>
                </button>
            </div>
        `;
        elements.tasksList.insertBefore(taskEl, elements.emptyTasks);
    });

    // Update stats
    elements.totalTasks.textContent = tasks.length;
    elements.completedTasks.textContent = tasks.filter(t => t.completed).length;
    elements.pendingTasks.textContent = tasks.filter(t => !t.completed).length;

    // Save to localStorage
    localStorage.setItem('healthTasks', JSON.stringify(tasks));
}

function addTask() {
    const text = elements.taskInput.value.trim();
    if (!text) {
        showToast('Please enter a task', 'warning');
        return;
    }

    const task = {
        id: generateId(),
        text,
        time: elements.taskTime.value || null,
        completed: false,
        createdAt: new Date().toISOString()
    };

    AppState.tasks.unshift(task);
    renderTasks();

    elements.taskInput.value = '';
    elements.taskTime.value = '';

    showToast('Task added! 💪', 'success');

    // Schedule reminder if time is set
    if (task.time) {
        scheduleReminder(task);
    }
}

function toggleTask(id) {
    const task = AppState.tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        renderTasks();

        if (task.completed) {
            showToast('Great job completing that task! 🎉', 'success');
        }
    }
}

function deleteTask(id) {
    AppState.tasks = AppState.tasks.filter(t => t.id !== id);
    renderTasks();
    showToast('Task deleted', 'info');
}

function scheduleReminder(task) {
    const [hours, minutes] = task.time.split(':').map(Number);
    const now = new Date();
    const reminderTime = new Date();
    reminderTime.setHours(hours, minutes, 0, 0);

    if (reminderTime <= now) {
        reminderTime.setDate(reminderTime.getDate() + 1);
    }

    const delay = reminderTime.getTime() - now.getTime();

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    setTimeout(() => {
        if (!task.completed) {
            showToast(`⏰ Reminder: ${task.text}`, 'warning');

            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('HealthApp Reminder', {
                    body: task.text,
                    icon: '💚'
                });
            }
        }
    }, Math.min(delay, 2147483647)); // Max setTimeout value
}

// ========================================
// Diet Plan Generator
// ========================================
function calculateDailyCalories() {
    const { weight, height, age, activityLevel, healthGoals } = AppState.userData;

    // Mifflin-St Jeor Equation
    let bmr = 10 * weight + 6.25 * height - 5 * age + 5;

    // Activity multipliers
    const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        veryActive: 1.9
    };

    let tdee = bmr * (activityMultipliers[activityLevel] || 1.55);

    // Adjust for goals (prioritize weight-related goals)
    if (healthGoals.includes('loseWeight')) {
        tdee -= 500;
    } else if (healthGoals.includes('gainMuscle')) {
        tdee += 300;
    }

    return Math.round(tdee);
}

function unlockDietPlan() {
    elements.dietLocked.classList.add('hidden');
    elements.dietPlan.classList.remove('hidden');

    const calories = calculateDailyCalories();
    const protein = Math.round(AppState.userData.weight * 1.6);
    const fats = Math.round((calories * 0.25) / 9);
    const carbs = Math.round((calories - protein * 4 - fats * 9) / 4);

    // Update values
    elements.dailyCalories.textContent = calories;
    elements.proteinValue.textContent = `${protein}g`;
    elements.carbsValue.textContent = `${carbs}g`;
    elements.fatsValue.textContent = `${fats}g`;

    // Update macro bars
    const totalMacroGrams = protein + carbs + fats;
    document.querySelector('.macro-bar.protein .macro-fill').style.width = `${(protein / totalMacroGrams) * 100}%`;
    document.querySelector('.macro-bar.carbs .macro-fill').style.width = `${(carbs / totalMacroGrams) * 100}%`;
    document.querySelector('.macro-bar.fats .macro-fill').style.width = `${(fats / totalMacroGrams) * 100}%`;

    // Generate meals
    generateMeals();
}

function generateMeals() {
    const { healthGoals, dietaryRestrictions } = AppState.userData;

    // Determine diet type
    let dietType = 'regular';
    if (dietaryRestrictions.includes('keto')) {
        dietType = 'keto';
    } else if (dietaryRestrictions.includes('vegan')) {
        dietType = 'vegan';
    } else if (dietaryRestrictions.includes('vegetarian')) {
        dietType = 'vegetarian';
    }

    // Determine primary goal for meal plan
    let primaryGoal = 'balanced'; // Default to balanced/maintenance
    if (healthGoals.includes('gainMuscle')) {
        primaryGoal = 'gainMuscle';
    } else if (healthGoals.includes('loseWeight')) {
        primaryGoal = 'loseWeight';
    }

    const meals = getMealPlan(primaryGoal, dietType);

    if (!meals) {
        // Fallback if specific combo missing
        console.warn(`No meal plan found for ${primaryGoal} + ${dietType}, falling back to regular`);
        const fallbackMeals = getMealPlan(primaryGoal, 'regular') || getMealPlan('loseWeight', 'regular');
        renderMeals(fallbackMeals);
        return;
    }

    renderMeals(meals);
}

function renderMeals(meals) {
    elements.mealsGrid.innerHTML = meals.map(meal => `
        <div class="meal-card">
            <div class="meal-header">
                <span class="meal-icon">${meal.icon}</span>
                <div>
                    <div class="meal-title">${meal.title}</div>
                    <div class="meal-time">${meal.time}</div>
                </div>
            </div>
            <ul class="meal-items">
                ${meal.items.map(item => `
                    <li>
                        <span>${item.name}</span>
                        <span class="meal-item-calories">${item.calories} cal</span>
                    </li>
                `).join('')}
            </ul>
        </div>
    `).join('');
}

function getMealPlan(goal, dietType) {
    // Base meal plans
    const mealPlans = {
        loseWeight: {
            regular: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Scrambled Eggs (2) w/ Spinach', calories: 180 },
                        { name: 'Whole Wheat Toast (1 slice)', calories: 80 },
                        { name: 'Black Coffee', calories: 5 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Grilled Chicken Salad', calories: 350 },
                        { name: 'Olive Oil Vinaigrette', calories: 80 },
                        { name: 'Apple', calories: 95 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Baked Salmon (4oz)', calories: 280 },
                        { name: 'Steamed Broccoli', calories: 55 },
                        { name: 'Quinoa (1/2 cup)', calories: 110 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Greek Yogurt (Low Fat)', calories: 120 },
                        { name: 'Almonds (10)', calories: 70 }
                    ]
                }
            ],
            vegetarian: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Oatmeal w/ Berries', calories: 250 },
                        { name: 'Chia Seeds (1 tsp)', calories: 20 },
                        { name: 'Green Tea', calories: 0 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Lentil Soup', calories: 280 },
                        { name: 'Whole Grain Roll', calories: 100 },
                        { name: 'Mixed Green Salad', calories: 50 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Stir-fried Tofu & Veggies', calories: 300 },
                        { name: 'Brown Rice (1/2 cup)', calories: 110 },
                        { name: 'Sesame Seeds', calories: 30 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Carrot Sticks w/ Hummus', calories: 150 },
                        { name: 'Pear', calories: 100 }
                    ]
                }
            ],
            vegan: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Tofu Scramble w/ Veggies', calories: 220 },
                        { name: 'Avocado (1/4)', calories: 80 },
                        { name: 'Rye Toast', calories: 85 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Chickpea Salad Sandwich', calories: 350 },
                        { name: 'Side Salad', calories: 40 },
                        { name: 'Apple', calories: 95 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Lentil Bolognese w/ Zoodles', calories: 320 },
                        { name: 'Nutritional Yeast', calories: 40 },
                        { name: 'Steamed Asparagus', calories: 30 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Roasted Chickpeas', calories: 140 },
                        { name: 'Berries', calories: 60 }
                    ]
                }
            ],
            keto: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Bacon & Eggs (2)', calories: 350 },
                        { name: 'Avocado (1/2)', calories: 160 },
                        { name: 'Bulletproof Coffee', calories: 200 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Chicken Caesar Salad (No Croutons)', calories: 450 },
                        { name: 'Parmesan Cheese', calories: 110 },
                        { name: 'Olympia Olives', calories: 50 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Ribeye Steak (6oz)', calories: 480 },
                        { name: 'Asparagus w/ Butter', calories: 120 },
                        { name: 'Cauliflower Mash', calories: 100 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Macadamia Nuts', calories: 200 },
                        { name: 'String Cheese', calories: 80 }
                    ]
                }
            ]
        },
        gainMuscle: {
            regular: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Omelette (3 Eggs, Cheese)', calories: 450 },
                        { name: 'Oatmeal w/ Milk & PB', calories: 350 },
                        { name: 'Banana', calories: 105 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Grilled Chicken Breast (6oz)', calories: 280 },
                        { name: 'Basmati Rice (1.5 cups)', calories: 300 },
                        { name: 'Avocado', calories: 240 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Lean Beef Stir Fry', calories: 500 },
                        { name: 'Rice Noodles', calories: 350 },
                        { name: 'Mixed Veggies', calories: 80 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '💪',
                    time: 'Pre/Post Workout',
                    items: [
                        { name: 'Protein Shake (2 scoops)', calories: 240 },
                        { name: 'Greek Yogurt w/ Honey', calories: 200 }
                    ]
                }
            ],
            vegetarian: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Greek Yogurt Parfait', calories: 350 },
                        { name: 'Scrambled Eggs (3)', calories: 240 },
                        { name: 'Whole Grain Toast (2)', calories: 160 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Quinoa & Black Bean Bowl', calories: 500 },
                        { name: 'Cheese Quesadilla', calories: 320 },
                        { name: 'Guacamole', calories: 150 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Paneer Butter Masala', calories: 450 },
                        { name: 'Naan Bread', calories: 280 },
                        { name: 'Lentil Dal', calories: 220 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '💪',
                    time: 'Anytime',
                    items: [
                        { name: 'Cottage Cheese Bowl', calories: 200 },
                        { name: 'Whey Protein Shake', calories: 120 }
                    ]
                }
            ],
            vegan: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Chickpea Flour Omelette', calories: 300 },
                        { name: 'Avocado Toast (2)', calories: 400 },
                        { name: 'Soy Milk Latte', calories: 120 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Tempeh Stir-fry', calories: 400 },
                        { name: 'Brown Rice (1.5 cups)', calories: 330 },
                        { name: 'Peanut Sauce', calories: 150 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Lentil Shepherds Pie', calories: 450 },
                        { name: 'Sweet Potato Mash', calories: 200 },
                        { name: 'Green Peas', calories: 100 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '💪',
                    time: 'Anytime',
                    items: [
                        { name: 'Vegan Protocol Shake', calories: 250 },
                        { name: 'Mixed Nuts', calories: 200 }
                    ]
                }
            ],
            keto: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Steak & Eggs', calories: 600 },
                        { name: 'Avocado', calories: 240 },
                        { name: 'Cheese slices', calories: 120 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Cobb Salad (Double Bacon)', calories: 700 },
                        { name: 'Blue Cheese Dressing', calories: 200 },
                        { name: 'Hard Boiled Egg', calories: 70 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Salmon w/ Butter Sauce', calories: 550 },
                        { name: 'Asparagus w/ Bacon', calories: 200 },
                        { name: 'Macadamia Nuts', calories: 200 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '💪',
                    time: 'Anytime',
                    items: [
                        { name: 'Beef Jerky (Sugar Free)', calories: 150 },
                        { name: 'Cheese Strings (2)', calories: 160 }
                    ]
                }
            ]
        },
        balanced: {
            regular: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Yogurt with Granola', calories: 300 },
                        { name: 'Banana', calories: 105 },
                        { name: 'Coffee', calories: 5 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Turkey Sandwich', calories: 400 },
                        { name: 'Side Salad', calories: 50 },
                        { name: 'Chips (Small)', calories: 150 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Spaghetti Bolognese', calories: 550 },
                        { name: 'Garlic Bread (1)', calories: 150 },
                        { name: 'Green Salad', calories: 40 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Apple', calories: 95 },
                        { name: 'Cookie', calories: 120 }
                    ]
                }
            ],
            vegetarian: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Veggie Omelette', calories: 280 },
                        { name: 'Toast with Jam', calories: 150 },
                        { name: 'Orange Juice', calories: 110 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Caprese Sandwich', calories: 450 },
                        { name: 'Fruit Salad', calories: 120 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Vegetable Curry', calories: 350 },
                        { name: 'Rice', calories: 200 },
                        { name: 'Samosa (1)', calories: 150 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Yogurt', calories: 120 },
                        { name: 'Nuts', calories: 100 }
                    ]
                }
            ],
            vegan: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Smoothie Bowl', calories: 350 },
                        { name: 'Chia Seeds', calories: 50 },
                        { name: 'Toast w/ PB', calories: 250 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Falafel Wrap', calories: 500 },
                        { name: 'Tahini Sauce', calories: 100 },
                        { name: 'Pickles', calories: 20 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Mushroom Risotto (Vegan)', calories: 450 },
                        { name: 'Roasted Brussels Sprouts', calories: 80 },
                        { name: 'White Wine (Glass)', calories: 120 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Hummus & Pretzels', calories: 200 },
                        { name: 'Dark Chocolate', calories: 100 }
                    ]
                }
            ],
            keto: [
                {
                    title: 'Breakfast',
                    icon: '🌅',
                    time: '7:00 - 8:00 AM',
                    items: [
                        { name: 'Egg Muffins (3)', calories: 350 },
                        { name: 'Sausage Links (2)', calories: 200 },
                        { name: 'Coffee w/ Cream', calories: 50 }
                    ]
                },
                {
                    title: 'Lunch',
                    icon: '☀️',
                    time: '12:00 - 1:00 PM',
                    items: [
                        { name: 'Tuna Salad Lettuce Wraps', calories: 300 },
                        { name: 'Mayo & Celery', calories: 100 },
                        { name: 'Cheese Cubes', calories: 150 }
                    ]
                },
                {
                    title: 'Dinner',
                    icon: '🌙',
                    time: '6:00 - 7:00 PM',
                    items: [
                        { name: 'Zucchini Noodles w/ Pesto', calories: 350 },
                        { name: 'Grilled Chicken', calories: 200 },
                        { name: 'Pine Nuts', calories: 100 }
                    ]
                },
                {
                    title: 'Snacks',
                    icon: '🍎',
                    time: 'Anytime',
                    items: [
                        { name: 'Pork Rinds', calories: 150 },
                        { name: 'Almond Butter', calories: 100 }
                    ]
                }
            ]
        }
    };

    return mealPlans[goal]?.[dietType];
}

// ========================================
// Navigation
// ========================================
function initNavigation() {
    // Scroll effect
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            elements.navbar.classList.add('scrolled');
        } else {
            elements.navbar.classList.remove('scrolled');
        }
    });

    // Mobile menu toggle
    elements.mobileMenuBtn.addEventListener('click', () => {
        elements.mobileMenuBtn.classList.toggle('active');
        elements.navLinks.classList.toggle('active');
    });

    // Close mobile menu on link click
    elements.navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            elements.mobileMenuBtn.classList.remove('active');
            elements.navLinks.classList.remove('active');
        });
    });
}

// ========================================
// Event Listeners
// ========================================
function initEventListeners() {
    // Chat
    elements.chatSendBtn.addEventListener('click', () => {
        handleUserInput(elements.chatInput.value);
    });

    elements.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleUserInput(elements.chatInput.value);
        }
    });

    elements.quickActionBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            handleQuickAction(btn.dataset.message);
        });
    });

    // BMI
    elements.calculateBmiBtn.addEventListener('click', calculateAndDisplayBMI);

    // Tasks
    elements.addTaskBtn.addEventListener('click', addTask);
    elements.taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    elements.tasksList.addEventListener('click', (e) => {
        const checkbox = e.target.closest('.task-checkbox');
        const deleteBtn = e.target.closest('.task-action-btn.delete');

        if (checkbox) {
            toggleTask(checkbox.dataset.id);
        } else if (deleteBtn) {
            deleteTask(deleteBtn.dataset.id);
        }
    });

    // User Profile Dropdown
    const userAvatarBtn = document.getElementById('userAvatarBtn');
    const userProfile = document.getElementById('userProfile');
    const logoutBtn = document.getElementById('logoutBtn');

    if (userAvatarBtn && userProfile) {
        userAvatarBtn.addEventListener('click', () => {
            userProfile.classList.toggle('open');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!userProfile.contains(e.target)) {
                userProfile.classList.remove('open');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            handleLogout();
        });
    }
}

// ========================================
// Authentication Integration
// ========================================
function initAuthUI() {
    const isLoggedIn = typeof checkAuth === 'function' && checkAuth();

    if (isLoggedIn) {
        document.body.classList.add('logged-in');
        const session = getSession();

        if (session) {
            // Update user name displays
            const userNameEl = document.getElementById('userName');
            const userAvatarEl = document.getElementById('userAvatar');
            const dashboardUserName = document.getElementById('dashboardUserName');

            if (userNameEl) userNameEl.textContent = session.name.split(' ')[0];
            if (userAvatarEl) userAvatarEl.textContent = session.name.charAt(0).toUpperCase();
            if (dashboardUserName) dashboardUserName.textContent = session.name.split(' ')[0];

            // Load user data
            loadUserData();
        }
    } else {
        document.body.classList.remove('logged-in');
    }
}

function loadUserData() {
    if (typeof getUserHealthData === 'function') {
        const healthData = getUserHealthData();
        if (healthData && healthData.age) {
            // Restore user data to app state
            AppState.userData = {
                name: healthData.name || '',
                age: healthData.age,
                weight: healthData.weight,
                height: healthData.height,
                activityLevel: healthData.activityLevel || '',
                healthGoals: healthData.healthGoals || [],
                dietaryRestrictions: healthData.dietaryRestrictions || []
            };

            AppState.dietPlanGenerated = healthData.dietPlanGenerated || false;

            // Update dashboard
            updateDashboard();

            // If diet plan was generated, unlock it
            if (AppState.dietPlanGenerated) {
                unlockDietPlan();
            }
        }
    }

    // Load tasks
    if (typeof getUserTasks === 'function') {
        const tasks = getUserTasks();
        if (tasks && tasks.length > 0) {
            AppState.tasks = tasks;
            renderTasks();
        }
    }
}

function updateDashboard() {
    const userData = AppState.userData;

    // Update BMI on dashboard
    if (userData.weight && userData.height) {
        const bmi = calculateBMI(userData.weight, userData.height);
        const category = getBMICategory(bmi);

        const dashboardBmi = document.getElementById('dashboardBmi');
        const dashboardBmiCategory = document.getElementById('dashboardBmiCategory');

        if (dashboardBmi) dashboardBmi.textContent = bmi.toFixed(1);
        if (dashboardBmiCategory) dashboardBmiCategory.textContent = category.label;
    }

    // Update tasks completed
    const dashboardTasksCompleted = document.getElementById('dashboardTasksCompleted');
    if (dashboardTasksCompleted) {
        dashboardTasksCompleted.textContent = AppState.tasks.filter(t => t.completed).length;
    }

    // Update calories
    if (userData.weight && userData.height && userData.age) {
        const calories = calculateDailyCalories();
        const dashboardCalories = document.getElementById('dashboardCalories');
        if (dashboardCalories) dashboardCalories.textContent = calories + ' kcal';
    }

    // Random motivational quote
    const quotes = [
        "\"The only bad workout is the one that didn't happen.\"",
        "\"Take care of your body. It's the only place you have to live.\"",
        "\"Your body can do it. It's your mind you need to convince.\"",
        "\"Health is not about the weight you lose, but the life you gain.\"",
        "\"Small progress is still progress.\"",
        "\"You don't have to be perfect, you just have to be better than yesterday.\""
    ];
    const quoteEl = document.getElementById('motivationalQuote');
    if (quoteEl) {
        quoteEl.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    }
}

function saveHealthDataToProfile() {
    if (typeof saveUserHealthData === 'function') {
        const healthData = {
            ...AppState.userData,
            dietPlanGenerated: AppState.dietPlanGenerated
        };
        saveUserHealthData(healthData);
    }
}

function saveTasksToProfile() {
    if (typeof saveUserTasks === 'function') {
        saveUserTasks(AppState.tasks);
    }
}

function handleLogout() {
    if (typeof clearSession === 'function') {
        clearSession();
    }
    showToast('Logged out successfully!', 'success');
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 1000);
}

// Override renderTasks to also save to profile
const originalRenderTasks = renderTasks;
renderTasks = function () {
    originalRenderTasks();
    saveTasksToProfile();
};

// Override generateHealthPlan to also save to profile
const originalGenerateHealthPlan = generateHealthPlan;
generateHealthPlan = async function () {
    await originalGenerateHealthPlan();
    saveHealthDataToProfile();
    updateDashboard();
};

// ========================================
// Initialization
// ========================================
function init() {
    initNavigation();
    initEventListeners();
    initAuthUI();
    renderTasks();

    // Start chat with welcome message after a delay
    setTimeout(() => {
        // Only initiate if not already has health data
        if (!AppState.userData.age) {
            initiateChat();
        }
    }, 1000);

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        // Wait a bit before requesting permission
        setTimeout(() => {
            Notification.requestPermission();
        }, 5000);
    }
}

// Start the app
document.addEventListener('DOMContentLoaded', init);

