const COOKIE_NAME = 'wedding_user';

// רץ לפני כל ה-Routes ושומר ב-req.userId את המשתמש המחובר, או null אם אין כזה
function identifyUser(req, res, next) {
    req.userId = Number(req.signedCookies[COOKIE_NAME]) || null;
    next();
}

module.exports = { COOKIE_NAME, identifyUser };
