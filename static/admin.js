// Admin JavaScript Functions
class AdminManager {
    constructor() {
        this.currentModal = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeTooltips();
        this.setupAutoRefresh();
    }

    setupEventListeners() {
        // Close modals on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentModal) {
                this.closeModal(this.currentModal);
            }
        });

        // Close modals on background click
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-backdrop')) {
                this.closeModal(this.currentModal);
            }
        });
    }

    initializeTooltips() {
        // Initialize tooltips for admin actions
        const tooltipElements = document.querySelectorAll('[data-tooltip]');
        tooltipElements.forEach(element => {
            element.addEventListener('mouseenter', (e) => {
                this.showTooltip(e.target, e.target.dataset.tooltip);
            });
            
            element.addEventListener('mouseleave', (e) => {
                this.hideTooltip();
            });
        });
    }

    showTooltip(element, text) {
        const tooltip = document.createElement('div');
        tooltip.className = 'admin-tooltip';
        tooltip.textContent = text;
        tooltip.style.cssText = `
            position: absolute;
            background: #2C3E50;
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 12px;
            z-index: 1000;
            pointer-events: none;
            white-space: nowrap;
        `;
        
        document.body.appendChild(tooltip);
        
        const rect = element.getBoundingClientRect();
        tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
        tooltip.style.top = rect.top - tooltip.offsetHeight - 8 + 'px';
        
        this.currentTooltip = tooltip;
    }

    hideTooltip() {
        if (this.currentTooltip) {
            this.currentTooltip.remove();
            this.currentTooltip = null;
        }
    }

    setupAutoRefresh() {
        // Auto-refresh dashboard data every 30 seconds
        setInterval(() => {
            if (this.isDashboardPage()) {
                this.refreshDashboardData();
            }
        }, 30000);
    }

    isDashboardPage() {
        return window.location.pathname === '/admin' || 
               window.location.pathname === '/admin/dashboard';
    }

    async refreshDashboardData() {
        try {
            const response = await fetch('/api/admin/metrics');
            const data = await response.json();
            
            if (data.success) {
                this.updateDashboardStats(data.metrics);
                this.showNotification('Dashboard data refreshed', 'success');
            }
        } catch (error) {
            console.error('Error refreshing dashboard:', error);
        }
    }

    updateDashboardStats(metrics) {
        // Update statistics cards
        this.updateElement('totalUsers', metrics.total_users || 0);
        this.updateElement('totalProperties', metrics.total_properties || 0);
        this.updateElement('totalPredictions', metrics.total_predictions || 0);
        this.updateElement('activeUsersToday', metrics.active_users_today || 0);
    }

    updateElement(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('hidden');
            this.currentModal = modalId;
            
            // Add backdrop
            const backdrop = document.createElement('div');
            backdrop.className = 'modal-backdrop fixed inset-0 bg-black bg-opacity-50 z-40';
            document.body.appendChild(backdrop);
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
            this.currentModal = null;
            
            // Remove backdrop
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `admin-notification alert-${type}`;
        notification.innerHTML = `
            <i class="fas ${this.getNotificationIcon(type)} mr-2"></i>
            ${message}
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${this.getNotificationColor(type)};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 5000);
    }

    getNotificationIcon(type) {
        const icons = {
            'success': 'fa-check-circle',
            'error': 'fa-exclamation-circle',
            'warning': 'fa-exclamation-triangle',
            'info': 'fa-info-circle'
        };
        return icons[type] || icons['info'];
    }

    getNotificationColor(type) {
        const colors = {
            'success': '#27AE60',
            'error': '#E74C3C',
            'warning': '#F39C12',
            'info': '#3498DB'
        };
        return colors[type] || colors['info'];
    }

    async confirmAction(message, callback) {
        if (confirm(message)) {
            await callback();
        }
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // User management functions
    async toggleUserStatus(userId, currentStatus) {
        const action = currentStatus ? 'deactivate' : 'activate';
        const message = `Are you sure you want to ${action} this user?`;
        
        await this.confirmAction(message, async () => {
            try {
                const response = await fetch(`/api/admin/users/${userId}/toggle-active`, {
                    method: 'POST'
                });
                const data = await response.json();
                
                if (data.success) {
                    this.showNotification(data.message, 'success');
                    this.refreshCurrentPage();
                } else {
                    this.showNotification(data.message, 'error');
                }
            } catch (error) {
                this.showNotification('Error toggling user status', 'error');
            }
        });
    }

    async toggleAdminStatus(userId, currentStatus) {
        const action = currentStatus ? 'revoke admin from' : 'grant admin to';
        const message = `Are you sure you want to ${action} this user?`;
        
        await this.confirmAction(message, async () => {
            try {
                const response = await fetch(`/api/admin/users/${userId}/toggle-admin`, {
                    method: 'POST'
                });
                const data = await response.json();
                
                if (data.success) {
                    this.showNotification(data.message, 'success');
                    this.refreshCurrentPage();
                } else {
                    this.showNotification(data.message, 'error');
                }
            } catch (error) {
                this.showNotification('Error toggling admin status', 'error');
            }
        });
    }

    async deleteUser(userId) {
        await this.confirmAction('Are you sure you want to delete this user? This action cannot be undone.', async () => {
            try {
                const response = await fetch(`/api/admin/users/${userId}`, {
                    method: 'DELETE'
                });
                const data = await response.json();
                
                if (data.success) {
                    this.showNotification(data.message, 'success');
                    this.refreshCurrentPage();
                } else {
                    this.showNotification(data.message, 'error');
                }
            } catch (error) {
                this.showNotification('Error deleting user', 'error');
            }
        });
    }

    refreshCurrentPage() {
        // Reload current page or refresh data
        if (typeof loadUsers === 'function') {
            loadUsers();
        } else if (typeof loadAnalytics === 'function') {
            loadAnalytics();
        } else {
            location.reload();
        }
    }

    // Search functionality
    setupSearch(searchInputId, searchFunction) {
        const searchInput = document.getElementById(searchInputId);
        if (searchInput) {
            const debouncedSearch = this.debounce(searchFunction, 300);
            searchInput.addEventListener('input', debouncedSearch);
        }
    }

    // Export functionality
    async exportData(format, data) {
        try {
            let content, mimeType, filename;
            
            switch (format) {
                case 'csv':
                    content = this.convertToCSV(data);
                    mimeType = 'text/csv';
                    filename = `analytics_${new Date().toISOString().split('T')[0]}.csv`;
                    break;
                case 'json':
                    content = JSON.stringify(data, null, 2);
                    mimeType = 'application/json';
                    filename = `analytics_${new Date().toISOString().split('T')[0]}.json`;
                    break;
                default:
                    throw new Error('Unsupported format');
            }
            
            this.downloadFile(content, mimeType, filename);
            this.showNotification(`Data exported as ${format.toUpperCase()}`, 'success');
        } catch (error) {
            this.showNotification('Error exporting data', 'error');
        }
    }

    convertToCSV(data) {
        if (!data || !data.length) return '';
        
        const headers = Object.keys(data[0]);
        const csvHeaders = headers.join(',');
        const csvRows = data.map(row => 
            headers.map(header => {
                const value = row[header];
                return typeof value === 'string' && value.includes(',') 
                    ? `"${value}"` 
                    : value;
            }).join(',')
        );
        
        return [csvHeaders, ...csvRows].join('\n');
    }

    downloadFile(content, mimeType, filename) {
        const blob = new Blob([content], { type: mimeType });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    }
}

// Initialize admin manager when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.adminManager = new AdminManager();
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .admin-tooltip {
        animation: fadeIn 0.2s ease-out;
    }
    
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    .loading-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
    }
    
    .loading-spinner {
        width: 50px;
        height: 50px;
        border: 5px solid #f3f3f3;
        border-top: 5px solid #0D7377;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);
