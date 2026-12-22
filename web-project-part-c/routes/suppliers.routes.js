const express = require('express');
const router = express.Router();
const db = require('../db/db.js');

// שליפת ספקים עם בדיקת זמינות לפי תאריך מול כל ההזמנות של כלל המשתמשים
router.get('/', (req, res) => {
    const { date, categories, regions, guests, minBudget, maxBudget } = req.query;

    let query = `
        SELECT 
            s.id, s.name, s.category, s.category_name AS categoryName,
            s.regions, s.description, s.price, s.price_per_plate AS pricePerPlate,
            s.rating, s.image
        FROM suppliers s
        WHERE 1=1
    `;
    const params = [];

    // סינון לפי קטגוריות
    if (categories) {
        const catArr = categories.split(',').filter(Boolean);
        if (catArr.length > 0) {
            query += ` AND s.category IN (${catArr.map(() => '?').join(',')})`;
            params.push(...catArr);
        }
    }

    // בדיקת זמינות לפי תאריך מול כל ההזמנות של כלל המשתמשים + תאריכי דמו
    if (date) {
        query += `
            AND NOT EXISTS (
                SELECT 1 FROM demo_booked_dates d
                WHERE d.item_type = 'supplier' AND d.item_id = s.id AND d.booked_date = ?
            )
            AND NOT EXISTS (
                SELECT 1 FROM event_items ei
                JOIN events e ON ei.event_id = e.id
                WHERE ei.item_type = 'supplier' AND ei.item_id = s.id AND e.event_date = ?
            )
        `;
        params.push(date, date);
    }

    db.query(query, params, (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'שגיאה בשליפת ספקים' });
        }

        const guestsNum = guests ? Number(guests) : null;
        const minB = minBudget !== undefined && minBudget !== '' ? Number(minBudget) : 0;
        const maxB = maxBudget !== undefined && maxBudget !== '' ? Number(maxBudget) : Infinity;
        const regionArr = regions ? regions.split(',').filter(Boolean) : [];

        // המרת מחרוזת האזורים למערך וסינון אזור/תקציב (כולל חישוב קייטרינג לפי כמות אורחים)
        const filtered = rows
            .map(s => ({
                ...s,
                regions: s.regions ? s.regions.split(',') : []
            }))
            .filter(s => {
                if (regionArr.length > 0 && !s.regions.some(r => regionArr.includes(r))) {
                    return false;
                }
                const finalPrice = (s.category === 'catering' && guestsNum && s.pricePerPlate)
                    ? s.pricePerPlate * guestsNum
                    : s.price;
                return finalPrice >= minB && finalPrice <= maxB;
            });

        res.json(filtered);
    });
});

module.exports = router;