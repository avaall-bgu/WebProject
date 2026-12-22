const express = require('express');
const router = express.Router();
const db = require('../db/db.js');

// הרשמה
router.post('/register', (req, res) => {
    const { name, email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || '').trim();

    if (!cleanName || !cleanEmail || !password || password.length < 6) {
        return res.status(400).json({ error: 'נא למלא את כל השדות (סיסמה של לפחות 6 תווים)' });
    }

    // בדיקה אם האימייל כבר קיים
    db.query('SELECT id FROM users WHERE email = ?', [cleanEmail], (err, rows) => {
        if (err) return res.status(500).json({ error: 'שגיאה בבדיקת המשתמש' });
        if (rows.length > 0) {
            return res.status(409).json({ error: 'קיים כבר משתמש הרשום עם כתובת אימייל זו' });
        }

        // הוספת המשתמש
        db.query(
            'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
            [cleanName, cleanEmail, password],
            (insertErr, result) => {
                if (insertErr) return res.status(500).json({ error: 'שגיאה ביצירת המשתמש' });

                const userId = result.insertId;
                // יצירת רשומת אירוע ברירת מחדל למשתמש החדש
                db.query('INSERT INTO events (user_id, total_budget) VALUES (?, 250000)', [userId], (evErr) => {
                    if (evErr) return res.status(500).json({ error: 'שגיאה ביצירת האירוע' });

                    res.status(201).json({
                        message: 'ההרשמה הושלמה בהצלחה',
                        user: { id: userId, name: cleanName, email: cleanEmail }
                    });
                });
            }
        );
    });
});

// התחברות
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
        return res.status(400).json({ error: 'נא להזין אימייל וסיסמה' });
    }

    db.query(
        'SELECT id, full_name, email, password FROM users WHERE email = ?',
        [cleanEmail],
        (err, rows) => {
            if (err) return res.status(500).json({ error: 'שגיאת שרת בהתחברות' });
            if (rows.length === 0 || rows[0].password !== password) {
                return res.status(401).json({ error: 'כתובת האימייל או הסיסמה שגויים' });
            }

            const user = rows[0];
            res.json({
                message: 'התחברת בהצלחה',
                user: { id: user.id, name: user.full_name, email: user.email }
            });
        }
    );
});

module.exports = router;