// Register page functionality
class RegisterPage {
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
        const form = document.getElementById('register-form');
        if (form) {
            form.addEventListener('submit', (e) => this.handleRegister(e));
        }
    }

    async handleRegister(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);
        const messageElement = document.getElementById('register-message');

        // Client-side validation
        if (formData.get('password') !== formData.get('password_confirm')) {
            Utils.showMessage(messageElement, 'Passwords do not match.', 'error');
            return;
        }

        const removeLoading = addFormLoading(form, form.querySelector('button[type="submit"]'));

        try {
            const response = await fetch('/api/questions/register/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: formData.get('username'),
                    email: formData.get('email'),
                    password: formData.get('password'),
                    password_confirm: formData.get('password_confirm')
                })
            });

            const data = await Utils.handleResponse(response);

            Utils.showMessage(messageElement, 'Registration successful! Please login with your new account.', 'success');

            // Clear form and redirect to login after delay
            form.reset();
            setTimeout(() => {
                window.location.href = '/login/';
            }, 2000);

        } catch (error) {
            console.error('Registration error:', error);
            let errorMessage = 'Registration failed. Please try again.';
            
            if (error.message.includes('username')) {
                errorMessage = 'Username already exists. Please choose a different one.';
            } else if (error.message.includes('email')) {
                errorMessage = 'Email already registered. Please use a different email.';
            }
            
            Utils.showMessage(messageElement, errorMessage, 'error');
        } finally {
            removeLoading();
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new RegisterPage();
});