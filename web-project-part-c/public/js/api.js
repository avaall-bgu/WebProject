/* ==========================================
   api.js - פונקציות עזר לתקשורת עם השרת (Fetch API)
   ========================================== */

async function apiRequest(url, options = {}) {
    const config = {
        headers: { 'Content-Type': 'application/json' },
        ...options
    };
    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || 'אירעה שגיאה בתקשורת עם השרת');
    }
    return data;
}

const API = {
    register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

    getVenues: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return apiRequest(`/api/venues${qs ? '?' + qs : ''}`);
    },
    getSuppliers: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return apiRequest(`/api/suppliers${qs ? '?' + qs : ''}`);
    },

    getEvent: (userId) => apiRequest(`/api/event/${userId}`),
    updateEvent: (userId, payload) => apiRequest(`/api/event/${userId}`, { method: 'PUT', body: JSON.stringify(payload) }),
    saveEventItem: (userId, payload) => apiRequest(`/api/event/${userId}/items`, { method: 'POST', body: JSON.stringify(payload) }),
    deleteEventItem: (userId, rowId) => apiRequest(`/api/event/${userId}/items/${rowId}`, { method: 'DELETE' })
};