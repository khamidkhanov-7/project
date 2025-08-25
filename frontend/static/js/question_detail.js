// Question detail page functionality
class QuestionDetailPage {
    constructor() {
        this.questionId = this.getQuestionId();
        this.question = null;
        this.answers = [];
        this.init();
    }

    getQuestionId() {
        const path = window.location.pathname;
        const match = path.match(/\/question\/(\d+)\//);
        return match ? parseInt(match[1]) : null;
    }

    init() {
        if (!this.questionId) {
            this.showError('Invalid question ID');
            return;
        }

        this.loadQuestion();
        this.setupEventListeners();
    }

    async loadQuestion() {
        try {
            const response = await fetch(`/api/questions/${this.questionId}/`);
            const data = await Utils.handleResponse(response);
            
            this.question = data;
            this.answers = data.answers || [];
            
            this.displayQuestion();
            this.displayAnswers();
            this.hideLoading();
        } catch (error) {
            console.error('Error loading question:', error);
            this.showError('Failed to load question. Please try again.');
        }
    }

    displayQuestion() {
        const container = document.getElementById('question-container');
        const canEdit = window.authManager.isAuthenticated() && 
                       this.question.author.username === localStorage.getItem('username');

        container.innerHTML = `
            <div class="bg-white rounded-lg shadow-lg p-8">
                <div class="flex justify-between items-start mb-6">
                    <div class="flex-1">
                        <h1 class="text-3xl font-bold text-gray-900 mb-4">${Utils.escapeHtml(this.question.title)}</h1>
                        <div class="flex items-center space-x-6 text-sm text-gray-500">
                            <span class="flex items-center">
                                <i class="fas fa-user mr-2"></i>
                                Asked by <strong class="ml-1">${Utils.escapeHtml(this.question.author.username)}</strong>
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-clock mr-2"></i>
                                ${Utils.formatDate(this.question.created_at)}
                            </span>
                            <span class="flex items-center">
                                <i class="fas fa-reply mr-2"></i>
                                ${this.question.answer_count} answers
                            </span>
                        </div>
                    </div>
                    ${canEdit ? '<button class="text-blue-600 hover:text-blue-800"><i class="fas fa-edit"></i></button>' : ''}
                </div>
                
                <div class="prose max-w-none">
                    <div class="text-gray-700 leading-relaxed whitespace-pre-wrap">${Utils.escapeHtml(this.question.body)}</div>
                </div>
            </div>
        `;
        
        container.classList.remove('hidden');
    }

    displayAnswers() {
        const section = document.getElementById('answers-section');
        const container = document.getElementById('answers-container');
        const countElement = document.getElementById('answer-count');
        
        countElement.textContent = this.answers.length;
        container.innerHTML = '';

        if (this.answers.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 bg-gray-50 rounded-lg">
                    <i class="fas fa-comments text-4xl text-gray-300 mb-3"></i>
                    <p class="text-gray-500">No answers yet. Be the first to help!</p>
                </div>
            `;
        } else {
            // Sort answers: accepted first, then by creation date
            const sortedAnswers = [...this.answers].sort((a, b) => {
                if (a.accepted && !b.accepted) return -1;
                if (!a.accepted && b.accepted) return 1;
                return new Date(b.created_at) - new Date(a.created_at);
            });

            sortedAnswers.forEach(answer => {
                container.appendChild(this.createAnswerCard(answer));
            });
        }

        // Show/hide answer form based on auth
        const answerFormSection = document.getElementById('answer-form-section');
        if (window.authManager.isAuthenticated()) {
            answerFormSection.classList.remove('hidden');
        } else {
            answerFormSection.innerHTML = `
                <div class="text-center py-8 bg-gray-50 rounded-lg">
                    <p class="text-gray-600 mb-4">You must be logged in to answer questions.</p>
                    <a href="/login/" class="bg-primary text-white px-6 py-3 rounded-lg hover:bg-secondary transition-colors duration-200">
                        Login to Answer
                    </a>
                </div>
            `;
        }

        section.classList.remove('hidden');
    }

    createAnswerCard(answer) {
        const card = document.createElement('div');
        const isAccepted = answer.accepted;
        const canAccept = answer.can_accept;
        const isLiked = answer.liked_by_user;
        
        card.className = `answer-card bg-white rounded-lg shadow-md p-6 ${isAccepted ? 'answer-accepted border-l-4 border-success' : ''}`;
        
        const acceptButton = canAccept ? `
            <button onclick="questionDetail.acceptAnswer(${answer.id})" 
                class="accept-btn flex items-center px-3 py-1 rounded-full text-sm font-medium transition-all duration-200 ${
                    isAccepted ? 'bg-success text-white' : 'bg-gray-100 text-gray-600 hover:bg-success hover:text-white'
                }">
                <i class="fas fa-check mr-1"></i>
                ${isAccepted ? 'Accepted' : 'Accept'}
            </button>
        ` : isAccepted ? `
            <span class="accept-badge flex items-center px-3 py-1 rounded-full text-sm font-medium bg-success text-white">
                <i class="fas fa-check mr-1"></i>Accepted Answer
            </span>
        ` : '';

        card.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div class="flex items-center space-x-4">
                    <div class="flex items-center space-x-2 text-sm text-gray-500">
                        <i class="fas fa-user"></i>
                        <span>${Utils.escapeHtml(answer.author.username)}</span>
                    </div>
                    <div class="flex items-center space-x-2 text-sm text-gray-500">
                        <i class="fas fa-clock"></i>
                        <span>${Utils.formatDate(answer.created_at)}</span>
                    </div>
                </div>
                ${acceptButton}
            </div>
            
            <div class="prose max-w-none mb-6">
                <div class="text-gray-700 leading-relaxed whitespace-pre-wrap">${Utils.escapeHtml(answer.body)}</div>
            </div>
            
            <div class="flex items-center justify-between border-t pt-4">
                <div class="flex items-center space-x-4">
                    <button onclick="questionDetail.toggleLike(${answer.id})" 
                        class="like-button flex items-center space-x-2 px-3 py-1 rounded-lg transition-all duration-200 ${
                            isLiked ? 'liked bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }">
                        <i class="fas fa-thumbs-up"></i>
                        <span class="like-count">${answer.like_count}</span>
                    </button>
                    <button onclick="questionDetail.toggleCommentForm(${answer.id})" 
                        class="flex items-center space-x-2 px-3 py-1 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors duration-200">
                        <i class="fas fa-comment"></i>
                        <span>Comment</span>
                    </button>
                </div>
            </div>
            
            <div id="comments-${answer.id}" class="mt-4">
                ${this.createCommentsSection(answer.comments, answer.id)}
            </div>
            
            <div id="comment-form-${answer.id}" class="comment-form mt-4">
                ${this.createCommentForm(answer.id)}
            </div>
        `;
        
        return card;
    }

    createCommentsSection(comments, answerId) {
        if (!comments || comments.length === 0) return '';
        
        return `
            <div class="space-y-2 pl-4 border-l-2 border-gray-200">
                ${comments.map(comment => `
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <div class="text-sm text-gray-700">${Utils.escapeHtml(comment.body)}</div>
                        <div class="text-xs text-gray-500 mt-1">
                            <i class="fas fa-user mr-1"></i>${Utils.escapeHtml(comment.author.username)}
                            <i class="fas fa-clock ml-2 mr-1"></i>${Utils.formatDate(comment.created_at)}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    createCommentForm(answerId) {
        if (!window.authManager.isAuthenticated()) return '';
        
        return `
            <form onsubmit="questionDetail.submitComment(event, ${answerId})" class="bg-gray-50 p-4 rounded-lg">
                <div class="mb-3">
                    <textarea name="body" rows="2" placeholder="Add a comment..." 
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"></textarea>
                </div>
                <div class="flex justify-end space-x-2">
                    <button type="button" onclick="questionDetail.toggleCommentForm(${answerId})" 
                        class="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                    <button type="submit" 
                        class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-secondary transition-colors duration-200">
                        Post Comment
                    </button>
                </div>
            </form>
        `;
    }

    setupEventListeners() {
        // Answer form submission
        const answerForm = document.getElementById('answer-form');
        if (answerForm) {
            answerForm.addEventListener('submit', (e) => this.submitAnswer(e));
        }
    }

    async submitAnswer(e) {
        e.preventDefault();
        
        if (!window.authManager.isAuthenticated()) {
            Utils.showMessage(document.getElementById('form-message'), 'Please login to post an answer.', 'error');
            return;
        }

        const form = e.target;
        const formData = new FormData(form);
        const removeLoading = addFormLoading(form, form.querySelector('button[type="submit"]'));

        try {
            const response = await window.authManager.makeAuthenticatedRequest(
                `/api/questions/${this.questionId}/answers/`,
                {
                    method: 'POST',
                    body: JSON.stringify({
                        body: formData.get('body')
                    })
                }
            );

            const data = await Utils.handleResponse(response);
            
            form.reset();
            this.loadQuestion(); // Reload to show new answer
            
            Utils.showMessage(document.getElementById('form-message'), 'Answer posted successfully!', 'success');
        } catch (error) {
            console.error('Error posting answer:', error);
            Utils.showMessage(document.getElementById('form-message'), 'Failed to post answer. Please try again.', 'error');
        } finally {
            removeLoading();
        }
    }

    async acceptAnswer(answerId) {
        if (!window.authManager.isAuthenticated()) return;

        try {
            const response = await window.authManager.makeAuthenticatedRequest(
                `/api/questions/answers/${answerId}/accept/`,
                { method: 'POST' }
            );

            await Utils.handleResponse(response);
            this.loadQuestion(); // Reload to update UI
        } catch (error) {
            console.error('Error accepting answer:', error);
        }
    }

    async toggleLike(answerId) {
        if (!window.authManager.isAuthenticated()) {
            window.location.href = '/login/';
            return;
        }

        try {
            const response = await window.authManager.makeAuthenticatedRequest(
                `/api/questions/answers/${answerId}/like/`,
                { method: 'POST' }
            );

            const data = await Utils.handleResponse(response);
            
            // Update UI immediately
            const likeButton = document.querySelector(`button[onclick="questionDetail.toggleLike(${answerId})"]`);
            const likeCountSpan = likeButton.querySelector('.like-count');
            
            likeCountSpan.textContent = data.like_count;
            
            if (data.liked) {
                likeButton.classList.add('liked', 'bg-primary', 'text-white');
                likeButton.classList.remove('bg-gray-100', 'text-gray-600');
            } else {
                likeButton.classList.remove('liked', 'bg-primary', 'text-white');
                likeButton.classList.add('bg-gray-100', 'text-gray-600');
            }
        } catch (error) {
            console.error('Error toggling like:', error);
        }
    }

    toggleCommentForm(answerId) {
        const form = document.getElementById(`comment-form-${answerId}`);
        form.classList.toggle('show');
    }

    async submitComment(e, answerId) {
        e.preventDefault();
        
        if (!window.authManager.isAuthenticated()) return;

        const form = e.target;
        const formData = new FormData(form);
        const removeLoading = addFormLoading(form, form.querySelector('button[type="submit"]'));

        try {
            const response = await window.authManager.makeAuthenticatedRequest(
                `/api/questions/answers/${answerId}/comments/`,
                {
                    method: 'POST',
                    body: JSON.stringify({
                        body: formData.get('body')
                    })
                }
            );

            await Utils.handleResponse(response);
            
            form.reset();
            this.toggleCommentForm(answerId);
            this.loadQuestion(); // Reload to show new comment
        } catch (error) {
            console.error('Error posting comment:', error);
        } finally {
            removeLoading();
        }
    }

    hideLoading() {
        document.getElementById('question-loading').classList.add('hidden');
    }

    showError(message) {
        const container = document.getElementById('question-container');
        container.innerHTML = `
            <div class="text-center py-12">
                <i class="fas fa-exclamation-triangle text-6xl text-red-300 mb-4"></i>
                <h3 class="text-xl font-semibold text-red-600 mb-2">Error</h3>
                <p class="text-gray-600 mb-6">${message}</p>
                <a href="/" class="bg-primary text-white px-6 py-3 rounded-lg hover:bg-secondary transition-colors duration-200">
                    Back to Home
                </a>
            </div>
        `;
        container.classList.remove('hidden');
        this.hideLoading();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.questionDetail = new QuestionDetailPage();
});