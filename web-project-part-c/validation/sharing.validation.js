const { isValidEmail } = require('./rules.js');

const ROLES = ['partner', 'viewer'];

function validateInvite({ email, role }) {
    if (!isValidEmail(email)) return { error: 'נא להזין כתובת אימייל תקינה', field: 'email' };
    if (!ROLES.includes(role)) return { error: 'נא לבחור תפקיד: שותף/ה או צופה', field: 'role' };
    return null;
}

module.exports = { validateInvite };
