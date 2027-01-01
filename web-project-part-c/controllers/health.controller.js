const sql = require('../db/db.js');

// בדיקה שהשרת פועל ושבסיס הנתונים עונה
function checkHealth(req, res, next) {
    sql.query('SELECT COUNT(*) AS venues FROM venues', (err, rows) => {
        if (err) return next(err);
        res.json({ status: 'ok', venues: rows[0].venues });
    });
}

module.exports = { checkHealth };
