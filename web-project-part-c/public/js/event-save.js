/* ==========================================
   event-save.js - עדכון האירוע ושמירת אולמות וספקים
   משמש את עמודי החיפוש ואת "האירוע שלי"
   ========================================== */

const PROBLEM_TEXTS = {
    date: 'תפוס בתאריך זה',
    guests: 'לא מתאים למספר האורחים',
    regions: 'לא באזור שנבחר'
};

let savedItems = []; // הבחירות ששמורות באירוע של המשתמש המחובר
let isViewer = false; // צופה באירוע משותף, בלי אפשרות לשנות

/* טוען את האירוע של המשתמש. מחזיר null אם אף אחד לא מחובר */
async function loadMyEvent() {
    const user = await getCurrentUser();
    if (!user) return null;
    const data = await API.getEvent();
    savedItems = data.items;
    isViewer = data.event.role === 'viewer';
    return data;
}

/* בחירה שהתאריך שלה כבר לא תפוס עבורנו אינה מסומנת, כדי שאפשר יהיה לשמור אותה שוב */
function isSavedInEvent(type, itemId) {
    return savedItems.some(item => item.type === type && item.itemId === itemId && !item.problems.includes('date'));
}

function createSaveButton(type, itemId) {
    const isSaved = isSavedInEvent(type, itemId);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn ${isSaved ? 'btn-saved' : 'btn-primary'} btn-block save-btn`;
    button.dataset.id = itemId;
    button.classList.toggle('hidden', isViewer);
    button.textContent = isSaved ? 'שמור באירוע שלי ✓' : 'שמירה לאירוע שלי';
    return button;
}

/* ---------- עדכון פרטי האירוע ---------- */

function confirmConflicts(conflicts) {
    const lines = conflicts.map(item => {
        const reasons = item.problems.map(problem => PROBLEM_TEXTS[problem]).join(', ');
        return `• ${item.categoryName}: ${item.name} (${reasons})`;
    });
    const message = `הבחירות הבאות ששמורות ב"האירוע שלי" לא יתאימו אחרי השינוי:\n\n${lines.join('\n')}\n\n` +
        'אם תמשיכו, הן יסומנו להחלפה בעמוד "האירוע שלי".';
    return showConfirmModal('השינוי יוצר התנגשות', message, 'לשנות בכל זאת', 'ביטול');
}

/* מעדכן את האירוע. אם השינוי פוגע בבחירות שמורות, שואל קודם את המשתמש.
   מחזיר false אם המשתמש ביטל */
async function updateEventWithConfirm(changes) {
    try {
        await API.updateEvent(changes);
    } catch (err) {
        if (!err.conflicts) throw err;
        if (!await confirmConflicts(err.conflicts)) return false;
        await API.updateEvent({ ...changes, confirmed: true });
    }
    return true;
}

/* אחרי חיפוש, פרטי האירוע נשמרים כל עוד אין בו בחירות.
   כשיש בחירות, רק שמירה או עריכה משנות אותו, כי שינוי תאריך מזיז הזמנות */
async function rememberSearchDetails(details) {
    if (!await getCurrentUser() || isViewer || savedItems.length > 0) return;
    // החיפוש עצמו הצליח, ולכן כישלון כאן לא מוצג למשתמש
    await API.updateEvent(details).catch(() => {});
}

/* ---------- שמירת אולם או ספק ---------- */

/* בודק שהבחירה פנויה לפני שמשנים את פרטי האירוע. השרת בודק שוב בזמן השמירה */
async function isItemFree(item, eventDate) {
    const search = { date: eventDate };
    const freeItems = item.type === 'venue' ? await API.getVenues(search) : await API.getSuppliers(search);
    return freeItems.some(freeItem => freeItem.id === item.id);
}

/* אם כבר שמור אולם או ספק מאותה קטגוריה, שואל מה לעשות.
   מחזיר { replaceId } (ריק כשמוסיפים), או null אם המשתמש ביטל */
async function askAboutSameCategory(item) {
    const isAlreadySaved = savedItems.some(saved => saved.type === item.type && saved.itemId === item.id);
    const sameCategory = savedItems.filter(saved => saved.category === item.category);
    if (isAlreadySaved || sameCategory.length === 0) return {};

    const choices = sameCategory.map(saved => ({ text: `החלפה של ${saved.name}`, value: { replaceId: saved.id } }));
    // לאירוע יש אולם אחד, אבל אפשר לשמור כמה ספקים מאותה קטגוריה
    if (item.type === 'supplier') choices.unshift({ text: 'הוספה כספק נוסף', value: {} });

    const title = item.type === 'venue' ? 'כבר שמרת אולם לאירוע' : `כבר שמרת ספק בקטגוריית ${item.categoryName}`;
    return showChoiceModal(title, `מה לעשות עם "${item.name}"?`, choices);
}

function showSavedMessage(item, isReplaced) {
    const action = isReplaced ? 'הוחלף ונשמר' : 'נשמר';
    const problemItems = savedItems.filter(saved => saved.problems.length > 0);
    if (problemItems.length === 0) {
        showToast(`"${item.name}" ${action} בהצלחה בעמוד "האירוע שלי"`, 'success');
        return;
    }
    const names = problemItems.map(saved => saved.name).join(', ');
    showToast(`"${item.name}" ${action}. שימו לב: ${names} לא מתאים לפרטי האירוע. אפשר להחליף בעמוד "האירוע שלי"`, 'warning', 8000);
}

/* item: { type, id, name, category, categoryName }, details: { eventDate, guestsCount, regions }.
   מחזיר true אם הבחירה נשמרה */
async function saveToEvent(item, details, form) {
    if (!await getCurrentUser()) {
        goToLogin({ item, details, formState: readFormState(form) });
        return false;
    }
    try {
        await loadMyEvent();
        if (isViewer) throw new Error('יש לך הרשאת צפייה בלבד באירוע זה');
        if (!await isItemFree(item, details.eventDate)) {
            showToast(`"${item.name}" אינו פנוי בתאריך ${formatDisplayDate(details.eventDate)}. בחרו תאריך אחר או אפשרות אחרת`, 'error');
            return false;
        }

        const choice = await askAboutSameCategory(item);
        if (!choice) return false;
        if (!await updateEventWithConfirm(details)) return false;

        await API.saveEventItem({ type: item.type, itemId: item.id, ...choice });
        await loadMyEvent();
        showSavedMessage(item, Boolean(choice.replaceId));
        return true;
    } catch (err) {
        showToast(err.message, 'error');
        return false;
    }
}

/* ---------- טפסי החיפוש ---------- */

/* שומר ומשחזר את הטופס, כדי שהחיפוש לא יאבד במעבר דרך ההתחברות */
function readFormState(form) {
    return Array.from(form.querySelectorAll('input')).map(input => ({ value: input.value, checked: input.checked }));
}

function restoreFormState(form, state) {
    form.querySelectorAll('input').forEach((input, index) => {
        if (!state[index]) return;
        if (input.type === 'checkbox') {
            input.checked = state[index].checked;
        } else {
            input.value = state[index].value;
        }
    });
}

/* פרטי האירוע מתוך הטופס. אזורים נשלחים רק אם נבחרו */
function getEventDetails(search) {
    const details = { eventDate: search.date, guestsCount: Number(search.guests) };
    if (search.regions) details.regions = search.regions.split(',');
    return details;
}

/* ממלא תאריך, אורחים ואזורים לפי האירוע השמור */
function fillSearchForm(event, { dateId, guestsId, regionName }) {
    if (event.eventDate >= getLocalTodayString()) document.getElementById(dateId).value = event.eventDate;
    if (event.guestsCount) document.getElementById(guestsId).value = event.guestsCount;
    if (event.regions.length > 0) {
        document.querySelectorAll(`input[name="${regionName}"]`).forEach(box => {
            box.checked = event.regions.includes(box.value);
        });
    }
}
