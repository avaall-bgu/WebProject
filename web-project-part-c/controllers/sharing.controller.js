const crypto = require('node:crypto');
const sql = require('../db/db.js');
const { validateInvite } = require('../validation/sharing.validation.js');

const INVITE_NOT_FOUND = { error: 'ההזמנה אינה בתוקף, או שכבר השתמשו בה' };

/* ---------- רשימת המשתתפים ---------- */

// ההזמנות הפתוחות כוללות את קוד ההצטרפות, ולכן רק הבעלים מקבל אותן
function getMembers(req, res, next) {
    const membersQuery = `
        SELECT users.id, full_name AS name, email, role
        FROM event_members
        JOIN users ON users.id = event_members.user_id
        WHERE event_id = ?
        ORDER BY role, full_name`;

    sql.execute(membersQuery, [req.event.id], (err, members) => {
        if (err) return next(err);
        if (req.event.role !== 'owner') return res.json({ members, invites: [] });

        const invitesQuery = 'SELECT id, email, role, code FROM event_invites WHERE event_id = ? ORDER BY id';
        sql.execute(invitesQuery, [req.event.id], (invitesError, invites) => {
            if (invitesError) return next(invitesError);
            res.json({ members, invites });
        });
    });
}

/* ---------- פעולות של הבעלים ---------- */

// הזמנה חוזרת לאותו מייל מחליפה את ההזמנה הקודמת, והקישור הישן מפסיק לעבוד
function createInvite(req, res, next) {
    const input = req.body || {};
    const problem = validateInvite(input);
    if (problem) return res.status(400).json(problem);

    const email = input.email.trim().toLowerCase();
    const memberQuery = `
        SELECT 1 FROM event_members
        JOIN users ON users.id = event_members.user_id
        WHERE event_id = ? AND email = ?`;

    sql.execute(memberQuery, [req.event.id, email], (err, rows) => {
        if (err) return next(err);
        if (rows.length > 0) {
            return res.status(409).json({ error: 'כתובת האימייל הזו כבר משתתפת באירוע', field: 'email' });
        }

        const code = crypto.randomBytes(16).toString('hex'); // קוד אקראי שאי אפשר לנחש
        const query = `
            INSERT INTO event_invites (event_id, email, role, code) VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE role = ?, code = ?`;
        sql.execute(query, [req.event.id, email, input.role, code, input.role, code], saveError => {
            if (saveError) return next(saveError);
            res.status(201).json({ email, role: input.role, code });
        });
    });
}

function cancelInvite(req, res, next) {
    const query = 'DELETE FROM event_invites WHERE id = ? AND event_id = ?';
    sql.execute(query, [Number(req.params.id) || 0, req.event.id], (err, result) => {
        if (err) return next(err);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'ההזמנה לא נמצאה' });
        res.json({ removed: true });
    });
}

// הבעלים יכול להסיר כל משתתף, ומשתתף יכול להסיר רק את עצמו. את הבעלים אי אפשר להסיר
function removeMember(req, res, next) {
    const memberId = Number(req.params.id) || 0;
    if (req.event.role !== 'owner' && memberId !== req.userId) {
        return res.status(403).json({ error: 'רק מי שיצר את האירוע יכול להסיר משתתפים' });
    }

    const query = "DELETE FROM event_members WHERE event_id = ? AND user_id = ? AND role <> 'owner'";
    sql.execute(query, [req.event.id, memberId], (err, result) => {
        if (err) return next(err);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'המשתתף לא נמצא באירוע' });
        res.json({ removed: true });
    });
}

/* ---------- הצטרפות דרך קישור ---------- */

function findInvite(code, callback) {
    const query = `
        SELECT event_invites.email, role, users.full_name AS ownerName
        FROM event_invites
        JOIN events ON events.id = event_invites.event_id
        JOIN users ON users.id = events.owner_id
        WHERE code = ?`;
    sql.execute(query, [code], (err, rows) => callback(err, rows && rows[0]));
}

// מה שמוצג לפני ההצטרפות, גם למי שעדיין לא התחבר
function getInvite(req, res, next) {
    findInvite(req.params.code, (err, invite) => {
        if (err) return next(err);
        if (!invite) return res.status(404).json(INVITE_NOT_FOUND);
        res.json({ ownerName: invite.ownerName, role: invite.role });
    });
}

// כל משתמש שייך לאירוע אחד. אירוע ריק משלו נמחק כשהוא מצטרף לאירוע של אחרים
function leaveEmptyEvent(userId, callback) {
    const deleteQuery = `
        DELETE FROM events
        WHERE owner_id = ?
        AND NOT EXISTS (SELECT 1 FROM event_items WHERE event_id = events.id)
        AND NOT EXISTS (SELECT 1 FROM event_invites WHERE event_id = events.id)
        AND NOT EXISTS (SELECT 1 FROM event_members WHERE event_id = events.id AND user_id <> events.owner_id)`;

    sql.execute(deleteQuery, [userId], err => {
        if (err) return callback(err);
        sql.execute('SELECT 1 FROM event_members WHERE user_id = ?', [userId], (checkError, rows) => {
            if (checkError) return callback(checkError);
            callback(null, rows.length === 0);
        });
    });
}

function addMember(code, userId, callback) {
    const query = `
        INSERT INTO event_members (event_id, user_id, role)
        SELECT event_id, ?, role FROM event_invites WHERE code = ?`;
    sql.execute(query, [userId, code], (err, result) => {
        if (err) return callback(err);
        // ההזמנה בוטלה רגע לפני ההצטרפות
        if (result.affectedRows === 0) return callback(null, false);
        sql.execute('DELETE FROM event_invites WHERE code = ?', [code], deleteError => callback(deleteError, true));
    });
}

function acceptInvite(req, res, next) {
    if (!req.userId) return res.status(401).json({ error: 'כדי להצטרף לאירוע צריך להתחבר' });
    const { code } = req.params;

    findInvite(code, (err, invite) => {
        if (err) return next(err);
        if (!invite) return res.status(404).json(INVITE_NOT_FOUND);

        sql.execute('SELECT email FROM users WHERE id = ?', [req.userId], (userError, users) => {
            if (userError) return next(userError);
            if (users.length === 0 || users[0].email !== invite.email) {
                return res.status(403).json({ error: 'ההזמנה נשלחה לכתובת אימייל אחרת. התחברו עם הכתובת שאליה נשלחה' });
            }

            leaveEmptyEvent(req.userId, (leaveError, canJoin) => {
                if (leaveError) return next(leaveError);
                if (!canJoin) {
                    return res.status(409).json({ error: 'יש לכם כבר אירוע עם בחירות או משתתפים, ואפשר להשתתף באירוע אחד בלבד' });
                }
                addMember(code, req.userId, (addError, isAdded) => {
                    if (addError) return next(addError);
                    if (!isAdded) return res.status(404).json(INVITE_NOT_FOUND);
                    res.json({ joined: true });
                });
            });
        });
    });
}

module.exports = { getMembers, createInvite, cancelInvite, removeMember, getInvite, acceptInvite };
