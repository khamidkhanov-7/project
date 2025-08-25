// Login page functionality
class LoginPage {
    constructor() {
        this.init();
    }

    init() {
        // Redirect if already authenticated
        if (window.authManager.isAuthenticated()) {
            window.location.href = '/';
            return;
        }

        this.setupEventListeners();
    }

    setupEventListeners() {
        const form = document.getElementById('login-form');
        if (form) {
            form.addEventListener('submit', (e) => this.handleLogin(e));
        }
    }

    async handleLogin(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);
        const messageElement = document.getElementById('login-message');
        const removeLoading = addFormLoading(form, form.querySelector('button[type="submit"]'));

        try {
            const response = await fetch('/api/token/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: formData.get('username'),
                    password: formData.get('password')
                })
            });

            const data = await Utils.handleResponse(response);

            // Store tokens and user info
            localStorage.setItem('access_token', data.access);
            localStorage.setItem('refresh_token', data.refresh);
            localStorage.setItem('username', formData.get('username'));

            Utils.showMessage(messageElement, 'Login successful! Redirecting...', 'success');

            // Redirect after short delay
            setTimeout(() => {
                window.location.href = '/';
            }, 1500);

        } catch (error) {
            console.error('Login error:', error);
            Utils.showMessage(messageElement, 'Invalid username or password. Please try again.', 'error');
        } finally {
            removeLoading();
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LoginPage();
});