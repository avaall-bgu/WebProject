const sql = require('../db/db.js');
const { findEventItems, moveBookings } = require('../db/event-items.js');
const { findProblems } = require('../utils/conflicts.js');
const { readEventChanges } = require('../validation/event.validation.js');

function getEvent(req, res, next) {
    const { id, eventDate, guestsCount, regions, totalBudget } = req.event;
    const search = { eventId: id, guestsCount, date: eventDate, userId: req.userId };

    findEventItems(search, (err, rows) => {
        if (err) return next(err);

        const items = rows.map(item => ({
            id: item.id,
            type: item.type,
            itemId: item.itemId,
            name: item.name,
            category: item.category,
            categoryName: item.categoryName,
            pricePerPlate: item.pricePerPlate,
            price: item.price,
            minGuests: item.minGuests,
            maxGuests: item.maxGuests,
            problems: findProblems(item, req.event, item.bookedDate === eventDate)
        }));
        const usedBudget = items.reduce((sum, item) => sum + item.price, 0);
        res.json({ event: { eventDate, guestsCount, regions, totalBudget }, items, usedBudget });
    });
}

// משאיר רק פרטים ששונים ממה ששמור
function keepRealChanges(changes, event) {
    const entries = Object.entries(changes).filter(([name, value]) => String(value) !== String(event[name]));
    return Object.fromEntries(entries);
}

// הבחירות השמורות שלא יתאימו לאירוע אחרי השינוי
function findConflicts(items, changes) {
    return items
        .map(item => {
            const isDateOk = !changes.eventDate || item.isFree;
            return { name: item.name, categoryName: item.categoryName, problems: findProblems(item, changes, isDateOk) };
        })
        .filter(item => item.problems.length > 0);
}

// COALESCE משאיר את הערך הקיים בשדות שלא נשלחו
function saveChanges(event, changes, callback) {
    const query = `
        UPDATE events
        SET event_date = COALESCE(?, event_date), guests_count = COALESCE(?, guests_count),
            regions = COALESCE(?, regions), total_budget = COALESCE(?, total_budget)
        WHERE id = ?`;
    const regions = changes.regions ? changes.regions.join(',') : null;
    const params = [changes.eventDate || null, changes.guestsCount || null, regions, changes.totalBudget || null, event.id];

    sql.execute(query, params, err => {
        if (err || !changes.eventDate) return callback(err);
        moveBookings(event.id, changes.eventDate, callback);
    });
}

// אם השינוי פוגע בבחירות שמורות, השרת מחזיר 409 עם הרשימה שלהן.
// הדף שואל את המשתמש, ואם הוא מאשר שולח את הבקשה שוב עם confirmed: true
function updateEvent(req, res, next) {
    const body = req.body || {};
    const { problem, changes: sentChanges } = readEventChanges(body);
    if (problem) return res.status(400).json(problem);

    const changes = keepRealChanges(sentChanges, req.event);
    const search = {
        eventId: req.event.id,
        guestsCount: req.event.guestsCount,
        date: changes.eventDate || req.event.eventDate,
        userId: req.userId
    };

    findEventItems(search, (err, items) => {
        if (err) return next(err);

        const conflicts = findConflicts(items, changes);
        if (conflicts.length > 0 && body.confirmed !== true) {
            return res.status(409).json({ error: 'השינוי אינו מתאים לחלק מהבחירות השמורות', conflicts });
        }

        saveChanges(req.event, changes, saveError => {
            if (saveError) return next(saveError);
            res.json({ updated: true });
        });
    });
}

module.exports = { getEvent, updateEvent };
