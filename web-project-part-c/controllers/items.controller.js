const sql = require('../db/db.js');
const { freeOnDateCondition } = require('../db/availability.js');
const { isFutureDate } = require('../validation/rules.js');
const { validateItemRequest } = require('../validation/event.validation.js');

const TAKEN_MESSAGES = {
    venue: 'האולם אינו פנוי בתאריך האירוע',
    supplier: 'הספק אינו פנוי בתאריך האירוע'
};

// שמות הטבלה והעמודה נבחרים מתוך הרשימה הזאת בלבד, ולא מתוך מה שהמשתמש שלח
const TABLES = {
    venue: { table: 'venues', column: 'venue_id', guestLimits: 'min_guests AS minGuests, max_guests AS maxGuests' },
    supplier: { table: 'suppliers', column: 'supplier_id', guestLimits: 'NULL AS minGuests, NULL AS maxGuests' }
};

// מחזיר את האולם או הספק מהקטלוג, ואם הוא פנוי בתאריך האירוע
function findCatalogItem({ type, itemId }, event, userId, callback) {
    const { table, column, guestLimits } = TABLES[type];
    const query = `
        SELECT id, ${guestLimits}, (${freeOnDateCondition(column, `${table}.id`)}) AS isFree
        FROM ${table} WHERE id = ?`;
    sql.execute(query, [event.eventDate, event.eventDate, userId, itemId], (err, rows) => {
        if (err) return callback(err);
        callback(null, rows[0]);
    });
}

// מחזיר את הבעיה שמונעת את השמירה בתור { status, error }, או null אם אפשר לשמור
function findSaveProblem(type, catalogItem, event) {
    if (!catalogItem) return { status: 404, error: 'הבחירה לא נמצאה' };
    if (!catalogItem.isFree) return { status: 409, error: TAKEN_MESSAGES[type] };

    const { minGuests, maxGuests } = catalogItem;
    if (type === 'venue' && (event.guestsCount < minGuests || event.guestsCount > maxGuests)) {
        return { status: 409, error: `האולם מתאים ל-${minGuests} עד ${maxGuests} אורחים בלבד` };
    }
    return null;
}

// מחליט איך לשמור, לפי מה שכבר שמור באירוע.
// מחזיר { query, params } או { problem }
function buildSaveQuery({ type, itemId, replaceId }, event, savedItems) {
    const { column } = TABLES[type];
    const sameItem = savedItems.find(item => item[column] === itemId);
    const savedVenue = savedItems.find(item => item.venue_id !== null);

    // הבחירה כבר שמורה: תופסים אותה מחדש בתאריך הנוכחי
    if (sameItem) {
        return { query: 'UPDATE event_items SET booked_date = ? WHERE id = ?', params: [event.eventDate, sameItem.id] };
    }
    if (replaceId !== undefined) {
        const replaced = savedItems.find(item => item.id === replaceId);
        if (!replaced || replaced[column] === null) {
            return { problem: { status: 404, error: 'הבחירה שרציתם להחליף לא נמצאה' } };
        }
        return {
            query: `UPDATE event_items SET ${column} = ?, booked_date = ? WHERE id = ?`,
            params: [itemId, event.eventDate, replaceId]
        };
    }
    if (type === 'venue' && savedVenue) {
        return { problem: { status: 409, error: 'כבר שמור אולם לאירוע. אפשר להחליף אותו' } };
    }
    return {
        query: `INSERT INTO event_items (event_id, ${column}, booked_date) VALUES (?, ?, ?)`,
        params: [event.id, itemId, event.eventDate]
    };
}

function saveItem(req, res, next) {
    const input = req.body || {};
    const problem = validateItemRequest(input);
    if (problem) return res.status(400).json(problem);

    const event = req.event;
    if (!isFutureDate(event.eventDate)) {
        return res.status(400).json({ error: 'נא לבחור תאריך אירוע עתידי לפני השמירה', field: 'eventDate' });
    }
    if (!event.guestsCount) {
        return res.status(400).json({ error: 'נא להזין מספר אורחים לפני השמירה', field: 'guestsCount' });
    }

    findCatalogItem(input, event, req.userId, (findError, catalogItem) => {
        if (findError) return next(findError);
        const saveProblem = findSaveProblem(input.type, catalogItem, event);
        if (saveProblem) return res.status(saveProblem.status).json({ error: saveProblem.error });

        sql.execute('SELECT id, venue_id, supplier_id FROM event_items WHERE event_id = ?', [event.id], (err, savedItems) => {
            if (err) return next(err);
            const save = buildSaveQuery(input, event, savedItems);
            if (save.problem) return res.status(save.problem.status).json({ error: save.problem.error });

            sql.execute(save.query, save.params, saveError => {
                // מישהו אחר שמר את אותה בחירה רגע לפנינו, ומפתח ה-UNIQUE חסם את השמירה
                if (saveError && saveError.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({ error: TAKEN_MESSAGES[input.type] });
                }
                if (saveError) return next(saveError);
                res.status(201).json({ saved: true });
            });
        });
    });
}

function removeItem(req, res, next) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'פרטי הבחירה אינם תקינים' });

    // event_id בתנאי מונע הסרה של בחירה מאירוע של אחרים
    sql.execute('DELETE FROM event_items WHERE id = ? AND event_id = ?', [id, req.event.id], (err, result) => {
        if (err) return next(err);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'הבחירה לא נמצאה באירוע שלך' });
        res.json({ removed: true });
    });
}

module.exports = { saveItem, removeItem };
