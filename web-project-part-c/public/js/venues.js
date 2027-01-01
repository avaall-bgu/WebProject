/* ==========================================
   venues.js - עמוד חיפוש האולם
   ========================================== */

let currentVenues = [];
let currentGuests = null;

/* ---------- הצגת התוצאות ---------- */

function sortVenues(venues) {
    const sortBy = document.getElementById('sort-select').value;
    const sorted = [...venues];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.pricePerPlate - b.pricePerPlate);
    if (sortBy === 'price-desc') sorted.sort((a, b) => b.pricePerPlate - a.pricePerPlate);
    if (sortBy === 'capacity-desc') sorted.sort((a, b) => b.maxGuests - a.maxGuests);
    return sorted;
}

function getCostText(venue) {
    if (venue.estimatedCost === null) return '<strong>עלות משוערת:</strong> תוצג אחרי הזנת מספר אורחים';
    return `<strong>עלות משוערת (${currentGuests} אורחים):</strong> ₪${venue.estimatedCost.toLocaleString()}`;
}

/* אם התמונה מהאתר החיצוני לא נטענת, מוצג במקומה מלבן עם שם האולם */
function showPlaceholderIfImageFails(img, name) {
    img.addEventListener('error', () => {
        const box = img.parentElement;
        box.className = 'card-img-placeholder';
        box.textContent = name;
    });
}

function createVenueCard(venue) {
    const card = document.createElement('article');
    card.className = 'card card-bordered venue-card';
    card.innerHTML = `
        <div class="card-img"><img src="${venue.image}" alt="${venue.name}" loading="lazy"></div>
        <h3>${venue.name}</h3>
        <p><strong>אזור:</strong> ${venue.regionName} (${venue.location}) | <strong>סגנון:</strong> ${venue.styleName}</p>
        <p><strong>קיבולת:</strong> ${venue.minGuests} - ${venue.maxGuests} אורחים</p>
        <p><strong>מחיר למנה:</strong> ₪${venue.pricePerPlate}</p>
        <p>${getCostText(venue)}</p>
        <p><a href="${venue.website}" class="btn-link" target="_blank" rel="noopener noreferrer">לאתר האולם</a></p>
    `;
    card.appendChild(createSaveButton('venue', venue.id));
    showPlaceholderIfImageFails(card.querySelector('img'), venue.name);
    return card;
}

function renderVenues() {
    const container = document.getElementById('venues-cards-container');
    container.replaceChildren(...sortVenues(currentVenues).map(createVenueCard));
    document.getElementById('results-count').textContent = currentVenues.length;
    document.getElementById('empty-state-card').classList.toggle('hidden', currentVenues.length > 0);
}

/* מנקה את התוצאות הקודמות, כדי שלא יוצגו ליד קלט חדש */
function clearVenues(message = '') {
    currentVenues = [];
    document.getElementById('venues-cards-container').textContent = message;
    document.getElementById('results-count').textContent = 0;
    document.getElementById('empty-state-card').classList.add('hidden');
}

/* ---------- חיפוש ---------- */

function readVenueForm() {
    return {
        date: document.getElementById('event-date').value,
        guests: document.getElementById('event-guests').value,
        maxBudget: document.getElementById('venue-budget').value,
        regions: getCheckedValues('region').join(','),
        styles: getCheckedValues('style').join(',')
    };
}

/* מציג שגיאה ליד השדה המתאים. שמות השדות זהים לאלה שהשרת מחזיר */
function showVenueFormError(field, message) {
    const fieldIds = {
        date: ['event-date', 'error-date'],
        guests: ['event-guests', 'error-guests'],
        maxBudget: ['venue-budget', 'error-budget'],
        regions: ['', 'error-region']
    };
    if (fieldIds[field]) {
        showFieldError(...fieldIds[field], message);
    } else {
        showToast(message, 'error');
    }
}

function isVenueFormValid(search) {
    if (!search.date || search.date < getLocalTodayString()) {
        showVenueFormError('date', 'נא לבחור תאריך תקין מהיום והלאה');
        return false;
    }
    if (!isValidGuestCount(Number(search.guests))) {
        showVenueFormError('guests', 'נא להזין מספר אורחים שלם בין 20 ל-1500');
        return false;
    }
    if (!isPositiveInteger(search.maxBudget)) {
        showVenueFormError('maxBudget', 'נא להזין תקציב חיובי במספר שלם');
        return false;
    }
    if (!search.regions) {
        showVenueFormError('regions', 'יש לבחור לפחות אזור אחד');
        return false;
    }
    return true;
}

async function loadVenues(search = {}) {
    clearVenues('טוען אולמות...');
    try {
        currentVenues = await API.getVenues(search);
        currentGuests = search.guests;
        renderVenues();
    } catch (err) {
        clearVenues();
        showVenueFormError(err.field, err.message);
    }
}

async function submitVenueSearch(e) {
    e.preventDefault();
    clearFormErrors(e.target);
    clearVenues();

    const search = readVenueForm();
    if (!isVenueFormValid(search)) return;

    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    await loadVenues(search);
    submitBtn.disabled = false;
    rememberSearchDetails(getEventDetails(search));
}

/* ---------- שמירה לאירוע ---------- */

async function saveVenue(button) {
    const form = document.getElementById('venue-search-form');
    const venue = currentVenues.find(item => item.id === Number(button.dataset.id));
    const search = readVenueForm();
    const guests = Number(search.guests);

    clearFormErrors(form);
    if (!search.date || search.date < getLocalTodayString()) {
        return showVenueFormError('date', 'נא לבחור תאריך אירוע עתידי לפני שמירת אולם');
    }
    if (!isValidGuestCount(guests)) {
        return showVenueFormError('guests', 'נא להזין מספר אורחים (20–1500) לפני שמירת אולם');
    }
    if (guests < venue.minGuests || guests > venue.maxGuests) {
        return showVenueFormError('guests', `האולם "${venue.name}" מתאים ל-${venue.minGuests} עד ${venue.maxGuests} אורחים בלבד`);
    }

    button.disabled = true;
    const item = { type: 'venue', id: venue.id, name: venue.name, category: 'venue', categoryName: 'אולם' };
    await saveToEvent(item, getEventDetails(search), form);
    renderVenues();
}

/* ---------- טעינת העמוד ---------- */

async function startVenuePage() {
    const form = document.getElementById('venue-search-form');
    const pending = await takePendingAction();
    const myEvent = await loadMyEvent().catch(() => null);

    if (pending) {
        restoreFormState(form, pending.formState);
    } else if (myEvent) {
        fillSearchForm(myEvent.event, { dateId: 'event-date', guestsId: 'event-guests', regionName: 'region' });
    }

    // לפני חיפוש מוצגים כל האולמות שמתאימים לתאריך ולמספר האורחים, אם הם ידועים
    // מי שחזר מההתחברות רואה שוב את החיפוש המלא שלו
    const search = readVenueForm();
    const isFullSearch = pending && search.maxBudget && search.regions;
    await loadVenues(isFullSearch ? search : { date: search.date, guests: search.guests });

    if (pending) {
        await saveToEvent(pending.item, pending.details, form);
        renderVenues();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('event-date').min = getLocalTodayString();
    document.getElementById('venue-search-form').addEventListener('submit', submitVenueSearch);
    document.getElementById('sort-select').addEventListener('change', () => {
        if (currentVenues.length > 0) renderVenues();
    });
    document.getElementById('venues-cards-container').addEventListener('click', (e) => {
        const button = e.target.closest('.save-btn');
        if (button) saveVenue(button);
    });

    startVenuePage();
});
