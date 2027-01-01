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
        <button type="button" class="btn btn-primary btn-block save-venue-btn" data-id="${venue.id}">שמירה לאירוע שלי</button>
    `;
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
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('event-date').min = getLocalTodayString();
    document.getElementById('venue-search-form').addEventListener('submit', submitVenueSearch);
    document.getElementById('sort-select').addEventListener('change', () => {
        if (currentVenues.length > 0) renderVenues();
    });
    document.getElementById('venues-cards-container').addEventListener('click', (e) => {
        if (e.target.closest('.save-venue-btn')) showToast('השמירה לאירוע תתווסף בשלב הבא', 'info');
    });

    loadVenues();
});
