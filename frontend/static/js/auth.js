// Authentication management
class AuthManager {
    constructor() {
        this.init();
    }

    init() {
        this.checkAuthStatus();
    }

    async checkAuthStatus() {
        const token = localStorage.getItem('access_token');
        if (token) {
            try {
                // Verify token is still valid
                const response = await fetch('/api/questions/', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                
                if (response.ok) {
                    this.showUserMenu();
                } else {
                    this.logout();
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                this.logout();
            }
        } else {
            this.showAuthButtons();
        }
    }

    showUserMenu() {
        const authButtons = document.getElementById('auth-buttons');
        const userMenu = document.getElementById('user-menu');
        const username = localStorage.getItem('username');
        
        if (authButtons && userMenu) {
            authButtons.classList.add('hidden');
            userMenu.classList.remove('hidden');
            
            const usernameSpan = document.getElementById('username');
            if (usernameSpan && username) {
                usernameSpan.textContent = username;
            }
        }

        // Setup logout handler
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
    }

    showAuthButtons() {
        const authButtons = document.getElementById('auth-buttons');
        const userMenu = document.getElementById('user-menu');
        
        if (authButtons && userMenu) {
            authButtons.classList.remove('hidden');
            userMenu.classList.add('hidden');
        }
    }

    logout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('username');
        this.showAuthButtons();
        
        // Redirect to home if on protected page
        if (window.location.pathname.includes('ask')) {
            window.location.href = '/';
        }
    }

    async makeAuthenticatedRequest(url, options = {}) {
        const token = localStorage.getItem('access_token');
        if (!token) {
            throw new Error('No authentication token');
        }

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            ...options.headers
        };

        const response = await fetch(url, {
            ...options,
            headers
        });

        if (response.status === 401) {
            // Token expired, try to refresh
            const refreshed = await this.refreshToken();
            if (refreshed) {
                // Retry the request with new token
                headers.Authorization = `Bearer ${localStorage.getItem('access_token')}`;
                return fetch(url, { ...options, headers });
            } else {
                this.logout();
                throw new Error('Authentication failed');
            }
        }

        return response;
    }

    async refreshToken() {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) return false;

        try {
            const response = await fetch('/api/token/refresh/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    refresh: refreshToken
                })
            });

            if (response.ok) {
                const data = await response.json();
                localStorage.setItem('access_token', data.access);
                if (data.refresh) {
                    localStorage.setItem('refresh_token', data.refresh);
                }
                return true;
            }
        } catch (error) {
            console.error('Token refresh failed:', error);
        }

        return false;
    }

    isAuthenticated() {
        return !!localStorage.getItem('access_token');
    }
}

// Initialize auth manager
window.authManager = new AuthManager();