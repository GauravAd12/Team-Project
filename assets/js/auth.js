// ============================================
// AUTHENTICATION JAVASCRIPT
// Common authentication functions
// ============================================

// Global auth state
let authState = {
    loggedIn: false,
    userType: null,
    user: null
};

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
});

// Check authentication status
async function checkAuthStatus() {
    try {
        const response = await fetch('api/auth/check_session.php');
        const data = await response.json();
        
        authState.loggedIn = data.logged_in;
        authState.userType = data.user_type;
        authState.user = data.user;
        
        // Update UI based on auth status
        updateAuthUI();
        
        return authState;
    } catch (error) {
        console.error('Auth check failed:', error);
        return { loggedIn: false };
    }
}

// Update UI based on authentication status
function updateAuthUI() {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    
    if (authState.loggedIn) {
        // Remove existing auth links
        const existingLinks = nav.querySelectorAll('.auth-link');
        existingLinks.forEach(link => link.remove());
        
        // Add logged-in user menu
        const userMenu = document.createElement('div');
        userMenu.className = 'user-menu';
        userMenu.innerHTML = `
            <div class="user-dropdown">
                <button class="user-btn">
                    👤 ${authState.user?.name || 'Account'}
                    <span class="dropdown-arrow">▼</span>
                </button>
                <div class="dropdown-content">
                    <a href="pages/cart.html">My Cart</a>
                    <hr>
                    <a href="#" onclick="logout()">Logout</a>
                </div>
            </div>
        `;
        nav.appendChild(userMenu);
        
        // Add dropdown styles
        addDropdownStyles();
        
    } else {
        // Show login/register links
        const loginLink = document.createElement('a');
        loginLink.href = 'pages/customer/login.html';
        loginLink.textContent = 'Login';
        loginLink.className = 'auth-link';
        
        const registerLink = document.createElement('a');
        registerLink.href = 'pages/customer/register.html';
        registerLink.textContent = 'Register';
        registerLink.className = 'auth-link';
        
        nav.appendChild(loginLink);
        nav.appendChild(registerLink);
    }
}

// Add dropdown menu styles
function addDropdownStyles() {
    if (document.getElementById('dropdown-styles')) return;
    
    const styles = document.createElement('style');
    styles.id = 'dropdown-styles';
    styles.textContent = `
        .user-menu {
            position: relative;
            display: inline-block;
        }
        
        .user-btn {
            background: none;
            border: none;
            cursor: pointer;
            padding: 8px 12px;
            font-size: 1rem;
            font-family: inherit;
            display: flex;
            align-items: center;
            gap: 5px;
            color: var(--text-dark);
        }
        
        .dropdown-content {
            display: none;
            position: absolute;
            right: 0;
            background: white;
            min-width: 200px;
            box-shadow: var(--shadow);
            border-radius: 8px;
            z-index: 1000;
            margin-top: 10px;
        }
        
        .user-menu:hover .dropdown-content {
            display: block;
        }
        
        .dropdown-content a {
            display: block;
            padding: 10px 15px;
            color: var(--text-dark);
            text-decoration: none;
        }
        
        .dropdown-content a:hover {
            background: #f5f5f5;
        }
        
        .dropdown-content hr {
            margin: 5px 0;
            border: none;
            border-top: 1px solid var(--border-color);
        }
    `;
    document.head.appendChild(styles);
}

// Logout function
async function logout() {
    const endpoint = authState.userType === 'trader' 
        ? 'api/auth/trader_logout.php'
        : 'api/auth/customer_logout.php';
    
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Clear local storage
            localStorage.removeItem('customer_id');
            localStorage.removeItem('customer_name');
            localStorage.removeItem('customer_email');
            localStorage.removeItem('trader_id');
            localStorage.removeItem('trader_name');
            
            // Redirect to home
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Logout failed:', error);
    }
}

// Require authentication for protected pages
function requireAuth(redirectUrl = 'pages/customer/login.html') {
    if (!authState.loggedIn) {
        window.location.href = redirectUrl;
        return false;
    }
    return true;
}

// Require specific user type
function requireUserType(userType, redirectUrl = null) {
    if (!authState.loggedIn) {
        window.location.href = redirectUrl || 'pages/customer/login.html';
        return false;
    }
    
    if (authState.userType !== userType) {
        window.location.href = 'pages/customer/login.html';
        return false;
    }
    
    return true;
}

// Validate form inputs
function validateEmail(email) {
    const re = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    return re.test(email);
}

function validatePassword(password) {
    return password.length >= 6;
}

function validatePhone(phone) {
    const re = /^[0-9\-\+\(\)\s]{10,15}$/;
    return re.test(phone);
}

// Show validation error
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.classList.add('error');
        const errorSpan = document.getElementById(`${fieldId}-error`);
        if (errorSpan) {
            errorSpan.textContent = message;
            errorSpan.style.display = 'block';
        } else {
            const error = document.createElement('small');
            error.id = `${fieldId}-error`;
            error.className = 'error-message';
            error.style.color = 'var(--error-color)';
            error.textContent = message;
            field.parentNode.appendChild(error);
        }
    }
}

// Clear field errors
function clearFieldErrors() {
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
}

// Export functions for global use
window.auth = {
    checkStatus: checkAuthStatus,
    logout: logout,
    requireAuth: requireAuth,
    requireUserType: requireUserType,
    validateEmail: validateEmail,
    validatePassword: validatePassword,
    validatePhone: validatePhone
};