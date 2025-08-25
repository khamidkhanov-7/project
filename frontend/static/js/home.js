// Home page functionality
class HomePage {
    constructor() {
        this.currentPage = 1;
        this.totalPages = 1;
        this.init();
    }

    init() {
        this.loadQuestions();
        this.setupInfiniteScroll();
    }

    async loadQuestions(page = 1) {
        try {
            const response = await fetch(`/api/questions/?page=${page}`);
            const data = await Utils.handleResponse(response);

            if (page === 1) {
                this.displayQuestions(data.results);
            } else {
                this.appendQuestions(data.results);
            }

            this.updatePagination(data);
            this.hideLoading();
        } catch (error) {
            console.error('Error loading questions:', error);
            this.showError('Failed to load questions. Please try again.');
        }
    }

    displayQuestions(questions) {
        const container = document.getElementById('questions-container');
        container.innerHTML = '';

        if (questions.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-question-circle text-6xl text-gray-300 mb-4"></i>
                    <h3 class="text-xl font-semibold text-gray-500 mb-2">No questions yet</h3>
                    <p class="text-gray-400 mb-6">Be the first to ask a question!</p>
                    <a href="/ask/" class="bg-primary text-white px-6 py-3 rounded-lg hover:bg-secondary transition-colors duration-200">
                        Ask the first question
                    </a>
                </div>
            `;
        } else {
            questions.forEach(question => {
                container.appendChild(this.createQuestionCard(question));
            });
        }

        container.classList.remove('hidden');
    }

    appendQuestions(questions) {
        const container = document.getElementById('questions-container');
        questions.forEach(question => {
            container.appendChild(this.createQuestionCard(question));
        });
    }

    createQuestionCard(question) {
        const card = document.createElement('div');
        card.className = 'question-card bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-all duration-300 cursor-pointer fade-in';
        
        const hasAccepted = question.has_accepted_answer ? 
            '<span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 ml-2"><i class="fas fa-check mr-1"></i>Solved</span>' : '';

        card.innerHTML = `
            <div class="flex justify-between items-start mb-3">
                <h3 class="text-lg font-semibold text-gray-900 hover:text-primary transition-colors duration-200">
                    ${Utils.escapeHtml(question.title)}
                    ${hasAccepted}
                </h3>
            </div>
            
            <div class="flex items-center justify-between text-sm text-gray-500">
                <div class="flex items-center space-x-4">
                    <span class="flex items-center">
                        <i class="fas fa-user mr-1"></i>
                        ${Utils.escapeHtml(question.author.username)}
                    </span>
                    <span class="flex items-center">
                        <i class="fas fa-clock mr-1"></i>
                        ${Utils.formatDate(question.created_at)}
                    </span>
                </div>
                <div class="flex items-center space-x-4">
                    <span class="flex items-center px-3 py-1 bg-primary/10 rounded-full">
                        <i class="fas fa-reply mr-1 text-primary"></i>
                        <span class="font-medium text-primary">${question.answer_count}</span>
                    </span>
                </div>
            </div>
        `;

        card.addEventListener('click', () => {
            window.location.href = `/question/${question.id}/`;
        });

        return card;
    }

    updatePagination(data) {
        this.currentPage = Math.ceil(data.count / 20) > 0 ? 
            Math.ceil((data.count - data.results.length + 20) / 20) : 1;
        this.totalPages = Math.ceil(data.count / 20);

        const pagination = document.getElementById('pagination');
        pagination.innerHTML = '';

        if (data.next) {
            const loadMoreBtn = document.createElement('button');
            loadMoreBtn.className = 'bg-primary text-white px-6 py-3 rounded-lg hover:bg-secondary transition-colors duration-200';
            loadMoreBtn.innerHTML = '<i class="fas fa-chevron-down mr-2"></i>Load More';
            loadMoreBtn.onclick = () => this.loadMore();
            pagination.appendChild(loadMoreBtn);
        }
    }

    async loadMore() {
        this.currentPage++;
        await this.loadQuestions(this.currentPage);
    }

    setupInfiniteScroll() {
        window.addEventListener('scroll', () => {
            if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 1000) {
                const loadMoreBtn = document.querySelector('#pagination button');
                if (loadMoreBtn && !loadMoreBtn.disabled) {
                    loadMoreBtn.click();
                }
            }
        });
    }

    hideLoading() {
        document.getElementById('questions-loading').classList.add('hidden');
    }

    showError(message) {
        const container = document.getElementById('questions-container');
        container.innerHTML = `
            <div class="text-center py-12">
                <i class="fas fa-exclamation-triangle text-6xl text-red-300 mb-4"></i>
                <h3 class="text-xl font-semibold text-red-600 mb-2">Error</h3>
                <p class="text-gray-600 mb-6">${message}</p>
                <button onclick="location.reload()" class="bg-primary text-white px-6 py-3 rounded-lg hover:bg-secondary transition-colors duration-200">
                    Try Again
                </button>
            </div>
        `;
        container.classList.remove('hidden');
        this.hideLoading();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new HomePage();
});