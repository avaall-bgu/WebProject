document.addEventListener("DOMContentLoaded", () => {

    /* כיבוי ולידציית דפדפן מובנית לכל הטפסים באתר במקום אחד */
    const allForms = document.querySelectorAll("form");
    for (const form of allForms) {
        form.setAttribute("novalidate", "");
    }

    /* ==========================================
       פונקציות עזר להצגת משוב, תאריך מקומי ושגיאות בטפסים
       ========================================== */
    function getLocalTodayString() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function formatDisplayDate(dateStr) {
        if (!dateStr) return "";
        const [year, month, day] = dateStr.split("-");
        return `${day}/${month}/${year}`;
    }

    function showFieldError(inputId, errorSpanId, message) {
        const inputEl = document.getElementById(inputId);
        const errorSpan = document.getElementById(errorSpanId);

        if (inputEl) {
            inputEl.classList.add("input-error");
            inputEl.focus();
        }
        if (errorSpan) {
            errorSpan.textContent = message;
        }
    }

    function showDynamicError(inputElement, message) {
        clearDynamicError(inputElement);
        if (!inputElement) return;

        inputElement.classList.add("input-error");
        const errorDiv = document.createElement("div");
        errorDiv.className = "error-message dynamic-error";
        errorDiv.textContent = message;
        inputElement.parentNode.appendChild(errorDiv);
        inputElement.focus();
    }

    function clearDynamicError(inputElement) {
        if (!inputElement) return;
        inputElement.classList.remove("input-error");
        const existing = inputElement.parentNode.querySelector(".dynamic-error");
        if (existing) {
            existing.remove();
        }
    }

    function clearFormErrors(form) {
        if (!form) return;
        const inputs = form.querySelectorAll(".input-error");
        for (const inp of inputs) {
            inp.classList.remove("input-error");
        }
        const errorSpans = form.querySelectorAll(".error-message");
        for (const span of errorSpans) {
            span.textContent = "";
        }
        const dynamicErrors = form.querySelectorAll(".dynamic-error");
        for (const err of dynamicErrors) {
            err.remove();
        }
    }

    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /* ==========================================
       1. תפריט המבורגר רספונסיבי + מצב התחברות ב-Header
       ========================================== */
    const mobileMenuBtn = document.querySelector(".mobile-menu-btn");
    const mainNav = document.querySelector(".main-nav");

    if (mobileMenuBtn && mainNav) {
        mobileMenuBtn.addEventListener("click", () => {
            mainNav.classList.toggle("active");
        });
    }

    function updateHeaderAuthState() {
        const navAuthArea = document.getElementById("nav-auth-area");
        if (!navAuthArea) return;

        const currentUser = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);
        if (currentUser && currentUser.name) {
            navAuthArea.innerHTML = `
                <span class="user-greeting">שלום, ${currentUser.name}</span>
                <button type="button" id="logout-btn" class="btn btn-outline btn-sm">התנתקות</button>
            `;
            const logoutBtn = document.getElementById("logout-btn");
            if (logoutBtn) {
                logoutBtn.addEventListener("click", () => {
                    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
                    window.location.href = "index.html";
                });
            }
        }
    }
    updateHeaderAuthState();

    /* ==========================================
       2. התחברות והרשמה (auth.html)
       ========================================== */
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const gotoRegisterBtn = document.getElementById("goto-register-btn");
    const gotoLoginBtn = document.getElementById("goto-login-btn");

    const registeredUsers = safeJsonParse(localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS), [
        { name: "משתמש הדגמה", email: "demo@wedding.com", password: "123456" }
    ]);

    if (gotoRegisterBtn && gotoLoginBtn && loginForm && registerForm) {
        gotoRegisterBtn.addEventListener("click", () => {
            clearFormErrors(loginForm);
            loginForm.classList.add("hidden");
            registerForm.classList.remove("hidden");
        });

        gotoLoginBtn.addEventListener("click", () => {
            clearFormErrors(registerForm);
            registerForm.classList.add("hidden");
            loginForm.classList.remove("hidden");
        });
    }

    if (registerForm) {
        registerForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(registerForm);

            const nameInput = document.getElementById("reg-name");
            const emailInput = document.getElementById("reg-email");
            const passwordInput = document.getElementById("reg-password");
            const confirmPasswordInput = document.getElementById("reg-confirm-password");

            const nameVal = nameInput.value.trim();
            const emailVal = emailInput.value.trim().toLowerCase();
            const passwordVal = passwordInput.value;
            const confirmVal = confirmPasswordInput.value;

            if (!nameVal) {
                showDynamicError(nameInput, "נא להזין שם מלא");
                return;
            }
            if (!emailVal || !isValidEmail(emailVal)) {
                showDynamicError(emailInput, "נא להזין כתובת אימייל תקינה");
                return;
            }
            if (registeredUsers.some(u => u.email === emailVal)) {
                showDynamicError(emailInput, "קיים כבר משתמש הרשום עם כתובת אימייל זו");
                return;
            }
            if (!passwordVal || passwordVal.length < 6) {
                showDynamicError(passwordInput, "הסיסמה חייבת להכיל לפחות 6 תווים");
                return;
            }
            if (passwordVal !== confirmVal) {
                showDynamicError(confirmPasswordInput, "הסיסמה ואימות הסיסמה אינם תואמים");
                return;
            }

            const newUser = { name: nameVal, email: emailVal, password: passwordVal };
            registeredUsers.push(newUser);
            localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(registeredUsers));
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ name: nameVal, email: emailVal }));

            alert("ההרשמה הושלמה בהצלחה! מעביר אותך לדף הבית...");
            window.location.href = "index.html";
        });
    }

    if (loginForm) {
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(loginForm);

            const emailInput = document.getElementById("login-email");
            const passwordInput = document.getElementById("login-password");

            const emailVal = emailInput.value.trim().toLowerCase();
            const passwordVal = passwordInput.value;

            if (!emailVal || !isValidEmail(emailVal)) {
                showDynamicError(emailInput, "נא להזין כתובת אימייל תקינה");
                return;
            }
            if (!passwordVal) {
                showDynamicError(passwordInput, "נא להזין סיסמה");
                return;
            }

            const foundUser = registeredUsers.find(u => u.email === emailVal);
            const userName = foundUser ? foundUser.name : emailVal.split("@")[0];

            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ name: userName, email: emailVal }));
            alert(`ברוך הבא, ${userName}!`);
            window.location.href = "index.html";
        });
    }

    /* ==========================================
       3. הגדרת מגבלת תאריך מקומי (מהיום והלאה) ובדיקת התנגשויות
       ========================================== */
    const todayStr = getLocalTodayString();
    const savedEventDate = getSavedEventDate();

    /* בודק התנגשויות עם פריטים קיימים בסל לפני עדכון תאריך האירוע המרכזי */
    function updateEventDateWithConflictCheck(newDate) {
        if (!newDate) return true;
        const currentSavedDate = getSavedEventDate();
        if (currentSavedDate === newDate) return true;

        const savedItems = getSavedEventItems();
        const conflictingItems = savedItems.filter(
            item => !isItemAvailableOnDate(item.type, item.id, newDate)
        );

        if (conflictingItems.length > 0) {
            const namesList = conflictingItems
                .map(item => `• ${item.categoryName}: ${item.name}`)
                .join("\n");

            const proceed = confirm(
                `שימו לב! שינוי תאריך האירוע ל-${formatDisplayDate(newDate)} יוצר התנגשות.\n` +
                `הבחירות הבאות שכבר שמורות ב"האירוע שלי" אינן פנויות בתאריך זה:\n\n` +
                `${namesList}\n\n` +
                `האם לעדכן את תאריך האירוע בכל זאת (ותוכלו להחליף אותן בעמוד "האירוע שלי")?`
            );

            if (!proceed) {
                return false;
            }
        }

        setSavedEventDate(newDate);
        return true;
    }

    /* מחזיר הודעת אזהרה אם קיימים בסל פריטים שתפוסים בתאריך הנתון */
    function getConflictsWarningText(dateStr) {
        const savedItems = getSavedEventItems();
        const conflicts = savedItems.filter(
            item => !isItemAvailableOnDate(item.type, item.id, dateStr)
        );
        if (conflicts.length === 0) return "";
        const names = conflicts.map(i => `${i.categoryName} (${i.name})`).join(", ");
        return `\n\n⚠️ שימו לב: ${names} אינו פנוי בתאריך ${formatDisplayDate(dateStr)} — מומלץ להיכנס ל"האירוע שלי" ולהחליפו.`;
    }

    const dateInputs = document.querySelectorAll('input[type="date"]');
    for (const input of dateInputs) {
        input.setAttribute("min", todayStr);
        if (savedEventDate && savedEventDate >= todayStr && !input.value) {
            input.value = savedEventDate;
        }
    }

    /* ==========================================
       4. חיפוש, סינון ומיון אולמות (search-venue.html)
       ========================================== */
    const venueSearchForm = document.getElementById("venue-search-form");
    const venuesContainer = document.getElementById("venues-cards-container");
    const venueEmptyState = document.getElementById("empty-state-card");
    const venueResultsCount = document.getElementById("results-count");
    const sortSelect = document.getElementById("sort-select");

    let lastFilteredVenues = [];
    let lastSearchParams = { guests: 300, date: savedEventDate || "" };

    if (venueSearchForm && venuesContainer && typeof VENUES_DATA !== "undefined") {

        function sortVenuesList(list, sortBy, guestsCount) {
            const copy = [...list];
            if (sortBy === "price-asc") {
                copy.sort((a, b) => (a.pricePerPlate * guestsCount) - (b.pricePerPlate * guestsCount));
            } else if (sortBy === "price-desc") {
                copy.sort((a, b) => (b.pricePerPlate * guestsCount) - (a.pricePerPlate * guestsCount));
            } else if (sortBy === "capacity-desc") {
                copy.sort((a, b) => b.maxGuests - a.maxGuests);
            }
            return copy;
        }

        function renderVenues(venuesList) {
            venuesContainer.innerHTML = "";
            const guestsCount = lastSearchParams.guests || 300;
            const sortBy = sortSelect ? sortSelect.value : "price-asc";
            const sortedList = sortVenuesList(venuesList, sortBy, guestsCount);

            if (venueResultsCount) {
                venueResultsCount.textContent = sortedList.length;
            }

            if (sortedList.length === 0) {
                if (venueEmptyState) venueEmptyState.classList.remove("hidden");
                return;
            }

            if (venueEmptyState) venueEmptyState.classList.add("hidden");

            const savedItems = getSavedEventItems();

            for (const venue of sortedList) {
                const totalCost = venue.pricePerPlate * guestsCount;
                const isAlreadySaved = savedItems.some(item => item.type === "venue" && item.id === venue.id);
                const btnClass = isAlreadySaved ? "btn btn-primary btn-block save-venue-btn" : "btn btn-dark btn-block save-venue-btn";
                const btnText = isAlreadySaved ? "שמור באירוע שלי ✓" : "שמירה לאירוע שלי";

                const card = document.createElement("article");
                card.className = "card card-bordered venue-card";
                card.innerHTML = `
                    <div class="card-img-placeholder">${venue.image} ${venue.name}</div>
                    <h3>${venue.name}</h3>
                    <p><strong>אזור:</strong> ${venue.regionName} | <strong>סגנון:</strong> ${venue.styleName}</p>
                    <p><strong>קיבולת:</strong> ${venue.minGuests} - ${venue.maxGuests} אורחים</p>
                    <p><strong>מחיר למנה:</strong> ₪${venue.pricePerPlate}</p>
                    <p><strong>עלות משוערת (${guestsCount} אורחים):</strong> ₪${totalCost.toLocaleString()}</p>
                    <button type="button" class="${btnClass}" data-venue-id="${venue.id}">
                        ${btnText}
                    </button>
                `;
                venuesContainer.appendChild(card);
            }
        }

        // טעינה ראשונית (אם יש תאריך שמור, נסנן מראש לפי זמינות)
        lastFilteredVenues = savedEventDate
            ? VENUES_DATA.filter(v => isItemAvailableOnDate("venue", v.id, savedEventDate))
            : [...VENUES_DATA];
        renderVenues(lastFilteredVenues);

        if (sortSelect) {
            sortSelect.addEventListener("change", () => {
                renderVenues(lastFilteredVenues);
            });
        }

        venueSearchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(venueSearchForm);

            const dateVal = document.getElementById("event-date").value;
            const guestsVal = document.getElementById("event-guests").value;
            const budgetVal = document.getElementById("venue-budget").value;

            const selectedRegions = Array.from(
                document.querySelectorAll('input[name="region"]:checked')
            ).map(cb => cb.value);

            const selectedStyles = Array.from(
                document.querySelectorAll('input[name="style"]:checked')
            ).map(cb => cb.value);

            if (!dateVal) {
                showFieldError("event-date", "error-date", "נא לבחור תאריך לאירוע");
                return;
            }
            if (dateVal < todayStr) {
                showFieldError("event-date", "error-date", "נא לבחור תאריך מהיום והלאה בלבד");
                return;
            }

            const guestsNum = parseInt(guestsVal, 10);
            if (!guestsNum || guestsNum < 20 || guestsNum > 1500) {
                showFieldError("event-guests", "error-guests", "נא להזין מספר אורחים בין 20 ל-1500");
                return;
            }

            const budgetNum = parseInt(budgetVal, 10);
            if (!budgetNum || budgetNum <= 0) {
                showFieldError("venue-budget", "error-budget", "נא להזין תקציב תקין לאולם");
                return;
            }

            if (selectedRegions.length === 0) {
                showFieldError("", "error-region", "יש לבחור לפחות אזור אחד");
                return;
            }

            if (!updateEventDateWithConflictCheck(dateVal)) return;
            lastSearchParams = { guests: guestsNum, date: dateVal };

            lastFilteredVenues = VENUES_DATA.filter(venue => {
                const matchDate = isItemAvailableOnDate("venue", venue.id, dateVal);
                const matchRegion = selectedRegions.includes(venue.region);
                const matchStyle = selectedStyles.length === 0 || selectedStyles.includes(venue.style);
                const matchGuests = guestsNum >= venue.minGuests && guestsNum <= venue.maxGuests;
                const totalCost = venue.pricePerPlate * guestsNum;
                const matchBudget = totalCost <= budgetNum;

                return matchDate && matchRegion && matchStyle && matchGuests && matchBudget;
            });

            renderVenues(lastFilteredVenues);
        });

        // שמירת אולם לאירוע שלי
        venuesContainer.addEventListener("click", (e) => {
            const btn = e.target.closest(".save-venue-btn");
            if (!btn) return;

            const currentDateInputVal = document.getElementById("event-date")?.value || lastSearchParams.date || getSavedEventDate();
            if (!currentDateInputVal) {
                clearFormErrors(venueSearchForm);
                showFieldError("event-date", "error-date", "נא לבחור תאריך אירוע לפני שמירת אולם");
                return;
            }
            if (currentDateInputVal < todayStr) {
                clearFormErrors(venueSearchForm);
                showFieldError("event-date", "error-date", "נא לבחור תאריך מהיום והלאה בלבד");
                return;
            }

            const venueId = parseInt(btn.getAttribute("data-venue-id"), 10);
            const venue = VENUES_DATA.find(v => v.id === venueId);
            if (!venue) return;

            if (!isItemAvailableOnDate("venue", venue.id, currentDateInputVal)) {
                alert(`מצטערים, האולם "${venue.name}" תפוס בתאריך ${formatDisplayDate(currentDateInputVal)}. בחרו תאריך אחר או אולם פנוי.`);
                return;
            }

            if (!updateEventDateWithConflictCheck(currentDateInputVal)) return;
            lastSearchParams.date = currentDateInputVal;

            const guestsInputVal = parseInt(document.getElementById("event-guests")?.value, 10);
            const guestsCount = guestsInputVal || lastSearchParams.guests || 300;
            const totalCost = venue.pricePerPlate * guestsCount;
            const detailsText = `${guestsCount} אורחים (₪${venue.pricePerPlate} למנה)`;

            const result = saveEventItem({
                id: venue.id,
                type: "venue",
                categoryName: "אולם",
                name: venue.name,
                details: detailsText,
                price: totalCost
            });

            if (result.saved) {
                renderVenues(lastFilteredVenues);
                const actionMsg = result.replaced ? "הוחלף ונשמר" : "נשמר";
                alert(`האולם "${venue.name}" ${actionMsg} בהצלחה לעמוד "האירוע שלי"!${getConflictsWarningText(currentDateInputVal)}`);
            }
        });
    }

    /* ==========================================
       5. חיפוש וסינון ספקים דינמי (suppliers.html)
       ========================================== */
    const suppliersSearchForm = document.getElementById("search-suppliers-form");
    const suppliersContainer = document.getElementById("suppliers-container");
    const cateringCheckbox = document.getElementById("catering-checkbox");
    const cateringGuestsGroup = document.getElementById("catering-guests-group");
    const supplierResultsCount = document.getElementById("suppliers-results-count");

    let lastFilteredSuppliers = savedEventDate
        ? SUPPLIERS_DATA.filter(s => isItemAvailableOnDate("supplier", s.id, savedEventDate))
        : [...SUPPLIERS_DATA];
    let lastSupplierParams = { guests: null, date: savedEventDate || "" };

    if (cateringCheckbox && cateringGuestsGroup) {
        cateringCheckbox.addEventListener("change", () => {
            if (cateringCheckbox.checked) {
                cateringGuestsGroup.classList.remove("hidden");
            } else {
                cateringGuestsGroup.classList.add("hidden");
            }
        });
    }

    if (suppliersSearchForm && suppliersContainer && typeof SUPPLIERS_DATA !== "undefined") {

        function calculateSupplierPrice(supplier, guestsCount) {
            if (supplier.category === "catering" && guestsCount && supplier.pricePerPlate) {
                return supplier.pricePerPlate * guestsCount;
            }
            return supplier.price;
        }

        function renderSuppliers(suppliersList) {
            suppliersContainer.innerHTML = "";

            if (suppliersList.length === 0) {
                suppliersContainer.innerHTML = '<div class="empty-state">לא נמצאו ספקים פנויים התואמים את הסינון שלך</div>';
                if (supplierResultsCount) supplierResultsCount.textContent = "נמצאו 0 ספקים";
                return;
            }

            if (supplierResultsCount) {
                supplierResultsCount.textContent = `נמצאו ${suppliersList.length} ספקים`;
            }

            const savedItems = getSavedEventItems();

            for (const supplier of suppliersList) {
                const finalPrice = calculateSupplierPrice(supplier, lastSupplierParams.guests);
                const cateringNote = (supplier.category === "catering" && lastSupplierParams.guests)
                    ? ` (לפי ${lastSupplierParams.guests} מוזמנים)`
                    : "";

                const isAlreadySaved = savedItems.some(item => item.type === "supplier" && item.id === supplier.id);
                const btnClass = isAlreadySaved ? "btn btn-primary btn-block save-supplier-btn" : "btn btn-dark btn-block save-supplier-btn";
                const btnText = isAlreadySaved ? "שמור באירוע שלי ✓" : "שמירה לאירוע שלי";

                const card = document.createElement("article");
                card.className = "card card-bordered supplier-card";
                card.innerHTML = `
                    <div class="card-img-placeholder">${supplier.image} ${supplier.name}</div>
                    <h3>${supplier.name}</h3>
                    <p><strong>קטגוריה:</strong> ${supplier.categoryName}</p>
                    <p><strong>דירוג:</strong> ⭐ ${supplier.rating}</p>
                    <p><strong>מחיר משוער:</strong> ₪${finalPrice.toLocaleString()}${cateringNote}</p>
                    <button type="button" class="${btnClass}" data-supplier-id="${supplier.id}">
                        ${btnText}
                    </button>
                `;
                suppliersContainer.appendChild(card);
            }
        }

        renderSuppliers(lastFilteredSuppliers);

        suppliersSearchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(suppliersSearchForm);

            const selectedCategories = Array.from(
                document.querySelectorAll('input[name="supplier-type"]:checked')
            ).map(cb => cb.value);

            if (selectedCategories.length === 0) {
                alert("יש לבחור לפחות קטגוריית ספק אחת");
                return;
            }

            const supplierDateInput = document.getElementById("supplier-date");
            const dateVal = supplierDateInput ? supplierDateInput.value : "";

            if (!dateVal) {
                showDynamicError(supplierDateInput, "נא לבחור תאריך אירוע");
                return;
            }
            if (dateVal < todayStr) {
                showDynamicError(supplierDateInput, "נא לבחור תאריך מהיום והלאה בלבד");
                return;
            }

            if (!updateEventDateWithConflictCheck(dateVal)) return;

            const guestsInputVal = document.getElementById("supplier-guests")?.value;
            const guestsNum = guestsInputVal ? parseInt(guestsInputVal, 10) : null;

            const maxBudgetVal = document.getElementById("supplier-max-budget")?.value;
            const maxBudget = maxBudgetVal ? parseInt(maxBudgetVal, 10) : Infinity;

            lastSupplierParams = { guests: guestsNum, date: dateVal };

            lastFilteredSuppliers = SUPPLIERS_DATA.filter(supplier => {
                const matchDate = isItemAvailableOnDate("supplier", supplier.id, dateVal);
                const matchCategory = selectedCategories.includes(supplier.category);
                const calculatedPrice = calculateSupplierPrice(supplier, guestsNum);
                const matchBudget = calculatedPrice <= maxBudget;
                return matchDate && matchCategory && matchBudget;
            });

            renderSuppliers(lastFilteredSuppliers);
        });

        // שמירת ספק לאירוע שלי
        suppliersContainer.addEventListener("click", (e) => {
            const btn = e.target.closest(".save-supplier-btn");
            if (!btn) return;

            const supplierDateInput = document.getElementById("supplier-date");
            const currentDateVal = supplierDateInput?.value || lastSupplierParams.date || getSavedEventDate();

            if (!currentDateVal) {
                clearFormErrors(suppliersSearchForm);
                showDynamicError(supplierDateInput, "נא לבחור תאריך אירוע לפני שמירת ספק");
                return;
            }
            if (currentDateVal < todayStr) {
                clearFormErrors(suppliersSearchForm);
                showDynamicError(supplierDateInput, "נא לבחור תאריך מהיום והלאה בלבד");
                return;
            }

            const supplierId = parseInt(btn.getAttribute("data-supplier-id"), 10);
            const supplier = SUPPLIERS_DATA.find(s => s.id === supplierId);
            if (!supplier) return;

            if (!isItemAvailableOnDate("supplier", supplier.id, currentDateVal)) {
                alert(`מצטערים, הספק "${supplier.name}" תפוס בתאריך ${formatDisplayDate(currentDateVal)}. בחרו תאריך אחר או ספק פנוי.`);
                return;
            }

            if (!updateEventDateWithConflictCheck(currentDateVal)) return;
            lastSupplierParams.date = currentDateVal;

            const guestsInputVal = parseInt(document.getElementById("supplier-guests")?.value, 10);
            const effectiveGuests = guestsInputVal || lastSupplierParams.guests;
            const finalPrice = calculateSupplierPrice(supplier, effectiveGuests);

            let detailsText = supplier.category === "catering" && effectiveGuests
                ? `קייטרינג ל-${effectiveGuests} מוזמנים`
                : "חבילת שירות מלאה";

            const result = saveEventItem({
                id: supplier.id,
                type: "supplier",
                categoryName: supplier.categoryName,
                name: supplier.name,
                details: detailsText,
                price: finalPrice
            });

            if (result.saved) {
                renderSuppliers(lastFilteredSuppliers);
                const actionMsg = result.replaced ? "הוחלף ונשמר" : "נשמר";
                alert(`הספק "${supplier.name}" ${actionMsg} בהצלחה לעמוד "האירוע שלי"!${getConflictsWarningText(currentDateVal)}`);
            }
        });
    }

    /* ==========================================
       6. עמוד האירוע שלי: תאריך מרכזי, התראות זמינות, תקציב והסרה (my-event.html)
       ========================================== */
    const myEventTbody = document.getElementById("my-event-tbody");

    function renderMyEventPage() {
        if (!myEventTbody) return;

        const items = getSavedEventItems();
        const totalBudget = getSavedTotalBudget();
        const currentEventDate = getSavedEventDate();
        let usedBudget = 0;
        let hasUnavailableItems = false;

        const dateDisplayEl = document.getElementById("my-event-date-display");
        if (dateDisplayEl) {
            dateDisplayEl.textContent = currentEventDate
                ? `תאריך החתונה הנבחר: ${formatDisplayDate(currentEventDate)}`
                : "טרם נבחר תאריך לאירוע (לחצו על 'עריכת תאריך' לקביעת תאריך)";
        }

        myEventTbody.innerHTML = "";

        if (items.length === 0) {
            myEventTbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center">
                        עדיין לא שמרת אולם או ספקים לאירוע. 
                        <a href="search-venue.html" class="btn-link">לחצו כאן לחיפוש אולם</a>
                    </td>
                </tr>
            `;
        } else {
            items.forEach((item, index) => {
                usedBudget += item.price;
                const isAvailable = isItemAvailableOnDate(item.type, item.id, currentEventDate);
                if (!isAvailable) {
                    hasUnavailableItems = true;
                }

                const statusBadge = currentEventDate
                    ? (isAvailable
                        ? `<br><span class="status-badge-available">פנוי בתאריך האירוע ✓</span>`
                        : `<br><span class="status-badge-unavailable">תפוס בתאריך זה!</span>`)
                    : "";

                const replaceLink = !isAvailable
                    ? `<a href="${item.type === "venue" ? "search-venue.html" : "suppliers.html"}" class="btn btn-dark btn-sm">החלפה</a> `
                    : "";

                const tr = document.createElement("tr");
                if (!isAvailable) {
                    tr.className = "row-unavailable";
                }

                tr.innerHTML = `
                    <td>${item.categoryName}</td>
                    <td>${item.name}</td>
                    <td>${item.details || "-"}${statusBadge}</td>
                    <td>₪${item.price.toLocaleString()}</td>
                    <td>
                        ${replaceLink}
                        <button type="button" class="btn btn-outline btn-sm remove-item-btn" data-index="${index}">
                            הסרה
                        </button>
                    </td>
                `;
                myEventTbody.appendChild(tr);
            });
        }

        const alertBox = document.getElementById("availability-alert-box");
        const alertDateSpan = document.getElementById("alert-event-date");
        if (alertBox) {
            if (hasUnavailableItems && currentEventDate) {
                if (alertDateSpan) alertDateSpan.textContent = formatDisplayDate(currentEventDate);
                alertBox.classList.remove("hidden");
            } else {
                alertBox.classList.add("hidden");
            }
        }

        const remainingBudget = totalBudget - usedBudget;
        const percentage = Math.min(Math.max((usedBudget / totalBudget) * 100, 0), 100);

        const totalEl = document.getElementById("total-budget-val");
        const usedEl = document.getElementById("used-budget-val");
        const remainingEl = document.getElementById("remaining-budget-val");
        const progressBar = document.getElementById("budget-progress-bar");
        const warningMsg = document.getElementById("budget-warning-msg");

        if (totalEl) totalEl.textContent = `₪${totalBudget.toLocaleString()}`;
        if (usedEl) usedEl.textContent = `₪${usedBudget.toLocaleString()}`;
        if (remainingEl) remainingEl.textContent = `₪${remainingBudget.toLocaleString()}`;
        if (progressBar) progressBar.style.width = `${percentage}%`;

        if (warningMsg) {
            if (remainingBudget < 0) {
                warningMsg.classList.remove("hidden");
            } else {
                warningMsg.classList.add("hidden");
            }
        }
    }

    if (myEventTbody) {
        renderMyEventPage();

        myEventTbody.addEventListener("click", (e) => {
            const removeBtn = e.target.closest(".remove-item-btn");
            if (!removeBtn) return;

            const index = parseInt(removeBtn.getAttribute("data-index"), 10);
            removeEventItemByIndex(index);
            renderMyEventPage();
        });
    }

    /* פונקציה מאוחדת לניהול פתיחה וסגירה של מודאלים (כולל לחיצה על הרקע הכהה) */
    function setupModal(modalId, openBtnId, closeBtnId, formId, onOpenCallback) {
        const modal = document.getElementById(modalId);
        const openBtn = document.getElementById(openBtnId);
        const closeBtn = document.getElementById(closeBtnId);
        const form = document.getElementById(formId);

        if (!modal) return;

        const closeModal = () => {
            if (form) clearFormErrors(form);
            modal.classList.add("hidden");
        };

        if (openBtn) {
            openBtn.addEventListener("click", () => {
                if (typeof onOpenCallback === "function") onOpenCallback();
                modal.classList.remove("hidden");
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener("click", closeModal);
        }

        modal.addEventListener("click", (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });
    }

    // חיבור מודאל עריכת תקציב
    const budgetModal = document.getElementById("budget-modal");
    const editBudgetForm = document.getElementById("edit-budget-form");
    setupModal("budget-modal", "open-budget-modal", "close-budget-modal", "edit-budget-form", () => {
        const input = document.getElementById("new-total-budget");
        if (input) input.value = getSavedTotalBudget();
    });

    if (editBudgetForm && budgetModal) {
        editBudgetForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(editBudgetForm);

            const input = document.getElementById("new-total-budget");
            const newBudget = parseInt(input.value, 10);

            if (!newBudget || newBudget < 1000) {
                showFieldError("new-total-budget", "error-new-budget", "נא להזין תקציב תקין (לפחות ₪1,000)");
                return;
            }

            setSavedTotalBudget(newBudget);
            renderMyEventPage();
            budgetModal.classList.add("hidden");
            editBudgetForm.reset();
        });
    }

    // חיבור מודאל עריכת תאריך אירוע
    const dateModal = document.getElementById("date-modal");
    const editDateForm = document.getElementById("edit-date-form");
    setupModal("date-modal", "open-date-modal", "close-date-modal", "edit-date-form", () => {
        const input = document.getElementById("new-event-date");
        if (input) {
            input.setAttribute("min", todayStr);
            input.value = getSavedEventDate() || "";
        }
    });

    if (editDateForm && dateModal) {
        editDateForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(editDateForm);

            const input = document.getElementById("new-event-date");
            const newDate = input ? input.value : "";

            if (!newDate) {
                showFieldError("new-event-date", "error-new-date", "נא לבחור תאריך חדש לאירוע");
                return;
            }
            if (newDate < todayStr) {
                showFieldError("new-event-date", "error-new-date", "נא לבחור תאריך מהיום והלאה בלבד");
                return;
            }

            setSavedEventDate(newDate);
            renderMyEventPage();
            dateModal.classList.add("hidden");
        });
    }
});