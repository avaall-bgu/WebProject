document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('venue-search-form');
    const container = document.getElementById('venues-cards-container');
    const emptyState = document.getElementById('empty-state-card');
    const countEl = document.getElementById('results-count');
    const sortSelect = document.getElementById('sort-select');
    const dateInput = document.getElementById('event-date');
    const guestsInput = document.getElementById('event-guests');

    const todayStr = getLocalTodayString();
    if (dateInput) dateInput.setAttribute('min', todayStr);

    let currentVenues = [];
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
                document.querySelectorAll('input[name="region"]').forEach(cb => {
                    cb.checked = event.regions.includes(cb.value);
                });
            }
        } catch {}
    }

    function renderVenues(list) {
        container.innerHTML = '';
        const sorted = [...list];
        const sortBy = sortSelect ? sortSelect.value : 'price-asc';
        if (sortBy === 'price-asc') sorted.sort((a, b) => a.pricePerPlate - b.pricePerPlate);
        else if (sortBy === 'price-desc') sorted.sort((a, b) => b.pricePerPlate - a.pricePerPlate);
        else if (sortBy === 'capacity-desc') sorted.sort((a, b) => b.maxGuests - a.maxGuests);

        if (countEl) countEl.textContent = sorted.length;
        if (sorted.length === 0) {
            if (emptyState) emptyState.classList.remove('hidden');
            return;
        }
        if (emptyState) emptyState.classList.add('hidden');

        for (const v of sorted) {
            const totalCost = v.pricePerPlate * currentGuests;
            const card = document.createElement('article');
            card.className = 'card card-bordered venue-card';
            card.innerHTML = `
                <div class="card-img"><img src="${v.image}" alt="${v.name}" loading="lazy"></div>
                <h3>${v.name}</h3>
                <p><strong>אזור:</strong> ${v.regionName} (${v.location}) | <strong>סגנון:</strong> ${v.styleName}</p>
                <p><strong>קיבולת:</strong> ${v.minGuests} - ${v.maxGuests} אורחים</p>
                <p><strong>מחיר למנה:</strong> ₪${v.pricePerPlate}</p>
                <p><strong>עלות משוערת (${currentGuests} אורחים):</strong> ₪${totalCost.toLocaleString()}</p>
                <p><a href="${v.website}" class="btn-link" target="_blank" rel="noopener noreferrer">לאתר האולם</a></p>
                <button type="button" class="btn btn-primary btn-block save-venue-btn" data-id="${v.id}">שמירה לאירוע שלי</button>
            `;
            container.appendChild(card);
        }
    }

    async function loadVenues(params = {}) {
        try {
            currentVenues = await API.getVenues(params);
            renderVenues(currentVenues);
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    await loadVenues(currentDate ? { date: currentDate, guests: currentGuests } : {});

    if (sortSelect) sortSelect.addEventListener('change', () => renderVenues(currentVenues));

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearFormErrors(form);

            const dateVal = dateInput.value;
            const guestsVal = Number(guestsInput.value);
            const budgetVal = Number(document.getElementById('venue-budget').value);
            const regions = Array.from(document.querySelectorAll('input[name="region"]:checked')).map(c => c.value);
            const styles = Array.from(document.querySelectorAll('input[name="style"]:checked')).map(c => c.value);

            if (!dateVal || dateVal < todayStr) return showFieldError('event-date', 'error-date', 'נא לבחור תאריך תקין מהיום והלאה');
            if (!isValidGuestCount(guestsVal)) return showFieldError('event-guests', 'error-guests', 'נא להזין מספר אורחים שלם בין 20 ל-1500');
            if (!budgetVal || budgetVal <= 0) return showFieldError('venue-budget', 'error-budget', 'נא להזין תקציב תקין');
            if (regions.length === 0) return showFieldError('', 'error-region', 'יש לבחור לפחות אזור אחד');

            if (user) {
                const ok = await updateEventDateWithCheck(user.id, dateVal);
                if (!ok) return;
                await API.updateEvent(user.id, { guestsCount: guestsVal, regions });
            }

            currentDate = dateVal;
            currentGuests = guestsVal;

            await loadVenues({
                date: dateVal,
                guests: guestsVal,
                maxBudget: budgetVal,
                regions: regions.join(','),
                styles: styles.join(',')
            });
        });
    }

    container.addEventListener('click', async (e) => {
        const btn = e.target.closest('.save-venue-btn');
        if (!btn) return;

        if (!user) {
            showToast('כדי לשמור אולם צריך להתחבר או להירשם', 'warning');
            setTimeout(() => { window.location.href = 'auth.html'; }, 1000);
            return;
        }

        const dateVal = dateInput.value || currentDate;
        const guestsVal = Number(guestsInput.value) || currentGuests;
        if (!dateVal) return showFieldError('event-date', 'error-date', 'נא לבחור תאריך לפני שמירת אולם');

        const venue = currentVenues.find(v => v.id === Number(btn.dataset.id));
        if (!venue) return;

        try {
            const ok = await updateEventDateWithCheck(user.id, dateVal);
            if (!ok) return;
            await API.updateEvent(user.id, { guestsCount: guestsVal });
            await API.saveEventItem(user.id, {
                type: 'venue',
                itemId: venue.id,
                categoryName: 'אולם',
                name: venue.name,
                details: `${guestsVal} אורחים (₪${venue.pricePerPlate} למנה)`,
                price: venue.pricePerPlate * guestsVal,
                eventDate: dateVal
            });
            showToast(`האולם "${venue.name}" נשמר בהצלחה באירוע שלך!`, 'success');
            btn.textContent = 'שמור באירוע שלי ✓';
            btn.classList.replace('btn-primary', 'btn-saved');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
});