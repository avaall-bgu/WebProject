document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('search-suppliers-form');
    const container = document.getElementById('suppliers-container');
    const countEl = document.getElementById('suppliers-results-count');
    const dateInput = document.getElementById('supplier-date');
    const guestsInput = document.getElementById('supplier-guests');

    const todayStr = getLocalTodayString();
    if (dateInput) dateInput.setAttribute('min', todayStr);

    let currentSuppliers = [];
    let currentGuests = 300;
    let currentDate = '';

    const user = await getCurrentUser();
    if (user) {
        try {
            const { event } = await API.getEvent(user.id);
            if (event.eventDate && dateInput) {
                dateInput.value = event.eventDate;
                currentDate = event.eventDate;
            }
            if (event.guestsCount && guestsInput) {
                guestsInput.value = event.guestsCount;
                currentGuests = event.guestsCount;
            }
            if (event.regions && event.regions.length > 0) {
                document.querySelectorAll('input[name="supplier-region"]').forEach(cb => {
                    cb.checked = event.regions.includes(cb.value);
                });
            }
        } catch {}
    }

    function calcPrice(s, guests) {
        return (s.category === 'catering' && s.pricePerPlate && guests) ? s.pricePerPlate * guests : s.price;
    }

    function renderSuppliers(list) {
        container.innerHTML = '';
        if (countEl) countEl.textContent = `נמצאו ${list.length} ספקים`;

        if (list.length === 0) {
            container.innerHTML = '<div class="empty-state">לא נמצאו ספקים פנויים התואמים את הסינון שלך</div>';
            return;
        }

        for (const s of list) {
            const finalPrice = calcPrice(s, currentGuests);
            const card = document.createElement('article');
            card.className = 'card card-bordered supplier-card';
            card.innerHTML = `
                <div class="card-img-placeholder">${s.image} ${s.name}</div>
                <h3>${s.name}</h3>
                <p><strong>קטגוריה:</strong> ${s.categoryName}</p>
                <p><strong>אזורי פעילות:</strong> ${s.regions.map(r => REGION_NAMES[r] || r).join(', ')}</p>
                <p class="supplier-desc">${s.description}</p>
                <p><strong>דירוג:</strong> ⭐ ${s.rating}</p>
                <p><strong>מחיר משוער:</strong> ₪${finalPrice.toLocaleString()}</p>
                <button type="button" class="btn btn-primary btn-block save-supplier-btn" data-id="${s.id}">שמירה לאירוע שלי</button>
            `;
            container.appendChild(card);
        }
    }

    async function loadSuppliers(params = {}) {
        try {
            currentSuppliers = await API.getSuppliers(params);
            renderSuppliers(currentSuppliers);
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    await loadSuppliers(currentDate ? { date: currentDate, guests: currentGuests } : {});

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const categories = Array.from(document.querySelectorAll('input[name="supplier-type"]:checked')).map(c => c.value);
            const regions = Array.from(document.querySelectorAll('input[name="supplier-region"]:checked')).map(c => c.value);
            const dateVal = dateInput.value;
            const guestsVal = Number(guestsInput.value);
            const minBudget = document.getElementById('supplier-min-budget').value.trim();
            const maxBudget = document.getElementById('supplier-max-budget').value.trim();

            if (categories.length === 0) return showToast('יש לבחור לפחות קטגוריית ספק אחת', 'error');
            if (regions.length === 0) return showToast('יש לבחור לפחות אזור אחד', 'error');
            if (!dateVal || dateVal < todayStr) return showToast('נא לבחור תאריך תקין מהיום והלאה', 'error');
            if (!isValidGuestCount(guestsVal)) return showToast('נא להזין מספר אורחים שלם בין 20 ל-1500', 'error');

            if (user) {
                const ok = await updateEventDateWithCheck(user.id, dateVal);
                if (!ok) return;
                await API.updateEvent(user.id, { guestsCount: guestsVal, regions });
            }

            currentDate = dateVal;
            currentGuests = guestsVal;

            await loadSuppliers({
                categories: categories.join(','),
                regions: regions.join(','),
                date: dateVal,
                guests: guestsVal,
                minBudget,
                maxBudget
            });
        });
    }

    container.addEventListener('click', async (e) => {
        const btn = e.target.closest('.save-supplier-btn');
        if (!btn) return;

        if (!user) {
            showToast('כדי לשמור ספק צריך להתחבר או להירשם', 'warning');
            setTimeout(() => { window.location.href = 'auth.html'; }, 1000);
            return;
        }

        const dateVal = dateInput.value || currentDate;
        const guestsVal = Number(guestsInput.value) || currentGuests;
        if (!dateVal) return showToast('נא לבחור תאריך אירוע לפני שמירת ספק', 'error');

        const s = currentSuppliers.find(item => item.id === Number(btn.dataset.id));
        if (!s) return;

        const finalPrice = calcPrice(s, guestsVal);
        try {
            const ok = await updateEventDateWithCheck(user.id, dateVal);
            if (!ok) return;
            await API.updateEvent(user.id, { guestsCount: guestsVal });
            await API.saveEventItem(user.id, {
                type: 'supplier',
                itemId: s.id,
                categoryName: s.categoryName,
                name: s.name,
                details: s.category === 'catering' ? `קייטרינג ל-${guestsVal} מוזמנים` : 'חבילת שירות מלאה',
                price: finalPrice,
                eventDate: dateVal
            });
            showToast(`הספק "${s.name}" נשמר בהצלחה באירוע שלך!`, 'success');
            btn.textContent = 'שמור באירוע שלי ✓';
            btn.classList.replace('btn-primary', 'btn-saved');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
});