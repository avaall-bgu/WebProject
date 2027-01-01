// כללי בדיקה שמשותפים לכמה קבצים

const REGIONS = ['north', 'center', 'jerusalem', 'south'];

function isText(value) {
    return typeof value === 'string' && value.trim() !== '';
}

function isValidEmail(email) {
    return isText(email) && email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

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

function isListAllowed(list, allowedValues) {
    return list.every(item => allowedValues.includes(item));
}

module.exports = { REGIONS, isText, isValidEmail, isFutureDate, isGuestCount, isListAllowed };
