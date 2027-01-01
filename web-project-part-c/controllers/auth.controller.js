const sql = require('../db/db.js');
const { hashPassword, checkPassword } = require('../utils/password.js');
const { validateRegister, validateLogin } = require('../validation/auth.validation.js');

const COOKIE_NAME = 'wedding_user';
const COOKIE_OPTIONS = {
    httpOnly: true,     // קוד JavaScript בדפדפן לא יכול לקרוא את ה-cookie
    sameSite: 'strict', // ה-cookie לא נשלח בבקשות שמגיעות מאתרים אחרים
    signed: true        // השרת חותם על הערך, ולכן אי אפשר לזייף מספר משתמש
};
const WEEK = 7 * 24 * 60 * 60 * 1000;

function setLoginCookie(res, userId) {
    res.cookie(COOKIE_NAME, String(userId), { ...COOKIE_OPTIONS, maxAge: WEEK });
}

function register(req, res, next) {
    const input = req.body || {};
    const problem = validateRegister(input);
    if (problem) return res.status(400).json(problem);

    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();

    hashPassword(input.password, (hashError, passwordHash) => {
        if (hashError) return next(hashError);

        const query = 'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)';
        sql.execute(query, [name, email, passwordHash], (err, result) => {
            // המייל מוגדר כ-UNIQUE, ולכן בסיס הנתונים דוחה מייל שכבר רשום
            if (err && err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ error: 'קיים כבר משתמש הרשום עם כתובת אימייל זו', field: 'email' });
            }
            if (err) return next(err);

            setLoginCookie(res, result.insertId);
            res.status(201).json({ user: { name, email } });
        });
    });
}

function login(req, res, next) {
    const input = req.body || {};
    const problem = validateLogin(input);
    if (problem) return res.status(400).json(problem);

    const email = input.email.trim().toLowerCase();
    // אותה הודעה למייל לא רשום ולסיסמה שגויה, כדי לא לגלות אילו מיילים רשומים
    const wrongDetails = { error: 'כתובת האימייל או הסיסמה שגויים', field: 'password' };

    sql.execute('SELECT id, full_name, password_hash FROM users WHERE email = ?', [email], (err, rows) => {
        if (err) return next(err);
        if (rows.length === 0) return res.status(401).json(wrongDetails);

        const user = rows[0];
        checkPassword(input.password, user.password_hash, (checkError, isCorrect) => {
            if (checkError) return next(checkError);
            if (!isCorrect) return res.status(401).json(wrongDetails);

            setLoginCookie(res, user.id);
            res.json({ user: { name: user.full_name, email } });
        });
    });
}

function logout(req, res) {
    res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
    res.json({ user: null });
}

// מחזיר את המשתמש המחובר, או null אם אף אחד לא מחובר
function getCurrentUser(req, res, next) {
    const userId = req.signedCookies[COOKIE_NAME];
    if (!userId) return res.json({ user: null });

    sql.execute('SELECT full_name, email FROM users WHERE id = ?', [userId], (err, rows) => {
        if (err) return next(err);
        if (rows.length === 0) return res.json({ user: null });
        res.json({ user: { name: rows[0].full_name, email: rows[0].email } });
    });
}

module.exports = { register, login, logout, getCurrentUser };
