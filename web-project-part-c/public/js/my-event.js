document.addEventListener('DOMContentLoaded', async () => {
    const user = await getCurrentUser();
    if (!user) {
        showToast('כדי לצפות באירוע שלך צריך להתחבר', 'warning');
        setTimeout(() => { window.location.replace('auth.html'); }, 900);
        return;
    }

    const tbody = document.getElementById('my-event-tbody');

    async function loadMyEvent() {
        try {
            const { event, items } = await API.getEvent(user.id);
            renderMyEvent(event, items);
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    function renderMyEvent(event, items) {
        document.getElementById('my-event-date-display').textContent = event.eventDate
            ? `תאריך החתונה הנבחר: ${formatDisplayDate(event.eventDate)}`
            : 'טרם נבחר תאריך לאירוע';

        document.getElementById('my-event-region-display').textContent = event.regions.length > 0
            ? `אזור האירוע: ${event.regions.map(r => REGION_NAMES[r] || r).join(', ')}`
            : 'טרם נבחר אזור לאירוע';

        document.getElementById('my-event-guests-display').textContent = event.guestsCount
            ? `מספר אורחים מוזמנים: ${event.guestsCount.toLocaleString()} אורחים`
            : 'טרם הוזן מספר אורחים';

        let usedBudget = 0;
        tbody.innerHTML = '';

        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center">עדיין לא שמרת אולם או ספקים. <a href="search-venue.html" class="btn-link">לחצו לחיפוש אולם</a></td></tr>`;
        } else {
            for (const item of items) {
                usedBudget += item.price;
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${item.categoryName}</td>
                    <td>${item.name}</td>
                    <td>${item.details || '-'}</td>
                    <td>₪${item.price.toLocaleString()}</td>
                    <td><button type="button" class="btn btn-outline btn-sm remove-item-btn" data-id="${item.id}">הסרה</button></td>
                `;
                tbody.appendChild(tr);
            }
        }

        const total = event.totalBudget || 250000;
        const remaining = total - usedBudget;
        const pct = Math.min(Math.max((usedBudget / total) * 100, 0), 100);

        document.getElementById('total-budget-val').textContent = `₪${total.toLocaleString()}`;
        document.getElementById('used-budget-val').textContent = `₪${usedBudget.toLocaleString()}`;
        document.getElementById('remaining-budget-val').textContent = `₪${remaining.toLocaleString()}`;
        const bar = document.getElementById('budget-progress-bar');
        bar.style.width = `${pct}%`;
        bar.style.backgroundColor = remaining < 0 ? 'var(--danger-color)' : 'var(--primary-color)';
        document.getElementById('budget-warning-msg').classList.toggle('hidden', remaining >= 0);
    }

    tbody.addEventListener('click', async (e) => {
        const btn = e.target.closest('.remove-item-btn');
        if (!btn) return;
        const confirmed = await showConfirmModal('הסרת פריט', 'האם להסיר את הפריט מהאירוע שלך?', 'הסרה', 'ביטול');
        if (!confirmed) return;

        try {
            await API.deleteEventItem(user.id, btn.dataset.id);
            showToast('הפריט הוסר בהצלחה', 'success');
            await loadMyEvent();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    // פתיחה וסגירה של מודאלים לעריכת תקציב / תאריך / אורחים / אזור
    function bindModal(modalId, openId, closeId) {
        const modal = document.getElementById(modalId);
        const openBtn = document.getElementById(openId);
        const closeBtn = document.getElementById(closeId);
        if (openBtn) openBtn.addEventListener('click', () => modal.classList.remove('hidden'));
        if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
        if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    }

    bindModal('budget-modal', 'open-budget-modal', 'close-budget-modal');
    bindModal('date-modal', 'open-date-modal', 'close-date-modal');
    bindModal('guests-modal', 'open-guests-modal', 'close-guests-modal');
    bindModal('region-modal', 'open-region-modal', 'close-region-modal');

    document.getElementById('edit-budget-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = Number(document.getElementById('new-total-budget').value);
        if (!val || val < 1000) return showToast('נא להזין תקציב של לפחות ₪1,000', 'error');
        await API.updateEvent(user.id, { totalBudget: val });
        document.getElementById('budget-modal').classList.add('hidden');
        showToast('התקציב עודכן בהצלחה', 'success');
        await loadMyEvent();
    });

    document.getElementById('edit-date-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = document.getElementById('new-event-date').value;
        if (!val) return showToast('נא לבחור תאריך חדש', 'error');
        await API.updateEvent(user.id, { eventDate: val });
        document.getElementById('date-modal').classList.add('hidden');
        showToast('תאריך האירוע עודכן בהצלחה', 'success');
        await loadMyEvent();
    });

    document.getElementById('edit-guests-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = Number(document.getElementById('new-event-guests').value);
        if (!isValidGuestCount(val)) return showToast('נא להזין מספר אורחים בין 20 ל-1,500', 'error');
        await API.updateEvent(user.id, { guestsCount: val });
        document.getElementById('guests-modal').classList.add('hidden');
        showToast('מספר האורחים עודכן בהצלחה', 'success');
        await loadMyEvent();
    });

    document.getElementById('edit-region-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const chosen = Array.from(document.querySelectorAll('#edit-region-form input[name="new-region"]:checked')).map(c => c.value);
        if (chosen.length === 0) return showToast('יש לבחור לפחות אזור אחד', 'error');
        await API.updateEvent(user.id, { regions: chosen });
        document.getElementById('region-modal').classList.add('hidden');
        showToast('אזור האירוע עודכן בהצלחה', 'success');
        await loadMyEvent();
    });

    await loadMyEvent();
});