/* ========================================
   HealthApp - Authentication Module
   ======================================== */

// ========================================
// Auth State
// ========================================
const AuthState = {
    currentUser: null,
    isLoggedIn: false
};

// ========================================
// Utility Functions
// ========================================
function generateUserId() {
    return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function hashPassword(password) {
    // Simple hash for demo (in production, use bcrypt/server-side hashing)
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return 'hash_' + Math.abs(hash).toString(16);
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function getPasswordStrength(password) {
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 10) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;
    return Math.min(strength, 4);
}

// ========================================
// User Database (localStorage)
// ========================================
function getUsers() {
    const users = localStorage.getItem('healthapp_users');
    return users ? JSON.parse(users) : {};
}

function saveUsers(users) {
    localStorage.setItem('healthapp_users', JSON.stringify(users));
}

function getUserByEmail(email) {
    const users = getUsers();
    return Object.values(users).find(u => u.email.toLowerCase() === email.toLowerCase());
}

// ========================================
// Session Management
// ========================================
function setSession(user, remember = false) {
    const sessionData = {
        id: user.id,
        email: user.email,
        name: user.name,
        timestamp: Date.now()
    };

    if (remember) {
        localStorage.setItem('healthapp_session', JSON.stringify(sessionData));
    } else {
        sessionStorage.setItem('healthapp_session', JSON.stringify(sessionData));
    }

    AuthState.currentUser = user;
    AuthState.isLoggedIn = true;
}

function getSession() {
    let session = sessionStorage.getItem('healthapp_session');
    if (!session) {
        session = localStorage.getItem('healthapp_session');
    }
    return session ? JSON.parse(session) : null;
}

function clearSession() {
    sessionStorage.removeItem('healthapp_session');
    localStorage.removeItem('healthapp_session');
    AuthState.currentUser = null;
    AuthState.isLoggedIn = false;
}

function checkAuth() {
    const session = getSession();
    if (session) {
        const users = getUsers();
        const user = users[session.id];
        if (user) {
            AuthState.currentUser = user;
            AuthState.isLoggedIn = true;
            return true;
        }
    }
    return false;
}

// ========================================
// Registration
// ========================================
function registerUser(name, email, password) {
    const users = getUsers();

    // Check if email already exists
    if (getUserByEmail(email)) {
        return { success: false, error: 'Email already registered. Please login instead.' };
    }

    const userId = generateUserId();
    const newUser = {
        id: userId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashPassword(password),
        createdAt: new Date().toISOString(),
        healthData: {
            age: null,
            weight: null,
            height: null,
            bmi: null,
            activityLevel: '',
            healthGoals: [],
            dietaryRestrictions: [],
            dietPlanGenerated: false
        },
        tasks: [],
        stats: {
            tasksCompleted: 0,
            daysActive: 1,
            lastLogin: new Date().toISOString()
        }
    };

    users[userId] = newUser;
    saveUsers(users);

    return { success: true, user: newUser };
}

// ========================================
// Login
// ========================================
function loginUser(email, password, remember = false) {
    const user = getUserByEmail(email);

    if (!user) {
        return { success: false, error: 'No account found with this email.' };
    }

    if (user.password !== hashPassword(password)) {
        return { success: false, error: 'Incorrect password. Please try again.' };
    }

    // Update last login
    const users = getUsers();
    users[user.id].stats.lastLogin = new Date().toISOString();
    saveUsers(users);

    setSession(user, remember);

    return { success: true, user };
}

// ========================================
// Guest Login
// ========================================
function loginAsGuest() {
    const guestId = 'guest_' + Date.now().toString(36);
    const guestUser = {
        id: guestId,
        name: 'Guest User',
        email: 'guest@healthapp.com',
        isGuest: true,
        createdAt: new Date().toISOString(),
        healthData: {
            age: null,
            weight: null,
            height: null,
            bmi: null,
            activityLevel: '',
            healthGoals: [],
            dietaryRestrictions: [],
            dietPlanGenerated: false
        },
        tasks: [],
        stats: {
            tasksCompleted: 0,
            daysActive: 1,
            lastLogin: new Date().toISOString()
        }
    };

    // Save guest to session only (not localStorage)
    sessionStorage.setItem('healthapp_session', JSON.stringify({
        id: guestId,
        email: guestUser.email,
        name: guestUser.name,
        isGuest: true,
        timestamp: Date.now()
    }));

    // Also save guest user data to session storage
    sessionStorage.setItem('healthapp_guest_data', JSON.stringify(guestUser));

    AuthState.currentUser = guestUser;
    AuthState.isLoggedIn = true;

    return { success: true, user: guestUser };
}

// ========================================
// Save User Health Data
// ========================================
function saveUserHealthData(healthData) {
    const session = getSession();
    if (!session) return false;

    if (session.isGuest) {
        // For guest, save to session storage
        const guestData = JSON.parse(sessionStorage.getItem('healthapp_guest_data') || '{}');
        guestData.healthData = { ...guestData.healthData, ...healthData };
        sessionStorage.setItem('healthapp_guest_data', JSON.stringify(guestData));
    } else {
        // For registered users, save to localStorage
        const users = getUsers();
        if (users[session.id]) {
            users[session.id].healthData = { ...users[session.id].healthData, ...healthData };
            saveUsers(users);
        }
    }

    return true;
}

function getUserHealthData() {
    const session = getSession();
    if (!session) return null;

    if (session.isGuest) {
        const guestData = JSON.parse(sessionStorage.getItem('healthapp_guest_data') || '{}');
        return guestData.healthData || null;
    } else {
        const users = getUsers();
        return users[session.id]?.healthData || null;
    }
}

// ========================================
// Save User Tasks
// ========================================
function saveUserTasks(tasks) {
    const session = getSession();
    if (!session) return false;

    if (session.isGuest) {
        const guestData = JSON.parse(sessionStorage.getItem('healthapp_guest_data') || '{}');
        guestData.tasks = tasks;
        sessionStorage.setItem('healthapp_guest_data', JSON.stringify(guestData));
    } else {
        const users = getUsers();
        if (users[session.id]) {
            users[session.id].tasks = tasks;
            users[session.id].stats.tasksCompleted = tasks.filter(t => t.completed).length;
            saveUsers(users);
        }
    }

    return true;
}

function getUserTasks() {
    const session = getSession();
    if (!session) return [];

    if (session.isGuest) {
        const guestData = JSON.parse(sessionStorage.getItem('healthapp_guest_data') || '{}');
        return guestData.tasks || [];
    } else {
        const users = getUsers();
        return users[session.id]?.tasks || [];
    }
}

// ========================================
// UI Helpers
// ========================================
function showFormError(elementId, message) {
    const errorEl = document.getElementById(elementId);
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('visible');
    }
}

