// כל פונקציה מחזירה { error, field } אם יש בעיה בקלט, או null אם הכול תקין

function isText(value) {
    return typeof value === 'string' && value.trim() !== '';
}

function isValidEmail(email) {
    return isText(email) && email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validateRegister({ name, email, password }) {
    if (!isText(name) || name.trim().length > 100) {
        return { error: 'נא להזין שם מלא (עד 100 תווים)', field: 'name' };
    }
    if (!isValidEmail(email)) {
        return { error: 'נא להזין כתובת אימייל תקינה', field: 'email' };
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
        return { error: 'הסיסמה חייבת להכיל בין 6 ל-100 תווים', field: 'password' };
    }
    return null;
}

function validateLogin({ email, password }) {
    if (!isValidEmail(email)) {
        return { error: 'נא להזין כתובת אימייל תקינה', field: 'email' };
    }
    if (typeof password !== 'string' || password === '') {
        return { error: 'נא להזין סיסמה', field: 'password' };
    }
    return null;
}

module.exports = { validateRegister, validateLogin };
