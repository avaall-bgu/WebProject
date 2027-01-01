/* ==========================================
   join.js - הצטרפות לאירוע משותף דרך קישור הזמנה
   ========================================== */

const inviteCode = new URLSearchParams(window.location.search).get('code') || '';

function showJoinMessage(message) {
    document.getElementById('join-message').textContent = message;
}

async function joinEvent(button) {
    if (!await getCurrentUser()) return goToLogin();

    button.disabled = true;
    try {
        await API.acceptInvite(inviteCode);
        showToast('הצטרפת לאירוע בהצלחה!', 'success');
        setTimeout(() => { window.location.href = 'my-event.html'; }, 800);
    } catch (err) {
        showJoinMessage(err.message);
        button.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const { ownerName, role } = await API.getInvite(inviteCode);
        const access = role === 'viewer' ? 'כצופה (צפייה בלבד)' : 'כשותף/ה (עריכה מלאה)';
        showJoinMessage(`${ownerName} מזמין/ה אותך להצטרף לאירוע ${access}.`);

        const button = document.getElementById('join-btn');
        button.classList.remove('hidden');
        button.addEventListener('click', () => joinEvent(button));
    } catch (err) {
        showJoinMessage(inviteCode ? err.message : 'הקישור אינו שלם. בקשו קישור חדש');
    }
});
