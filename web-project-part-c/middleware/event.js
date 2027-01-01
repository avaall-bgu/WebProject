const sql = require('../db/db.js');

const NOT_LOGGED_IN = { error: 'כדי לנהל אירוע צריך להתחבר' };

function findEvent(userId, callback) {
    const query = `
        SELECT events.id, event_date AS eventDate, guests_count AS guestsCount, regions,
               total_budget AS totalBudget, event_members.role, owners.full_name AS ownerName
        FROM events
        JOIN event_members ON event_members.event_id = events.id
        JOIN users AS owners ON owners.id = events.owner_id
        WHERE event_members.user_id = ?`;

    sql.execute(query, [userId], (err, rows) => {
        if (err || rows.length === 0) return callback(err, null);
        const event = rows[0];
        event.regions = event.regions ? event.regions.split(',') : [];
        callback(null, event);
    });
}

// IGNORE: אם שתי בקשות הגיעו יחד והאירוע כבר נוצר, השנייה פשוט לא מוסיפה כלום
function createEvent(userId, callback) {
    sql.execute('INSERT IGNORE INTO events (owner_id) VALUES (?)', [userId], err => {
        if (err) return callback(err);
        const query = `
            INSERT IGNORE INTO event_members (event_id, user_id, role)
            SELECT id, owner_id, 'owner' FROM events WHERE owner_id = ?`;
        sql.execute(query, [userId], callback);
    });
}

// רץ לפני כל ה-Routes של האירוע, ושומר ב-req.event את האירוע של המשתמש המחובר.
// האירוע נמצא לפי ה-cookie ולא לפי מספר שהדפדפן שולח, ולכן אי אפשר לגשת לאירוע של אחרים
function loadMyEvent(req, res, next) {
    if (!req.userId) return res.status(401).json(NOT_LOGGED_IN);

    findEvent(req.userId, (err, event) => {
        if (err) return next(err);
        if (event) {
            req.event = event;
            return next();
        }

        // כניסה ראשונה: יוצרים למשתמש אירוע ריק
        createEvent(req.userId, createError => {
            if (createError) return next(createError);
            findEvent(req.userId, (findError, newEvent) => {
                if (findError) return next(findError);
                if (!newEvent) return res.status(401).json(NOT_LOGGED_IN); // המשתמש נמחק
                req.event = newEvent;
                next();
            });
        });
    });
}

// רצות אחרי loadMyEvent, לפני פעולות שלא כל משתתף רשאי לבצע

function requireEditor(req, res, next) {
    if (req.event.role === 'viewer') {
        return res.status(403).json({ error: 'יש לך הרשאת צפייה בלבד באירוע זה' });
    }
    next();
}

function requireOwner(req, res, next) {
    if (req.event.role !== 'owner') {
        return res.status(403).json({ error: 'רק מי שיצר את האירוע יכול לשתף אותו' });
    }
    next();
}

module.exports = { loadMyEvent, requireEditor, requireOwner };
