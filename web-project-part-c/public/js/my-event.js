/* ==========================================
   my-event.js - עמוד "האירוע שלי"
   ========================================== */

// שורות שמוצגות גם לפני שנבחר משהו, כדי לראות מה עוד חסר
const EVENT_CATEGORIES = [
    { category: 'venue', name: 'אולם', page: 'search-venue.html' },
    { category: 'photography', name: 'צלם', page: 'suppliers.html' },
    { category: 'dj', name: 'DJ / מוזיקה', page: 'suppliers.html' },
    { category: 'design', name: 'עיצוב אירועים', page: 'suppliers.html' },
    { category: 'catering', name: 'קייטרינג', page: 'suppliers.html' }
];

let myEvent = null;

/* ---------- פרטי האירוע ---------- */

function isDateExpired() {
    return Boolean(myEvent.eventDate) && myEvent.eventDate < getLocalTodayString();
}

function renderEventDetails() {
    const { eventDate, guestsCount, regions } = myEvent;
    const dateEl = document.getElementById('my-event-date-display');

    dateEl.textContent = eventDate
        ? `תאריך החתונה הנבחר: ${formatDisplayDate(eventDate)}`
        : 'טרם נבחר תאריך לאירוע (לחצו על "עריכת תאריך" לקביעת תאריך)';
    if (isDateExpired()) {
        dateEl.innerHTML += ' <span class="status-badge-unavailable">(תאריך האירוע כבר חלף, מומלץ לעדכן לתאריך עתידי)</span>';
    }

    document.getElementById('my-event-region-display').textContent = regions.length > 0
        ? `אזור האירוע: ${regions.map(region => REGION_NAMES[region]).join(', ')}`
        : 'טרם נבחר אזור לאירוע (לחצו על "עריכת אזור" לבחירה)';

    document.getElementById('my-event-guests-display').textContent = guestsCount
        ? `מספר אורחים מוזמנים: ${guestsCount.toLocaleString()} אורחים`
        : 'טרם הוזן מספר אורחים (לחצו על "עריכת אורחים" להגדרה)';
}

/* ---------- טבלת הבחירות ---------- */

function getItemDetails(item) {
    if (item.type === 'venue') return `${myEvent.guestsCount} אורחים (₪${item.pricePerPlate} למנה)`;
    if (item.pricePerPlate) return `קייטרינג ל-${myEvent.guestsCount} מוזמנים (₪${item.pricePerPlate} למנה)`;
    return 'חבילת שירות מלאה';
}

function getBadges(item) {
    const texts = {
        date: 'תפוס בתאריך האירוע!',
        guests: `לא מתאים לכמות האורחים (${item.minGuests}-${item.maxGuests})!`,
        regions: 'לא באזור האירוע!'
    };
    if (item.problems.length > 0) {
        return item.problems.map(problem => `<br><span class="status-badge-unavailable">${texts[problem]}</span>`).join('');
    }
    return isDateExpired() ? '' : '<br><span class="status-badge-available">תואם לפרטי האירוע ✓</span>';
}

function createItemRow(item, page) {
    const row = document.createElement('tr');
    const hasProblems = item.problems.length > 0;
    if (hasProblems) row.className = 'row-unavailable';
    row.innerHTML = `
        <td>${item.categoryName}</td>
        <td>${item.name}</td>
        <td>${getItemDetails(item)}${getBadges(item)}</td>
        <td>₪${item.price.toLocaleString()}</td>
        <td>
            ${hasProblems ? `<a href="${page}" class="btn btn-primary btn-sm editor-only">החלפה</a>` : ''}
            <button type="button" class="btn btn-outline btn-sm remove-item-btn editor-only" data-id="${item.id}">הסרה</button>
        </td>
    `;
    return row;
}

function createMissingRow({ name, page }) {
    const row = document.createElement('tr');
    row.innerHTML = `
        <td>${name}</td>
        <td colspan="3">טרם נבחר</td>
        <td><a href="${page}" class="btn-link editor-only">לחיפוש</a></td>
    `;
    return row;
}

function renderItems(items) {
    const rows = EVENT_CATEGORIES.flatMap(category => {
        const chosen = items.filter(item => item.category === category.category);
        if (chosen.length === 0) return [createMissingRow(category)];
        return chosen.map(item => createItemRow(item, category.page));
    });
    document.getElementById('my-event-tbody').replaceChildren(...rows);
}

function renderAlert(items) {
    let text = '';
    if (isDateExpired()) {
        text = 'תאריך האירוע השמור כבר עבר. לחצו על "עריכת תאריך" כדי לבחור תאריך חדש ולוודא שהאולם והספקים פנויים.';
    } else if (items.some(item => item.problems.length > 0)) {
        text = 'חלק מהבחירות שלך אינן מתאימות לתאריך, למספר האורחים או לאזור האירוע. מומלץ להחליף את הפריטים המסומנים.';
    }
    document.getElementById('alert-event-details').textContent = text;
    document.getElementById('availability-alert-box').classList.toggle('hidden', !text);
}

/* ---------- תקציב ---------- */

