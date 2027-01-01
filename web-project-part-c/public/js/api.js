/* ==========================================
   api.js - פונקציות עזר לתקשורת עם השרת (Fetch API)
   ========================================== */

async function apiRequest(url, options = {}) {
    const config = {
        headers: { 'Content-Type': 'application/json' },
        ...options
    };
    let response;
    try {
        response = await fetch(url, config);
    } catch {
        throw new Error('אין חיבור לשרת. בדקו שהשרת פועל ונסו שוב');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.error || 'אירעה שגיאה בתקשורת עם השרת');
        error.field = data.field; // השדה שגרם לשגיאה, אם השרת ציין אותו
        error.conflicts = data.conflicts; // בחירות שמורות שהשינוי פוגע בהן
        throw error;
    }
    return data;
}

const API = {
    register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
    getMe: () => apiRequest('/api/auth/me'),

    getVenues: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return apiRequest(`/api/venues${qs ? '?' + qs : ''}`);
    },
    getSuppliers: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return apiRequest(`/api/suppliers${qs ? '?' + qs : ''}`);
    },

    getEvent: () => apiRequest('/api/event'),
    updateEvent: (changes) => apiRequest('/api/event', { method: 'PUT', body: JSON.stringify(changes) }),
    saveEventItem: (payload) => apiRequest('/api/event/items', { method: 'POST', body: JSON.stringify(payload) }),
    deleteEventItem: (id) => apiRequest(`/api/event/items/${id}`, { method: 'DELETE' }),

    getMembers: () => apiRequest('/api/event/members'),
    removeMember: (id) => apiRequest(`/api/event/members/${id}`, { method: 'DELETE' }),
    createInvite: (payload) => apiRequest('/api/event/invites', { method: 'POST', body: JSON.stringify(payload) }),
    cancelInvite: (id) => apiRequest(`/api/event/invites/${id}`, { method: 'DELETE' }),
    getInvite: (code) => apiRequest(`/api/invites/${encodeURIComponent(code)}`),
    acceptInvite: (code) => apiRequest(`/api/invites/${encodeURIComponent(code)}/accept`, { method: 'POST' })
};
