const express = require('express');
const router = express.Router();
const db = require('../db/db.js');

// שליפת אולמות עם בדיקת זמינות לפי תאריך (מול כל המשתמשים + תאריכי דמו)
router.get('/', (req, res) => {
    const { date, guests, maxBudget, regions, styles } = req.query;

    let query = `
        SELECT 
            v.id, v.name, v.location, v.region, v.region_name AS regionName,
            v.style, v.style_name AS styleName, v.min_guests AS minGuests,
            v.max_guests AS maxGuests, v.price_per_plate AS pricePerPlate,
            v.website, v.image
        FROM venues v
        WHERE 1=1
    `;
    const params = [];

    // סינון לפי כמות אורחים
    if (guests) {
        query += ' AND ? BETWEEN v.min_guests AND v.max_guests';
        params.push(Number(guests));
    }

    // סינון לפי תקציב מקסימלי לאולם
    if (maxBudget && guests) {
        query += ' AND (v.price_per_plate * ?) <= ?';
        params.push(Number(guests), Number(maxBudget));
    }

    // סינון לפי אזורים
    if (regions) {
        const regionArr = regions.split(',').filter(Boolean);
        if (regionArr.length > 0) {
            query += ` AND v.region IN (${regionArr.map(() => '?').join(',')})`;
            params.push(...regionArr);
        }
    }

    // סינון לפי סגנונות
    if (styles) {
        const styleArr = styles.split(',').filter(Boolean);
        if (styleArr.length > 0) {
            query += ` AND v.style IN (${styleArr.map(() => '?').join(',')})`;
            params.push(...styleArr);
        }
    }

    // בדיקת זמינות לפי תאריך מול כל ההזמנות של כלל המשתמשים + תאריכי דמו
    if (date) {
        query += `
            AND NOT EXISTS (
                SELECT 1 FROM demo_booked_dates d
                WHERE d.item_type = 'venue' AND d.item_id = v.id AND d.booked_date = ?
            )
            AND NOT EXISTS (
                SELECT 1 FROM event_items ei
                JOIN events e ON ei.event_id = e.id
                WHERE ei.item_type = 'venue' AND ei.item_id = v.id AND e.event_date = ?
            )
        `;
        params.push(date, date);
    }

    db.query(query, params, (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'שגיאה בשליפת אולמות' });
        }
        res.json(rows);
    });
});

module.exports = router;