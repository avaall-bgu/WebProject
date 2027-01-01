const REGIONS = ['north', 'center', 'jerusalem', 'south'];
const STYLES = ['garden', 'hall', 'nature'];
const CATEGORIES = ['photography', 'dj', 'design', 'catering'];

function getTodayString() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
}

// בודק שהטקסט הוא תאריך אמיתי בתבנית 2027-06-14, ושהוא לא עבר
function isFutureDate(text) {
    if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const [year, month, day] = text.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    // תאריך כמו 31 ביוני הופך ל-1 ביולי, ולכן משווים את היום והחודש
    const isReal = date.getMonth() === month - 1 && date.getDate() === day;
    return isReal && text >= getTodayString();
}

function isGuestCount(value) {
    return Number.isInteger(value) && value >= 20 && value <= 1500;
}

// ערכים בכתובת מגיעים כטקסט. שדה שלא נשלח או נשאר ריק הופך ל-null
function readNumber(value) {
    return value === undefined || value === '' ? null : Number(value);
}

// הופך "center,north" למערך
function readList(value) {
    return typeof value === 'string' ? value.split(',').filter(Boolean) : [];
}

function isListAllowed(list, allowedValues) {
    return list.every(item => allowedValues.includes(item));
}

// הבדיקות שמשותפות לחיפוש אולמות ולחיפוש ספקים
function findCommonProblem(query, filters) {
    // פרמטר שמופיע פעמיים בכתובת מגיע כמערך
    if (Object.values(query).some(value => typeof value !== 'string')) {
        return { error: 'פרטי החיפוש אינם תקינים' };
    }
    if (filters.date !== null && !isFutureDate(filters.date)) {
        return { error: 'נא לבחור תאריך תקין מהיום והלאה', field: 'date' };
    }
    if (filters.guests !== null && !isGuestCount(filters.guests)) {
        return { error: 'נא להזין מספר אורחים שלם בין 20 ל-1500', field: 'guests' };
    }
    if (!isListAllowed(filters.regions, REGIONS)) {
        return { error: 'האזור שנבחר אינו קיים', field: 'regions' };
    }
    return null;
}

// מחזירות { problem, filters }. אם problem הוא null, אפשר להשתמש ב-filters

function readVenueSearch(query) {
    const filters = {
        date: query.date || null,
        guests: readNumber(query.guests),
        maxBudget: readNumber(query.maxBudget),
        regions: readList(query.regions),
        styles: readList(query.styles)
    };

    let problem = findCommonProblem(query, filters);
    if (!problem && filters.maxBudget !== null && !(Number.isInteger(filters.maxBudget) && filters.maxBudget > 0)) {
        problem = { error: 'נא להזין תקציב חיובי במספר שלם', field: 'maxBudget' };
    }
    if (!problem && filters.maxBudget !== null && filters.guests === null) {
        problem = { error: 'כדי לסנן לפי תקציב צריך להזין מספר אורחים', field: 'guests' };
    }
    if (!problem && !isListAllowed(filters.styles, STYLES)) {
        problem = { error: 'הסגנון שנבחר אינו קיים', field: 'styles' };
    }
    return { problem, filters };
}

function readSupplierSearch(query) {
    const filters = {
        date: query.date || null,
        guests: readNumber(query.guests),
        minPrice: readNumber(query.minPrice),
        maxPrice: readNumber(query.maxPrice),
        categories: readList(query.categories),
        regions: readList(query.regions)
    };
    const { minPrice, maxPrice } = filters;

    let problem = findCommonProblem(query, filters);
    if (!problem && minPrice !== null && !(Number.isInteger(minPrice) && minPrice >= 0)) {
        problem = { error: 'נא להזין מחיר מינימלי שלם (0 ומעלה)', field: 'minPrice' };
    }
    if (!problem && maxPrice !== null && !(Number.isInteger(maxPrice) && maxPrice > 0)) {
        problem = { error: 'נא להזין מחיר מקסימלי שלם (גדול מ-0)', field: 'maxPrice' };
    }
    if (!problem && minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
        problem = { error: 'המחיר המקסימלי צריך להיות גדול מהמינימלי', field: 'maxPrice' };
    }
    if (!problem && !isListAllowed(filters.categories, CATEGORIES)) {
        problem = { error: 'הקטגוריה שנבחרה אינה קיימת', field: 'categories' };
    }
    return { problem, filters };
}

module.exports = { readVenueSearch, readSupplierSearch };
