const { REGIONS, isFutureDate, isGuestCount, isListAllowed } = require('./rules.js');

const MAX_BUDGET = 100000000;

// בודקת רק את השדות שנשלחו, כי כל חלון עריכה מעדכן שדה אחר.
// מחזירה { problem, changes }. אם problem הוא null, אפשר להשתמש ב-changes
function readEventChanges(body) {
    const { eventDate, guestsCount, regions, totalBudget } = body;
    const changes = {};

    if (eventDate !== undefined) {
        if (!isFutureDate(eventDate)) {
            return { problem: { error: 'נא לבחור תאריך תקין מהיום והלאה', field: 'eventDate' } };
        }
        changes.eventDate = eventDate;
    }
    if (guestsCount !== undefined) {
        if (!isGuestCount(guestsCount)) {
            return { problem: { error: 'נא להזין מספר אורחים שלם בין 20 ל-1500', field: 'guestsCount' } };
        }
        changes.guestsCount = guestsCount;
    }
    if (regions !== undefined) {
        if (!Array.isArray(regions) || regions.length === 0 || !isListAllowed(regions, REGIONS)) {
            return { problem: { error: 'יש לבחור לפחות אזור אחד מהרשימה', field: 'regions' } };
        }
        // לפי סדר קבוע ובלי כפילויות
        changes.regions = REGIONS.filter(region => regions.includes(region));
    }
    if (totalBudget !== undefined) {
        if (!Number.isInteger(totalBudget) || totalBudget < 1000 || totalBudget > MAX_BUDGET) {
            return { problem: { error: 'נא להזין תקציב במספר שלם, לפחות ₪1,000', field: 'totalBudget' } };
        }
        changes.totalBudget = totalBudget;
    }
    if (Object.keys(changes).length === 0) {
        return { problem: { error: 'לא נשלחו פרטים לעדכון' } };
    }
    return { problem: null, changes };
}

function isId(value) {
    return Number.isInteger(value) && value > 0;
}

function validateItemRequest({ type, itemId, replaceId }) {
    const isTypeOk = type === 'venue' || type === 'supplier';
    const isReplaceOk = replaceId === undefined || isId(replaceId);
    if (!isTypeOk || !isId(itemId) || !isReplaceOk) return { error: 'פרטי הבחירה אינם תקינים' };
    return null;
}

module.exports = { readEventChanges, validateItemRequest };
