/* ==========================================
   sharing.js - משתתפי האירוע והזמנות (בעמוד "האירוע שלי")
   ========================================== */

const ROLE_NAMES = {
    owner: 'בעלים',
    partner: 'שותף/ה',
    viewer: 'צופה'
};

let sharedEvent = null;
let currentEmail = '';

function getInviteLink(code) {
    return `${window.location.origin}/join.html?code=${code}`;
}

/* מציג את הקישור בחלון, ומעתיק אותו בלחיצה */
async function showInviteLink(invite) {
    const link = getInviteLink(invite.code);
    const choices = [{ text: 'העתקת הקישור', value: 'copy' }];
    const choice = await showChoiceModal('קישור ההזמנה', `שלחו את הקישור אל ${invite.email}:\n${link}`, choices, 'סגירה');
    if (choice !== 'copy') return;
    try {
        await navigator.clipboard.writeText(link);
        showToast('הקישור הועתק', 'success');
    } catch {
        showToast('הדפדפן לא אישר להעתיק. סמנו את הקישור בחלון והעתיקו אותו', 'warning');
        showInviteLink(invite);
    }
}

/* ---------- טבלת המשתתפים ---------- */

/* השמות והמיילים הוקלדו על ידי משתמשים, ולכן נכנסים עם textContent ולא כ-HTML */
function createSharingRow(name, role, buttons) {
    const row = document.createElement('tr');
    row.innerHTML = '<td></td><td></td><td></td>';
    row.children[0].textContent = name;
    row.children[1].textContent = role;
    buttons.forEach(({ text, onClick }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-outline btn-sm';
        button.textContent = text;
        button.addEventListener('click', onClick);
        row.children[2].append(button, ' ');
    });
    return row;
}

function createMemberRow(member) {
    const isMe = member.email === currentEmail;
    const buttons = [];
    if (sharedEvent.role === 'owner' && !isMe) {
        buttons.push({ text: 'הסרת גישה', onClick: () => removeAccess(member) });
    }
    if (sharedEvent.role !== 'owner' && isMe) {
        buttons.push({ text: 'יציאה מהאירוע', onClick: () => leaveEvent(member) });
    }
    return createSharingRow(`${member.name} (${member.email})`, ROLE_NAMES[member.role], buttons);
}

function createInviteRow(invite) {
    return createSharingRow(invite.email, `${ROLE_NAMES[invite.role]}, ממתין להצטרפות`, [
        { text: 'הצגת קישור', onClick: () => showInviteLink(invite) },
        { text: 'ביטול הזמנה', onClick: () => runAndRefresh(() => API.cancelInvite(invite.id), 'ההזמנה בוטלה') }
    ]);
}

async function showMembers() {
    try {
        const { members, invites } = await API.getMembers();
        const rows = [...members.map(createMemberRow), ...invites.map(createInviteRow)];
        document.getElementById('members-tbody').replaceChildren(...rows);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ---------- פעולות ---------- */

async function runAndRefresh(action, successMessage) {
    try {
        await action();
        showToast(successMessage, 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
    await showMembers();
}

async function removeAccess(member) {
    const message = `${member.name} לא יוכל/תוכל יותר לראות את האירוע.`;
    if (!await showConfirmModal('הסרת גישה', message, 'הסרה', 'ביטול')) return;
    await runAndRefresh(() => API.removeMember(member.id), 'הגישה הוסרה');
}

async function leaveEvent(member) {
    const message = 'לא תוכלו יותר לראות את האירוע המשותף, ויהיה לכם אירוע חדש משלכם.';
    if (!await showConfirmModal('יציאה מהאירוע', message, 'יציאה', 'ביטול')) return;
    try {
        await API.removeMember(member.id);
        window.location.reload();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function submitInvite(e) {
    e.preventDefault();
    const form = e.target;
    const emailInput = document.getElementById('invite-email');
    const email = emailInput.value.trim();
    clearFormErrors(form);
    if (!isValidEmail(email)) return showDynamicError(emailInput, 'נא להזין כתובת אימייל תקינה');

    try {
        const invite = await API.createInvite({ email, role: document.getElementById('invite-role').value });
        closeShareWindow();
        await showMembers();
        await showInviteLink(invite);
    } catch (err) {
        showDynamicError(emailInput, err.message);
    }
}

function closeShareWindow() {
    const form = document.getElementById('share-form');
    clearFormErrors(form);
    form.reset();
    document.getElementById('share-modal').classList.add('hidden');
}

function setupShareWindow() {
    const modal = document.getElementById('share-modal');
    const openButton = document.getElementById('open-share-modal');
    openButton.classList.remove('hidden');
    openButton.addEventListener('click', () => modal.classList.remove('hidden'));
    document.getElementById('close-share-modal').addEventListener('click', closeShareWindow);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeShareWindow(); });
    document.getElementById('share-form').addEventListener('submit', submitInvite);
}

/* נקראת מ-my-event.js אחרי שהאירוע נטען */
async function startSharing(event) {
    sharedEvent = event;
    currentEmail = (await getCurrentUser()).email;

    const note = document.getElementById('sharing-note');
    if (event.role === 'owner') {
        note.textContent = 'אפשר להזמין שותף/ה לעריכה מלאה, או בני משפחה לצפייה בלבד.';
        setupShareWindow();
    } else {
        const access = event.role === 'viewer' ? 'יש לך הרשאת צפייה בלבד' : 'אפשר לערוך את כל פרטי האירוע';
        note.textContent = `זה האירוע של ${event.ownerName}. ${access}.`;
    }
    await showMembers();
}
