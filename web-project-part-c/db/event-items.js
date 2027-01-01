const sql = require('./db.js');
const { freeOnDateCondition } = require('./availability.js');

// מחזיר את כל הבחירות השמורות של האירוע.
// המחיר מחושב לפי מספר האורחים, ו-isFree אומר אם הבחירה פנויה בתאריך date
function findEventItems({ eventId, guestsCount, date, userId }, callback) {
    const query = `
        SELECT item.id, item.booked_date AS bookedDate,
               IF(item.venue_id IS NULL, 'supplier', 'venue') AS type,
               COALESCE(venues.id, suppliers.id) AS itemId,
               COALESCE(venues.name, suppliers.name) AS name,
               COALESCE(suppliers.category, 'venue') AS category,
               COALESCE(suppliers.category_name, 'אולם') AS categoryName,
               COALESCE(venues.region, suppliers.regions) AS regions,
               COALESCE(venues.price_per_plate, suppliers.price_per_plate) AS pricePerPlate,
               COALESCE(venues.price_per_plate * ?, suppliers.price_per_plate * ?, suppliers.price, 0) AS price,
               venues.min_guests AS minGuests, venues.max_guests AS maxGuests,
               (${freeOnDateCondition('venue_id', 'item.venue_id')}
                AND ${freeOnDateCondition('supplier_id', 'item.supplier_id')}) AS isFree
        FROM event_items AS item
        LEFT JOIN venues ON venues.id = item.venue_id
        LEFT JOIN suppliers ON suppliers.id = item.supplier_id
        WHERE item.event_id = ?
        ORDER BY item.venue_id IS NULL, suppliers.category, item.id`;
    const params = [guestsCount, guestsCount, date, date, userId, date, date, userId, eventId];

    sql.execute(query, params, (err, rows) => {
        if (err) return callback(err);
        callback(null, rows.map(item => ({
            ...item,
            regions: item.regions.split(','),
            isFree: item.isFree === 1
        })));
    });
}

// מעביר את כל הבחירות של האירוע לתאריך החדש.
// קודם משחררים את כולן, ואז תופסים רק את מה שפנוי. מה שתפוס נשאר ברשימה בלי תאריך
function moveBookings(eventId, newDate, callback) {
    sql.execute('UPDATE event_items SET booked_date = NULL WHERE event_id = ?', [eventId], err => {
        if (err) return callback(err);

        // IGNORE מדלג על בחירה שאירוע אחר כבר תפס בתאריך הזה (מפתח ה-UNIQUE)
        const query = `
            UPDATE IGNORE event_items SET booked_date = ?
            WHERE event_id = ? AND NOT EXISTS (
                SELECT 1 FROM blocked_dates
                WHERE blocked_date = ?
                AND (blocked_dates.venue_id = event_items.venue_id
                     OR blocked_dates.supplier_id = event_items.supplier_id)
            )`;
        sql.execute(query, [newDate, eventId, newDate], callback);
    });
}

module.exports = { findEventItems, moveBookings };
