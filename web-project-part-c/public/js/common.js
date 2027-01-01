/* ==========================================
   common.js - ניווט, מצב התחברות, ולידציות ופורמט תאריכים
   ========================================== */

const REGION_NAMES = {
    north: 'צפון',
    center: 'מרכז',
    jerusalem: 'ירושלים',
    south: 'דרום'
};

// השרת הוא שיודע מי מחובר, לפי ה-cookie. שואלים אותו פעם אחת בכל טעינת עמוד
const currentUserRequest = API.getMe().then(data => data.user).catch(() => null);

function getCurrentUser() {
    return currentUserRequest;
}

/* מי שצריך להתחבר כדי להמשיך עובר לעמוד ההתחברות.
   העמוד והבחירה נשמרים עד שהוא חוזר. sessionStorage נמחק כשסוגרים את הלשונית */
function goToLogin(pending = {}) {
    const page = window.location.pathname.split('/').pop() + window.location.search;
    sessionStorage.setItem('pending_action', JSON.stringify({ ...pending, page }));
    showToast('כדי להמשיך צריך להתחבר או להירשם', 'warning');
    setTimeout(() => { window.location.href = 'auth.html'; }, 1200);
}

function readPendingAction() {
    return JSON.parse(sessionStorage.getItem('pending_action'));
}

/* מחזיר את הבחירה שחיכתה להתחברות ומוחק אותה, כדי שלא תישמר פעמיים.
   מי שחזר בלי להתחבר ויתר עליה */
async function takePendingAction() {
    const pending = readPendingAction();
    sessionStorage.removeItem('pending_action');
    return pending && pending.item && await getCurrentUser() ? pending : null;
}

function getLocalTodayString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
}

function isValidGuestCount(count) {
    return Number.isInteger(count) && count >= 20 && count <= 1500;
}

function isPositiveInteger(value) {
    return Number.isInteger(Number(value)) && Number(value) > 0;
}

/* מחזיר את הערכים של תיבות הסימון המסומנות בקבוצה */
function getCheckedValues(name) {
    return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map(box => box.value);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showFieldError(inputId, errorSpanId, message) {
    const inputEl = document.getElementById(inputId);
    const errorSpan = document.getElementById(errorSpanId);
    if (inputEl) {
        inputEl.classList.add('input-error');
        inputEl.focus();
    }
    if (errorSpan) {
        errorSpan.textContent = message;
        errorSpan.scrollIntoView({ block: 'center' });
    }
}

function showDynamicError(inputElement, message) {
    clearDynamicError(inputElement);
    if (!inputElement) return;

    inputElement.classList.add('input-error');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message dynamic-error';
    errorDiv.textContent = message;
    inputElement.parentNode.appendChild(errorDiv);
    inputElement.focus();
    errorDiv.scrollIntoView({ block: 'center' });
}

function clearDynamicError(inputElement) {
    if (!inputElement) return;
    inputElement.classList.remove('input-error');
    const existing = inputElement.parentNode.querySelector('.dynamic-error');
    if (existing) existing.remove();
}

function clearFormErrors(form) {
    if (!form) return;
    form.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    form.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    form.querySelectorAll('.dynamic-error').forEach(el => el.remove());
}

document.addEventListener('DOMContentLoaded', async () => {
    // כיבוי ולידציית דפדפן מובנית לכל הטפסים
    document.querySelectorAll('form').forEach(f => f.setAttribute('novalidate', ''));

    // תפריט המבורגר במובייל
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const mainNav = document.querySelector('.main-nav');
    if (mobileBtn && mainNav) {
        mobileBtn.addEventListener('click', () => mainNav.classList.toggle('active'));
    }

    // עדכון מצב התחברות ב-Header
    const navAuthArea = document.getElementById('nav-auth-area');
    const user = await getCurrentUser();
    if (navAuthArea && user) {
        navAuthArea.innerHTML = `
            <span class="user-greeting"></span>
            <button type="button" id="logout-btn" class="btn btn-outline btn-sm">התנתקות</button>
        `;
        navAuthArea.querySelector('.user-greeting').textContent = `שלום, ${user.name}`;
        document.getElementById('logout-btn').addEventListener('click', async () => {
            try {
                await API.logout();
                window.location.href = 'index.html';
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    }
});
