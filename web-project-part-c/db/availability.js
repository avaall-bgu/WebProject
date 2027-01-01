// בונה תנאי SQL שבודק שאולם או ספק פנוי בתאריך:
// הוא לא תפוס מראש, ולא נשמר לאותו תאריך באירוע של משתמשים אחרים.
// itemColumn הוא venue_id או supplier_id, ו-idColumn הוא המזהה בשאילתה הראשית.
// שני השמות נכתבים בקוד שלנו בלבד. ערכי המשתמש נכנסים דרך סימני השאלה, לפי הסדר: date, date, userId
function freeOnDateCondition(itemColumn, idColumn) {
    return `
        NOT EXISTS (
            SELECT 1 FROM blocked_dates
            WHERE blocked_dates.${itemColumn} = ${idColumn} AND blocked_date = ?
        )
        AND NOT EXISTS (
            SELECT 1 FROM event_items
            WHERE event_items.${itemColumn} = ${idColumn} AND booked_date = ?
            AND event_id NOT IN (SELECT event_id FROM event_members WHERE user_id = ?)
        )`;
}

module.exports = { freeOnDateCondition };