function renderBudget(usedBudget) {
    const { totalBudget } = myEvent;
    const remaining = totalBudget - usedBudget;
    const isOver = remaining < 0;

    document.getElementById('total-budget-val').textContent = `₪${totalBudget.toLocaleString()}`;
    document.getElementById('used-budget-val').textContent = `₪${usedBudget.toLocaleString()}`;
    document.getElementById('remaining-budget-val').textContent = `₪${Math.max(remaining, 0).toLocaleString()}`;

    const warning = document.getElementById('budget-warning-msg');
    warning.textContent = `שימו לב: חרגתם מהתקציב ב-₪${Math.abs(remaining).toLocaleString()}`;
    warning.classList.toggle('hidden', !isOver);

    const bar = document.getElementById('budget-progress-bar');
    bar.style.width = `${Math.min((usedBudget / totalBudget) * 100, 100)}%`;
    bar.style.backgroundColor = isOver ? 'var(--danger-color)' : 'var(--primary-color)';
}

/* ---------- טעינה והסרה ---------- */

function showTableMessage(message) {
    document.getElementById('my-event-tbody').innerHTML = `<tr><td colspan="5" class="text-center">${message}</td></tr>`;
}

async function showMyEvent() {
    try {
        const { event, items, usedBudget } = await loadMyEvent();
        myEvent = event;
        // הכפתורים מוסתרים לצופה. השרת חוסם את הפעולות גם אם ינסו לשלוח אותן
        document.body.classList.toggle('viewer-mode', event.role === 'viewer');
        renderEventDetails();
        renderItems(items);
        renderAlert(items);
        renderBudget(usedBudget);
    } catch (err) {
        showTableMessage('לא הצלחנו לטעון את האירוע. נסו לרענן את העמוד');
        showToast(err.message, 'error');
    }
}

async function removeItem(button) {
    const isConfirmed = await showConfirmModal('הסרת פריט', 'האם להסיר את הפריט מהאירוע שלך?', 'הסרה', 'ביטול');
    if (!isConfirmed) return;
    try {
        await API.deleteEventItem(button.dataset.id);
        showToast('הפריט הוסר בהצלחה', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
    await showMyEvent();
}

/* ---------- חלונות העריכה ---------- */

// לכל חלון: איך ממלאים אותו, איך קוראים ממנו, ומה בודקים.
// המזהים בדף בנויים לפי name, למשל date-modal ו-edit-date-form
const EDIT_WINDOWS = [
    {
        name: 'date',
        inputId: 'new-event-date',
        fill: input => {
            input.min = getLocalTodayString();
            input.value = myEvent.eventDate || '';
        },
        read: input => ({ eventDate: input.value }),
        isValid: ({ eventDate }) => eventDate >= getLocalTodayString(),
        error: 'נא לבחור תאריך מהיום והלאה',
        success: 'תאריך האירוע עודכן'
    },
    {
        name: 'guests',
        inputId: 'new-event-guests',
        fill: input => { input.value = myEvent.guestsCount || ''; },
        read: input => ({ guestsCount: Number(input.value) }),
        isValid: ({ guestsCount }) => isValidGuestCount(guestsCount),
        error: 'נא להזין מספר אורחים תקין (בין 20 ל-1,500)',
        success: 'מספר האורחים עודכן'
    },
    {
        name: 'region',
        fill: () => {
            document.querySelectorAll('input[name="new-region"]').forEach(box => {
                box.checked = myEvent.regions.includes(box.value);
            });
        },
        read: () => ({ regions: getCheckedValues('new-region') }),
        isValid: ({ regions }) => regions.length > 0,
        error: 'יש לבחור לפחות אזור אחד',
        success: 'אזור האירוע עודכן'
    },
    {
        name: 'budget',
        inputId: 'new-total-budget',
        fill: input => { input.value = myEvent.totalBudget; },
        read: input => ({ totalBudget: Number(input.value) }),
        isValid: ({ totalBudget }) => Number.isInteger(totalBudget) && totalBudget >= 1000,
        error: 'נא להזין תקציב במספר שלם, לפחות ₪1,000',
        success: 'התקציב עודכן'
    }
];

function setupEditWindow({ name, inputId, fill, read, isValid, error, success }) {
    const modal = document.getElementById(`${name}-modal`);
    const form = document.getElementById(`edit-${name}-form`);
    const input = document.getElementById(inputId);
    const showError = message => showFieldError(inputId, `error-new-${name}`, message);

    const close = () => {
        clearFormErrors(form);
        modal.classList.add('hidden');
    };

    document.getElementById(`open-${name}-modal`).addEventListener('click', () => {
        if (!myEvent) return; // האירוע עדיין נטען
        fill(input);
        modal.classList.remove('hidden');
    });
    document.getElementById(`close-${name}-modal`).addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearFormErrors(form);
        const changes = read(input);
        if (!isValid(changes)) return showError(error);

        try {
            if (!await updateEventWithConfirm(changes)) return;
            close();
            showToast(success, 'success');
            await showMyEvent();
        } catch (err) {
            showError(err.message);
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    showTableMessage('טוען את האירוע...');
    if (!await getCurrentUser()) return goToLogin();

    EDIT_WINDOWS.forEach(setupEditWindow);
    document.getElementById('my-event-tbody').addEventListener('click', (e) => {
        const button = e.target.closest('.remove-item-btn');
        if (button) removeItem(button);
    });
    await showMyEvent();
    if (myEvent) startSharing(myEvent);
});
