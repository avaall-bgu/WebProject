const express = require('express');
const router = express.Router();
const db = require('../db/db.js');

// שליפת פרטי האירוע והפריטים השמורים של המשתמש
router.get('/:userId', (req, res) => {
    const userId = req.params.userId;

    db.query(
        'SELECT id, event_date, guests_count, regions, total_budget FROM events WHERE user_id = ?',
        [userId],
        (err, eventRows) => {
            if (err) return res.status(500).json({ error: 'שגיאה בשליפת האירוע' });
            if (eventRows.length === 0) return res.status(404).json({ error: 'אירוע לא נמצא' });

            const event = eventRows[0];
            db.query(
                `SELECT id, item_type AS type, item_id AS itemId, category_name AS categoryName,
                        item_name AS name, details, price
                 FROM event_items WHERE event_id = ?`,
                [event.id],
                (itemsErr, items) => {
                    if (itemsErr) return res.status(500).json({ error: 'שגיאה בשליפת פריטי האירוע' });

                    res.json({
                        event: {
                            id: event.id,
                            eventDate: event.event_date ? event.event_date.toISOString().split('T')[0] : '',
                            guestsCount: event.guests_count,
                            regions: event.regions ? event.regions.split(',') : [],
                            totalBudget: event.total_budget
                        },
                        items
                    });
                }
            );
        }
    );
});

// עדכון פרטי האירוע (תאריך / אורחים / אזורים / תקציב)
router.put('/:userId', (req, res) => {
    const userId = req.params.userId;
    const { eventDate, guestsCount, regions, totalBudget } = req.body;

    const regionsStr = Array.isArray(regions) ? regions.join(',') : regions;

    db.query(
        `UPDATE events 
         SET event_date = COALESCE(?, event_date),
             guests_count = COALESCE(?, guests_count),
             regions = COALESCE(?, regions),
             total_budget = COALESCE(?, total_budget)
         WHERE user_id = ?`,
        [eventDate || null, guestsCount || null, regionsStr || null, totalBudget || null, userId],
        (err) => {
            if (err) return res.status(500).json({ error: 'שגיאה בעדכון פרטי האירוע' });
            res.json({ message: 'פרטי האירוע עודכנו בהצלחה' });
        }
    );
});

// הוספת אולם או ספק לאירוע (כולל בדיקת זמינות כפולה בצד השרת מול משתמשים אחרים!)
router.post('/:userId/items', (req, res) => {
    const userId = req.params.userId;
    const { type, itemId, categoryName, name, details, price, eventDate, replaceExistingId } = req.body;

    // שלב 1: בדיקת זמינות מול כל ההזמנות של משתמשים אחרים
    const checkQuery = `
        SELECT 1 FROM event_items ei
        JOIN events e ON ei.event_id = e.id
        WHERE ei.item_type = ? AND ei.item_id = ? AND e.event_date = ? AND e.user_id != ?
        UNION
        SELECT 1 FROM demo_booked_dates d
        WHERE d.item_type = ? AND d.item_id = ? AND d.booked_date = ?
    `;

    db.query(
        checkQuery,
        [type, itemId, eventDate, userId, type, itemId, eventDate],
        (checkErr, conflicts) => {
            if (checkErr) return res.status(500).json({ error: 'שגיאה בבדיקת זמינות' });
            if (eventDate && conflicts.length > 0) {
                return res.status(409).json({
                    error: 'מצטערים, הפריט כבר תפוס בתאריך זה (אצל משתמש אחר או בהזמנה קיימת).'
                });
            }

            // שלב 2: שליפת event_id של המשתמש
            db.query('SELECT id FROM events WHERE user_id = ?', [userId], (evErr, evRows) => {
                if (evErr || evRows.length === 0) return res.status(500).json({ error: 'אירוע לא נמצא' });
                const eventId = evRows[0].id;

                const insertItem = () => {
                    db.query(
                        `INSERT INTO event_items (event_id, item_type, item_id, category_name, item_name, details, price)
                         VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        [eventId, type, itemId, categoryName, name, details, price],
                        (insErr, result) => {
                            if (insErr) return res.status(500).json({ error: 'שגיאה בשמירת הפריט' });
                            res.status(201).json({ message: 'הפריט נשמר בהצלחה', id: result.insertId });
                        }
                    );
                };

                // אם שומרים אולם חדש - מחליף את האולם הקודם אוטומטית
                if (type === 'venue') {
                    db.query("DELETE FROM event_items WHERE event_id = ? AND item_type = 'venue'", [eventId], insertItem);
                } else if (replaceExistingId) {
                    db.query("DELETE FROM event_items WHERE event_id = ? AND id = ?", [eventId, replaceExistingId], insertItem);
                } else {
                    insertItem();
                }
            });
        }
    );
});

// הסרת פריט מהאירוע
router.delete('/:userId/items/:rowId', (req, res) => {
    const { userId, rowId } = req.params;
    db.query(
        `DELETE ei FROM event_items ei
         JOIN events e ON ei.event_id = e.id
         WHERE ei.id = ? AND e.user_id = ?`,
        [rowId, userId],
        (err) => {
            if (err) return res.status(500).json({ error: 'שגיאה בהסרת הפריט' });
            res.json({ message: 'הפריט הוסר בהצלחה' });
        }
    );
});

module.exports = router;