function clearFormError(elementId) {
    const errorEl = document.getElementById(elementId);
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
    }
}

function showFormMessage(message, isError = false) {
    const messageEl = document.getElementById('formMessage');
    if (messageEl) {
        messageEl.textContent = message;
        messageEl.className = 'form-message ' + (isError ? 'error' : 'success');
    }
}

function updatePasswordStrength(password) {
    const strengthEl = document.getElementById('passwordStrength');
    if (!strengthEl) return;

    const strength = getPasswordStrength(password);
    const fill = strengthEl.querySelector('.strength-fill');
    const text = strengthEl.querySelector('.strength-text');

    const levels = ['Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['#ef4444', '#eab308', '#22c55e', '#14b8a6'];

    if (fill) {
        fill.style.width = (strength * 25) + '%';
        fill.style.background = colors[strength - 1] || colors[0];
    }
    if (text) {
        text.textContent = strength > 0 ? levels[strength - 1] : 'Password strength';
    }
}

// ========================================
// Page-Specific Initialization
// ========================================
function initLoginPage() {
    const form = document.getElementById('loginForm');
    const togglePassword = document.getElementById('togglePassword');
    const guestLoginBtn = document.getElementById('guestLogin');

    if (togglePassword) {
        togglePassword.addEventListener('click', () => {
            const passwordInput = document.getElementById('password');
            const icon = togglePassword.querySelector('.eye-icon');
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.textContent = '🙈';
            } else {
                passwordInput.type = 'password';
                icon.textContent = '👁️';
            }
        });
    }

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const remember = document.getElementById('rememberMe')?.checked || false;

            // Clear previous errors
            clearFormError('emailError');
            clearFormError('passwordError');

            // Validate
            if (!validateEmail(email)) {
                showFormError('emailError', 'Please enter a valid email address');
                return;
            }

            if (password.length < 6) {
                showFormError('passwordError', 'Password must be at least 6 characters');
                return;
            }

            // Attempt login
            const result = loginUser(email, password, remember);

            if (result.success) {
                showFormMessage('Login successful! Redirecting...');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
            } else {
                showFormMessage(result.error, true);
            }
        });
    }

    if (guestLoginBtn) {
        guestLoginBtn.addEventListener('click', () => {
            const result = loginAsGuest();
            if (result.success) {
                showFormMessage('Welcome, Guest! Redirecting...');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 800);
            }
        });
    }
}

