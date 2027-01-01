/* ==========================================
   suppliers.js - עמוד חיפוש הספקים
   ========================================== */

let currentGuests = null;
let lastRequestNumber = 0;

/* ---------- הצגת התוצאות ---------- */

function getPriceText(supplier) {
    const price = `₪${supplier.estimatedPrice.toLocaleString()}`;
    if (!supplier.pricePerPlate || !currentGuests) return price;
    return `${price} (לפי ${currentGuests} אורחים × ₪${supplier.pricePerPlate})`;
}

function createSupplierCard(supplier) {
    const card = document.createElement('article');
    card.className = 'card card-bordered supplier-card';
    card.innerHTML = `
        <div class="card-img-placeholder">${supplier.image} ${supplier.name}</div>
        <h3>${supplier.name}</h3>
        <p><strong>קטגוריה:</strong> ${supplier.categoryName}</p>
        <p><strong>אזורי פעילות:</strong> ${supplier.regions.map(region => REGION_NAMES[region]).join(', ')}</p>
        <p class="supplier-desc">${supplier.description}</p>
        <p><strong>דירוג:</strong> ⭐ ${supplier.rating}</p>
        <p><strong>מחיר משוער:</strong> ${getPriceText(supplier)}</p>
        <button type="button" class="btn btn-primary btn-block save-supplier-btn" data-id="${supplier.id}">שמירה לאירוע שלי</button>
    `;
    return card;
}

function renderSuppliers(suppliers) {
    const container = document.getElementById('suppliers-container');
    document.getElementById('suppliers-results-count').textContent = `נמצאו ${suppliers.length} ספקים`;

    if (suppliers.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>לא נמצאו ספקים פנויים בתנאים שבחרתם.</p>
                <p>הצעה: להרחיב את האזור או לשנות את טווח המחיר.</p>
            </div>`;
        return;
    }
    container.replaceChildren(...suppliers.map(createSupplierCard));
}

function clearSuppliers(message = '') {
    document.getElementById('suppliers-container').replaceChildren();
    document.getElementById('suppliers-results-count').textContent = message;
}

/* ---------- חיפוש ---------- */

function readSupplierForm() {
    return {
        categories: getCheckedValues('supplier-type').join(','),
        regions: getCheckedValues('supplier-region').join(','),
        date: document.getElementById('supplier-date').value,
        guests: document.getElementById('supplier-guests').value,
        minPrice: document.getElementById('supplier-min-budget').value,
        maxPrice: document.getElementById('supplier-max-budget').value
    };
}

/* מחזיר את הבעיה הראשונה בטופס, או null אם הכול תקין */
function findSupplierFormProblem(search) {
    if (!search.categories) return { field: 'categories', message: 'יש לבחור לפחות קטגוריית ספק אחת' };
    if (!search.regions) return { field: 'regions', message: 'יש לבחור לפחות אזור אחד' };
    if (!search.date || search.date < getLocalTodayString()) {
        return { field: 'date', message: 'נא לבחור תאריך תקין מהיום והלאה' };
    }
    if (!isValidGuestCount(Number(search.guests))) {
        return { field: 'guests', message: 'נא להזין מספר אורחים שלם בין 20 ל-1500' };
    }
    if (search.minPrice && !isPositiveInteger(search.minPrice) && Number(search.minPrice) !== 0) {
        return { field: 'minPrice', message: 'נא להזין מחיר מינימלי שלם (0 ומעלה)' };
    }
    if (search.maxPrice && !isPositiveInteger(search.maxPrice)) {
        return { field: 'maxPrice', message: 'נא להזין מחיר מקסימלי שלם (גדול מ-0)' };
    }
    if (search.minPrice && search.maxPrice && Number(search.minPrice) > Number(search.maxPrice)) {
        return { field: 'maxPrice', message: 'המחיר המקסימלי צריך להיות גדול מהמינימלי' };
    }
    return null;
}

/* מציג שגיאה ליד השדה המתאים. שמות השדות זהים לאלה שהשרת מחזיר */
function showSupplierFormError(field, message) {
    const inputIds = {
        categories: 'supplier-category-group',
        regions: 'supplier-region-group',
        date: 'supplier-date',
        guests: 'supplier-guests',
        minPrice: 'supplier-min-budget',
        maxPrice: 'supplier-max-budget'
    };
    if (inputIds[field]) {
        showDynamicError(document.getElementById(inputIds[field]), message);
    } else {
        showToast(message, 'error');
    }
}

async function loadSuppliers(search = {}) {
    // אם נשלח חיפוש חדש לפני שהקודם חזר, מתעלמים מהתשובה הישנה
    lastRequestNumber++;
    const requestNumber = lastRequestNumber;

    clearSuppliers('טוען ספקים...');
    try {
        const suppliers = await API.getSuppliers(search);
        if (requestNumber !== lastRequestNumber) return;
        currentGuests = search.guests;
        renderSuppliers(suppliers);
    } catch (err) {
        if (requestNumber !== lastRequestNumber) return;
        clearSuppliers();
        showSupplierFormError(err.field, err.message);
    }
}

function submitSupplierSearch(e) {
    e.preventDefault();
    clearFormErrors(e.target);

    const search = readSupplierForm();
    const problem = findSupplierFormProblem(search);
    if (problem) {
        clearSuppliers();
        showSupplierFormError(problem.field, problem.message);
        return;
    }
    loadSuppliers(search);
}

/* שינוי של קטגוריה, אזור או מספר אורחים מעדכן את הרשימה מיד, אם הטופס כבר מלא ותקין */
function refreshSuppliers(e) {
    const isLiveFilter = e.target.matches('[name="supplier-type"], [name="supplier-region"], #supplier-guests');
    const search = readSupplierForm();
    if (!isLiveFilter || findSupplierFormProblem(search)) return;

    clearFormErrors(e.currentTarget);
    loadSuppliers(search);
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('search-suppliers-form');
    document.getElementById('supplier-date').min = getLocalTodayString();
    form.addEventListener('submit', submitSupplierSearch);
    form.addEventListener('change', refreshSuppliers);
    document.getElementById('suppliers-container').addEventListener('click', (e) => {
        if (e.target.closest('.save-supplier-btn')) showToast('השמירה לאירוע תתווסף בשלב הבא', 'info');
    });

    loadSuppliers();
});
