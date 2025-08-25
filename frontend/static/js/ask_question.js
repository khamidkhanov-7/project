// Ask question page functionality
class AskQuestionPage {
    constructor() {
        this.init();
    }

    init() {
        this.checkAuthentication();
        this.setupEventListeners();
    }

    checkAuthentication() {
        if (!window.authManager.isAuthenticated()) {
            window.location.href = '/login/';
        }
    }

    setupEventListeners() {
        const form = document.getElementById('question-form');
        if (form) {
            form.addEventListener('submit', (e) => this.submitQuestion(e));
        }

        // Auto-resize textarea
        const textarea = document.getElementById('body');
        if (textarea) {
            textarea.addEventListener('input', this.autoResize);
        }
    }

    autoResize(e) {
        e.target.style.height = 'auto';
        e.target.style.height = e.target.scrollHeight + 'px';
    }

    async submitQuestion(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);
        const messageElement = document.getElementById('form-message');
        const removeLoading = addFormLoading(form, form.querySelector('button[type="submit"]'));

        try {
            const response = await window.authManager.makeAuthenticatedRequest('/api/questions/', {
                method: 'POST',
                body: JSON.stringify({
                    title: formData.get('title'),
                    body: formData.get('body')
                })
            });

            const data = await Utils.handleResponse(response);
            
            Utils.showMessage(messageElement, 'Question posted successfully! Redirecting...', 'success');
            
            // Redirect to the new question after a short delay
            setTimeout(() => {
                window.location.href = `/question/${data.id}/`;
            }, 1500);

        } catch (error) {
            console.error('Error posting question:', error);
            Utils.showMessage(messageElement, error.message || 'Failed to post question. Please try again.', 'error');
        } finally {
            removeLoading();
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AskQuestionPage();
});