function initSignupPage() {
    const form = document.getElementById('signupForm');
    const togglePassword = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');

    if (togglePassword) {
        togglePassword.addEventListener('click', () => {
            const icon = togglePassword.querySelector('.eye-icon');
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.textContent = '🙈';
            } else {
                passwordInput.type = 'password';
                icon.textContent = '👁️';
            }
        });
    }

    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            updatePasswordStrength(passwordInput.value);
        });
    }

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const fullName = document.getElementById('fullName').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const agreeTerms = document.getElementById('agreeTerms')?.checked;

            // Clear previous errors
            clearFormError('fullNameError');
            clearFormError('emailError');
            clearFormError('passwordError');
            clearFormError('confirmPasswordError');

            // Validate
            if (fullName.trim().length < 2) {
                showFormError('fullNameError', 'Please enter your full name');
                return;
            }

            if (!validateEmail(email)) {
                showFormError('emailError', 'Please enter a valid email address');
                return;
            }

            if (password.length < 6) {
                showFormError('passwordError', 'Password must be at least 6 characters');
                return;
            }

            if (password !== confirmPassword) {
                showFormError('confirmPasswordError', 'Passwords do not match');
                return;
            }

            if (!agreeTerms) {
                showFormMessage('Please agree to the Terms of Service', true);
                return;
            }

            // Attempt registration
            const result = registerUser(fullName, email, password);

            if (result.success) {
                // Auto-login after registration
                setSession(result.user, false);
                showFormMessage('Account created successfully! Redirecting...');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
            } else {
                showFormMessage(result.error, true);
            }
        });
    }
}

// ========================================
// Auto-redirect if already logged in
// ========================================
function redirectIfLoggedIn() {
    if (checkAuth()) {
        window.location.href = 'index.html';
    }
}

// ========================================
// Initialize Auth Pages
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    // Check which page we're on
    const isLoginPage = document.getElementById('loginForm');
    const isSignupPage = document.getElementById('signupForm');

    // Redirect to main app if already logged in
    if (isLoginPage || isSignupPage) {
        redirectIfLoggedIn();
    }

    if (isLoginPage) {
        initLoginPage();
    } else if (isSignupPage) {
        initSignupPage();
    }
});

// Export for use in main app
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        checkAuth,
        getSession,
        clearSession,
        saveUserHealthData,
        getUserHealthData,
        saveUserTasks,
        getUserTasks
    };
}
