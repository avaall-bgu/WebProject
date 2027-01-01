// כתובת API שלא קיימת
function handleUnknownRoute(req, res) {
    res.status(404).json({ error: 'הכתובת המבוקשת לא נמצאה' });
}

// כל השגיאות מגיעות לכאן. הפרטים נרשמים בשרת בלבד ולא נשלחים למשתמש.
// Express מזהה פונקציית שגיאות לפי ארבעת הפרמטרים שלה
function handleErrors(err, req, res, next) {
    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ error: 'הבקשה אינה תקינה' });
    }
    console.error(err);
    res.status(500).json({ error: 'אירעה שגיאה בשרת. נסו שוב מאוחר יותר' });
}

module.exports = { handleUnknownRoute, handleErrors };
