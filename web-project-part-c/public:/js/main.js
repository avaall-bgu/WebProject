document.addEventListener("DOMContentLoaded", async () => {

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

    /* מספר אורחים תקין: מספר שלם בין 20 ל-1500 */
    function isValidGuestCount(count) {
        return Number.isInteger(count) && count >= 20 && count <= 1500;
    }

    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /* שומר ומשחזר את ערכי הטופס, כדי שהחיפוש לא יאבד במעבר דרך ההתחברות */
    function readFormState(form) {
        if (!form) return [];
        return Array.from(form.querySelectorAll("input")).map(input => ({
            id: input.id,
            name: input.name,
            value: input.value,
            checked: input.checked
        }));
    }

    function restoreFormState(form, state) {
        if (!form || !state) return;
        const inputs = form.querySelectorAll("input");
        state.forEach((saved, i) => {
            if (!inputs[i]) return;
            if (inputs[i].type === "checkbox") {
                inputs[i].checked = saved.checked;
            } else {
                inputs[i].value = saved.value;
            }
        });
    }

    function getSearchForm() {
        return document.getElementById("venue-search-form") || document.getElementById("search-suppliers-form");
    }

    const currentPageName = window.location.pathname.split("/").pop() || "index.html";
    const sessionUser = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);
    const isLoggedIn = Boolean(sessionUser && sessionUser.email);

    // מי שעזב את עמוד ההתחברות בלי להתחבר ויתר על השמירה הממתינה
    if (!isLoggedIn && currentPageName !== "auth.html") {
        sessionStorage.removeItem(STORAGE_KEYS.PENDING_SAVE);
    }

    // "האירוע שלי" זמין למשתמש מחובר בלבד (בחלק ג' ההרשאה תיבדק גם בשרת)
    if (!isLoggedIn && currentPageName === "my-event.html") {
        sessionStorage.setItem(STORAGE_KEYS.PENDING_SAVE, JSON.stringify({ returnUrl: currentPageName }));
        alert("כדי לצפות באירוע שלך צריך להתחבר או להירשם.");
        window.location.replace("auth.html");
        return;
    }

    let hasSearched = false; // האם בוצע חיפוש תקין בעמוד הנוכחי

    /* בודק אם המשתמש מחובר לפני שמירת פריט; אם לא - שומר את הבחירה ומפנה להתחברות */
    function requireAuthForSave(pendingPayload) {
        const currentUser = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);
        if (currentUser && currentUser.email) {
            return true;
        }
        sessionStorage.setItem(STORAGE_KEYS.PENDING_SAVE, JSON.stringify({
            ...pendingPayload,
            formState: readFormState(getSearchForm()),
            hasSearched: hasSearched,
            returnUrl: window.location.pathname.split("/").pop() || "index.html"
        }));
        alert("כדי לשמור את האירוע צריך להתחבר או להירשם.");
        window.location.href = "auth.html";
        return false;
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
                <span class="user-greeting"></span>
                <button type="button" id="logout-btn" class="btn btn-outline btn-sm">התנתקות</button>
            `;
            // textContent כדי שהשם שהמשתמש הקליד יוצג כטקסט ולא ירוץ כ-HTML
            navAuthArea.querySelector(".user-greeting").textContent = `שלום, ${currentUser.name}`;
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

            const pending = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.PENDING_SAVE), null);
            let successMsg = "ההרשמה הושלמה בהצלחה! מעביר אותך לדף הבית...";
            if (pending) {
                successMsg = pending.item
                    ? "ההרשמה הושלמה בהצלחה! מחזיר אותך לשמירת הבחירה..."
                    : "ההרשמה הושלמה בהצלחה! מחזיר אותך לעמוד שממנו הגעת...";
            }
            alert(successMsg);
            window.location.href = (pending && pending.returnUrl) ? pending.returnUrl : "index.html";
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
            // סימולציה של תשובת השרת מול נתוני הדמה; בחלק ג' הבדיקה תעבור לשרת
            if (!foundUser || foundUser.password !== passwordVal) {
                showDynamicError(passwordInput, "כתובת האימייל או הסיסמה שגויים");
                return;
            }
            const userName = foundUser.name;

            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ name: userName, email: emailVal }));
            const pending = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.PENDING_SAVE), null);
            alert(`ברוך הבא, ${userName}!`);
            window.location.href = (pending && pending.returnUrl) ? pending.returnUrl : "index.html";
        });
    }

    /* ==========================================
       3. הגדרת תאריך ומספר אורחים גלובליים + בדיקת התנגשויות
       ========================================== */
    const todayStr = getLocalTodayString();
    const savedEventDate = getSavedEventDate();
    const savedEventGuests = getSavedEventGuests();

    /* בודק התנגשויות עם פריטים קיימים בסל לפני עדכון תאריך האירוע */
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
                .map(item => `• ${item.categoryName}: ${item.name} (תפוס בתאריך זה)`)
                .join("\n");

            const proceed = confirm(
                `שימו לב! שינוי תאריך האירוע ל-${formatDisplayDate(newDate)} יוצר התנגשות.\n` +
                `הבחירות הבאות שכבר שמורות ב"האירוע שלי" אינן רלוונטיות בתאריך זה:\n\n` +
                `${namesList}\n\n` +
                `האם את/ה בטוח/ה שברצונך לשנות את התאריך בכל זאת? (הפריטים יסומנו להחלפה בעמוד "האירוע שלי")`
            );

            if (!proceed) {
                return false;
            }
        }

        setSavedEventDate(newDate);
        return true;
    }

    /* בודק התנגשויות עם פריטים קיימים בסל לפני עדכון מספר האורחים */
    function updateEventGuestsWithConflictCheck(newGuests) {
        if (!newGuests) return true;
        const currentSavedGuests = getSavedEventGuests();
        if (currentSavedGuests === newGuests) return true;

        const savedItems = getSavedEventItems();
        const conflictingItems = savedItems.filter(
            item => !isItemCompatibleWithGuests(item.type, item.id, newGuests)
        );

        if (conflictingItems.length > 0) {
            const namesList = conflictingItems.map(item => {
                const venue = VENUES_DATA.find(v => v.id === item.id);
                const rangeStr = venue ? `קיבולת האולם: ${venue.minGuests}–${venue.maxGuests} אורחים` : "";
                return `• ${item.categoryName}: ${item.name} (${rangeStr})`;
            }).join("\n");

            const proceed = confirm(
                `שימו לב! שינוי מספר האורחים ל-${newGuests} אורחים יוצר התנגשות.\n` +
                `הבחירות הבאות שכבר שמורות ב"האירוע שלי" אינן מתאימות לכמות זו:\n\n` +
                `${namesList}\n\n` +
                `האם את/ה בטוח/ה שברצונך לשנות את מספר האורחים בכל זאת? (האולם יסומן להחלפה בעמוד "האירוע שלי")`
            );

            if (!proceed) {
                return false;
            }
        }

        setSavedEventGuests(newGuests);
        return true;
    }

    /* בודק התנגשויות עם פריטים קיימים בסל לפני עדכון אזורי האירוע */
    function updateEventRegionsWithConflictCheck(newRegions) {
        if (!newRegions || newRegions.length === 0) return true;
        const current = getSavedEventRegions();
        const same = current.length === newRegions.length && newRegions.every(r => current.includes(r));
        if (same) return true;

        const conflictingItems = getSavedEventItems().filter(
            item => !isItemInRegions(item.type, item.id, newRegions)
        );

        if (conflictingItems.length > 0) {
            const namesList = conflictingItems
                .map(item => `• ${item.categoryName}: ${item.name} (לא באזור שנבחר)`)
                .join("\n");
            const regionsText = newRegions.map(r => REGION_NAMES[r]).join(", ");

            const proceed = confirm(
                `שימו לב! שינוי אזור האירוע ל-${regionsText} יוצר התנגשות.\n` +
                `הבחירות הבאות שכבר שמורות ב"האירוע שלי" אינן באזור זה:\n\n` +
                `${namesList}\n\n` +
                `האם את/ה בטוח/ה שברצונך לשנות את האזור בכל זאת? (הפריטים יסומנו להחלפה בעמוד "האירוע שלי")`
            );
            if (!proceed) return false;
        }

        setSavedEventRegions(newRegions);
        return true;
    }

    /* מחזיר הודעת אזהרה אם קיימים בסל פריטים שלא תואמים לתאריך, למספר האורחים או לאזור */
    function getConflictsWarningText(dateStr, guestsCount) {
        const savedItems = getSavedEventItems();
        const savedRegions = getSavedEventRegions();
        const conflicts = savedItems.filter(item =>
            !isItemAvailableOnDate(item.type, item.id, dateStr) ||
            !isItemCompatibleWithGuests(item.type, item.id, guestsCount) ||
            !isItemInRegions(item.type, item.id, savedRegions)
        );
        if (conflicts.length === 0) return "";
        const names = conflicts.map(i => `${i.categoryName} (${i.name})`).join(", ");
        return `\n\n⚠️ שימו לב: ${names} אינו תואם לפרטי האירוע המעודכנים — מומלץ להיכנס ל"האירוע שלי" ולהחליפו.`;
    }

    // מילוי אוטומטי של שדות תאריך בכל הדפים
    const dateInputs = document.querySelectorAll('input[type="date"]');
    for (const input of dateInputs) {
        input.setAttribute("min", todayStr);
        if (savedEventDate && savedEventDate >= todayStr && !input.value) {
            input.value = savedEventDate;
        }
    }

    // מילוי אוטומטי של שדות מספר אורחים בכל הדפים
    const guestInputsIds = ["event-guests", "supplier-guests"];
    for (const id of guestInputsIds) {
        const el = document.getElementById(id);
        if (el && savedEventGuests && !el.value) {
            el.value = savedEventGuests;
        }
    }

    // אם כבר נקבע אזור לאירוע, תיבות האזור בדף חיפוש האולם מסומנות בהתאם
    const savedEventRegions = getSavedEventRegions();
    if (savedEventRegions.length > 0) {
        document.querySelectorAll('#region-checkbox-group input[name="region"]').forEach(cb => {
            cb.checked = savedEventRegions.includes(cb.value);
        });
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
    let lastSearchParams = { guests: savedEventGuests || 300, date: savedEventDate || "" };
    let renderVenuesFn = null;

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

        /* אם התמונה מהאתר החיצוני לא נטענת, מוצג במקומה מלבן עם שם האולם */
        function showPlaceholderIfImageFails(img, name) {
            img.addEventListener("error", () => {
                const box = img.parentElement;
                box.className = "card-img-placeholder";
                box.textContent = name;
            });
        }

        function renderVenues(venuesList) {
            venuesContainer.innerHTML = "";
            const guestsCount = lastSearchParams.guests || getSavedEventGuests() || 300;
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

            const currentUser = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);
            const savedItems = (currentUser && currentUser.email) ? getSavedEventItems() : [];
            for (const venue of sortedList) {
                const totalCost = venue.pricePerPlate * guestsCount;
                const isAlreadySaved = savedItems.some(item => item.type === "venue" && item.id === venue.id);
                const btnClass = isAlreadySaved ? "btn btn-saved btn-block save-venue-btn" : "btn btn-primary btn-block save-venue-btn";
                const btnText = isAlreadySaved ? "שמור באירוע שלי ✓" : "שמירה לאירוע שלי";

                const card = document.createElement("article");
                card.className = "card card-bordered venue-card";
                card.innerHTML = `
                    <div class="card-img"><img src="${venue.image}" alt="${venue.name}" loading="lazy"></div>
                    <h3>${venue.name}</h3>
                    <p><strong>אזור:</strong> ${venue.regionName} (${venue.location}) | <strong>סגנון:</strong> ${venue.styleName}</p>
                    <p><strong>קיבולת:</strong> ${venue.minGuests} - ${venue.maxGuests} אורחים</p>
                    <p><strong>מחיר למנה:</strong> ₪${venue.pricePerPlate}</p>
                    <p><strong>עלות משוערת (${guestsCount} אורחים):</strong> ₪${totalCost.toLocaleString()}</p>
                    <p><a href="${venue.website}" class="btn-link" target="_blank" rel="noopener noreferrer">לאתר האולם</a></p>
                    <button type="button" class="${btnClass}" data-venue-id="${venue.id}">
                        ${btnText}
                    </button>
                `;
                showPlaceholderIfImageFails(card.querySelector(".card-img img"), venue.name);
                venuesContainer.appendChild(card);
            }
        }

        renderVenuesFn = renderVenues;

        /* מנקה תוצאות מחיפוש קודם, כדי שלא יוצגו ליד קלט חדש שלא עבר ולידציה */
        function clearVenueResults() {
            lastFilteredVenues = [];
            venuesContainer.innerHTML = "";
            if (venueResultsCount) venueResultsCount.textContent = 0;
            if (venueEmptyState) venueEmptyState.classList.add("hidden");
        }

        // טעינה ראשונית לפי תאריך ואורחים שמורים (אם קיימים)
        lastFilteredVenues = VENUES_DATA.filter(v => {
            const okDate = savedEventDate ? isItemAvailableOnDate("venue", v.id, savedEventDate) : true;
            const okGuests = savedEventGuests ? isItemCompatibleWithGuests("venue", v.id, savedEventGuests) : true;
            return okDate && okGuests;
        });
        renderVenues(lastFilteredVenues);

        if (sortSelect) {
            sortSelect.addEventListener("change", () => {
                // אין מה למיין (ולא נציג "לא נמצאו אולמות" אחרי קלט שגוי)
                if (lastFilteredVenues.length === 0) return;
                renderVenues(lastFilteredVenues);
            });
        }

        venueSearchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(venueSearchForm);
            clearVenueResults();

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

            const guestsNum = Number(guestsVal);
            if (!isValidGuestCount(guestsNum)) {
                showFieldError("event-guests", "error-guests", "נא להזין מספר אורחים שלם בין 20 ל-1500");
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
            if (!updateEventGuestsWithConflictCheck(guestsNum)) return;
            if (!updateEventRegionsWithConflictCheck(selectedRegions)) return;

            lastSearchParams = { guests: guestsNum, date: dateVal };
            hasSearched = true;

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

            const currentDateInputVal = document.getElementById("event-date")?.value || getSavedEventDate();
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

            const guestsInputVal = Number(document.getElementById("event-guests")?.value) || getSavedEventGuests();
            if (!isValidGuestCount(guestsInputVal)) {
                clearFormErrors(venueSearchForm);
                showFieldError("event-guests", "error-guests", "נא להזין מספר אורחים (20–1500) לפני שמירת אולם");
                return;
            }

            const venueId = parseInt(btn.getAttribute("data-venue-id"), 10);
            const venue = VENUES_DATA.find(v => v.id === venueId);
            if (!venue) return;

            if (!isItemAvailableOnDate("venue", venue.id, currentDateInputVal)) {
                alert(`מצטערים, האולם "${venue.name}" תפוס בתאריך ${formatDisplayDate(currentDateInputVal)}. בחרו תאריך אחר או אולם פנוי.`);
                return;
            }
            if (!isItemCompatibleWithGuests("venue", venue.id, guestsInputVal)) {
                alert(`מצטערים, האולם "${venue.name}" מתאים ל-${venue.minGuests} עד ${venue.maxGuests} אורחים בלבד.`);
                return;
            }

            const totalCost = venue.pricePerPlate * guestsInputVal;
            const detailsText = `${guestsInputVal} אורחים (₪${venue.pricePerPlate} למנה)`;

            const itemToSave = {
                id: venue.id,
                type: "venue",
                categoryName: "אולם",
                name: venue.name,
                details: detailsText,
                price: totalCost
            };

            if (!requireAuthForSave({ item: itemToSave, eventDate: currentDateInputVal, eventGuests: guestsInputVal })) return;

            if (!updateEventDateWithConflictCheck(currentDateInputVal)) return;
            if (!updateEventGuestsWithConflictCheck(guestsInputVal)) return;
            if (!updateEventRegionsWithConflictCheck(
                Array.from(document.querySelectorAll('input[name="region"]:checked')).map(cb => cb.value)
            )) return;
            lastSearchParams = { guests: guestsInputVal, date: currentDateInputVal };

            const result = saveEventItem(itemToSave);

            if (result.saved) {
                renderVenues(lastFilteredVenues);
                const actionMsg = result.replaced ? "הוחלף ונשמר" : "נשמר";
                alert(`האולם "${venue.name}" ${actionMsg} בהצלחה לעמוד "האירוע שלי"!${getConflictsWarningText(currentDateInputVal, guestsInputVal)}`);
            }
        });
    }

    /* ==========================================
       5. חיפוש וסינון ספקים דינמי (suppliers.html)
       ========================================== */
    const suppliersSearchForm = document.getElementById("search-suppliers-form");
    const suppliersContainer = document.getElementById("suppliers-container");
    const supplierResultsCount = document.getElementById("suppliers-results-count");
    const supplierGuestsInput = document.getElementById("supplier-guests");

    if (savedEventRegions.length > 0) {
        document.querySelectorAll('#supplier-region-group input[name="supplier-region"]').forEach(cb => {
            cb.checked = savedEventRegions.includes(cb.value);
        });
    }

    let lastFilteredSuppliers = SUPPLIERS_DATA.filter(s =>
        isItemAvailableOnDate("supplier", s.id, savedEventDate) &&
        isItemInRegions("supplier", s.id, savedEventRegions));
    let lastSupplierParams = { guests: savedEventGuests || null, date: savedEventDate || "" };
    let renderSuppliersFn = null;

    if (suppliersSearchForm && suppliersContainer && typeof SUPPLIERS_DATA !== "undefined") {

        /* חלון בחירה כשכבר נשמר ספק מאותה קטגוריה: אפשר להחליף אחד מהם או להוסיף כספק נוסף.
           מחזיר Promise עם { action: "add" } / { action: "replace", id } או null בביטול */
        function askSameCategoryChoice(existingSuppliers, newItem) {
            return new Promise(resolve => {
                const overlay = document.createElement("div");
                overlay.className = "modal";
                const box = document.createElement("div");
                box.className = "modal-content card";

                const title = document.createElement("h3");
                title.textContent = `כבר שמרת ספק בקטגוריית ${newItem.categoryName}`;
                box.appendChild(title);

                const text = document.createElement("p");
                text.textContent = `מה לעשות עם "${newItem.name}"?`;
                box.appendChild(text);

                const finish = (value) => {
                    overlay.remove();
                    resolve(value);
                };

                const actions = document.createElement("div");
                actions.className = "same-category-actions";

                const addBtn = document.createElement("button");
                addBtn.type = "button";
                addBtn.className = "btn btn-primary btn-block";
                addBtn.textContent = "הוספה כספק נוסף";
                addBtn.addEventListener("click", () => finish({ action: "add" }));
                actions.appendChild(addBtn);

                existingSuppliers.forEach(existing => {
                    const replaceBtn = document.createElement("button");
                    replaceBtn.type = "button";
                    replaceBtn.className = "btn btn-outline btn-block";
                    replaceBtn.textContent = `החלפה של ${existing.name}`;
                    replaceBtn.addEventListener("click", () => finish({ action: "replace", id: existing.id }));
                    actions.appendChild(replaceBtn);
                });

                const cancelBtn = document.createElement("button");
                cancelBtn.type = "button";
                cancelBtn.className = "btn btn-outline btn-block";
                cancelBtn.textContent = "ביטול";
                cancelBtn.addEventListener("click", () => finish(null));
                actions.appendChild(cancelBtn);

                box.appendChild(actions);
                overlay.appendChild(box);
                overlay.addEventListener("click", (e) => { if (e.target === overlay) finish(null); });
                document.body.appendChild(overlay);
            });
        }

        /* שומר ספק; אם כבר יש ספק באותה קטגוריה, שואל אם להחליף או להוסיף */
        async function saveSupplierWithChoice(itemToSave) {
            const sameCategory = getSavedEventItems().filter(item =>
                item.type === "supplier" && item.categoryName === itemToSave.categoryName && item.id !== itemToSave.id);
            let opts;
            if (sameCategory.length > 0) {
                const choice = await askSameCategoryChoice(sameCategory, itemToSave);
                if (!choice) return { saved: false, replaced: false };
                opts = { sameCategoryChoice: choice };
            }
            return saveEventItem(itemToSave, opts);
        }
        window.saveSupplierWithChoice = saveSupplierWithChoice;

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

            const currentUser = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);
            const savedItems = (currentUser && currentUser.email) ? getSavedEventItems() : [];
            const activeGuests = lastSupplierParams.guests || getSavedEventGuests();

            for (const supplier of suppliersList) {
                const finalPrice = calculateSupplierPrice(supplier, activeGuests);
                const cateringNote = (supplier.category === "catering" && activeGuests)
                    ? ` (לפי ${activeGuests} אורחים × ₪${supplier.pricePerPlate})`
                    : "";

                const isAlreadySaved = savedItems.some(item => item.type === "supplier" && item.id === supplier.id);
                const btnClass = isAlreadySaved ? "btn btn-saved btn-block save-supplier-btn" : "btn btn-primary btn-block save-supplier-btn";
                const btnText = isAlreadySaved ? "שמור באירוע שלי ✓" : "שמירה לאירוע שלי";

                const card = document.createElement("article");
                card.className = "card card-bordered supplier-card";
                card.innerHTML = `
                    <div class="card-img-placeholder">${supplier.image} ${supplier.name}</div>
                    <h3>${supplier.name}</h3>
                    <p><strong>קטגוריה:</strong> ${supplier.categoryName}</p>
                    <p><strong>אזורי פעילות:</strong> ${supplier.regions.map(r => REGION_NAMES[r]).join(", ")}</p>
                    <p class="supplier-desc">${supplier.description}</p>
                    <p><strong>דירוג:</strong> ⭐ ${supplier.rating}</p>
                    <p><strong>מחיר משוער:</strong> ₪${finalPrice.toLocaleString()}${cateringNote}</p>
                    <button type="button" class="${btnClass}" data-supplier-id="${supplier.id}">
                        ${btnText}
                    </button>
                `;
                suppliersContainer.appendChild(card);
            }
        }

        function getSelectedSupplierRegions() {
            return Array.from(document.querySelectorAll('input[name="supplier-region"]:checked')).map(cb => cb.value);
        }

        function filterSuppliers({ categories, regions, date, guests, minBudget, maxBudget }) {
            return SUPPLIERS_DATA.filter(supplier => {
                const price = calculateSupplierPrice(supplier, guests);
                return isItemAvailableOnDate("supplier", supplier.id, date)
                    && categories.includes(supplier.category)
                    && isItemInRegions("supplier", supplier.id, regions)
                    && price >= minBudget && price <= maxBudget;
            });
        }

        renderSuppliersFn = renderSuppliers;
        renderSuppliers(lastFilteredSuppliers);

        // עדכון דינמי של מחיר הקייטרינג בכרטיסים בזמן הקלדת מספר אורחים
        if (supplierGuestsInput) {
            supplierGuestsInput.addEventListener("input", () => {
                const val = Number(supplierGuestsInput.value);
                if (isValidGuestCount(val)) {
                    lastSupplierParams.guests = val;
                    renderSuppliers(lastFilteredSuppliers);
                }
            });
        }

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

            const guestsInputVal = supplierGuestsInput ? supplierGuestsInput.value : "";
            const guestsNum = Number(guestsInputVal);
            if (!isValidGuestCount(guestsNum)) {
                showDynamicError(supplierGuestsInput, "נא להזין מספר אורחים שלם בין 20 ל-1500");
                return;
            }

            const minBudgetInput = document.getElementById("supplier-min-budget");
            const maxBudgetInput = document.getElementById("supplier-max-budget");
            const minBudgetVal = minBudgetInput ? minBudgetInput.value.trim() : "";
            const maxBudgetVal = maxBudgetInput ? maxBudgetInput.value.trim() : "";
            let minBudget = 0;
            let maxBudget = Infinity;

            if (minBudgetVal !== "") {
                const parsedMin = Number(minBudgetVal);
                if (!Number.isInteger(parsedMin) || parsedMin < 0) {
                    showDynamicError(minBudgetInput, "נא להזין מחיר מינימלי שלם (0 ומעלה)");
                    return;
                }
                minBudget = parsedMin;
            }

            if (maxBudgetVal !== "") {
                const parsedBudget = parseInt(maxBudgetVal, 10);
                if (isNaN(parsedBudget) || parsedBudget <= 0) {
                    showDynamicError(maxBudgetInput, "נא להזין תקציב מקסימלי חיובי (גדול מ-0)");
                    return;
                }
                maxBudget = parsedBudget;
            }

            if (minBudget > maxBudget) {
                showDynamicError(maxBudgetInput, "המחיר המקסימלי צריך להיות גדול מהמינימלי");
                return;
            }

            const selectedSupplierRegions = getSelectedSupplierRegions();
            if (selectedSupplierRegions.length === 0) {
                alert("יש לבחור לפחות אזור אחד");
                return;
            }

            if (!updateEventDateWithConflictCheck(dateVal)) return;
            if (!updateEventGuestsWithConflictCheck(guestsNum)) return;
            if (!updateEventRegionsWithConflictCheck(selectedSupplierRegions)) return;

            lastSupplierParams = { guests: guestsNum, date: dateVal };
            hasSearched = true;

            lastFilteredSuppliers = filterSuppliers({
                categories: selectedCategories, regions: selectedSupplierRegions,
                date: dateVal, guests: guestsNum, minBudget, maxBudget
            });

            renderSuppliers(lastFilteredSuppliers);
        });

        // שינוי קטגוריה או אזור מעדכן את התוצאות מיד, כל עוד שאר הפרטים כבר תקינים
        suppliersSearchForm.addEventListener("change", (e) => {
            if (!e.target.matches('input[name="supplier-type"], input[name="supplier-region"]')) return;
            const categories = Array.from(document.querySelectorAll('input[name="supplier-type"]:checked')).map(cb => cb.value);
            const regions = getSelectedSupplierRegions();
            const dateVal = document.getElementById("supplier-date").value;
            const guestsNum = Number(supplierGuestsInput.value);
            const minVal = document.getElementById("supplier-min-budget").value.trim();
            const maxVal = document.getElementById("supplier-max-budget").value.trim();
            const minBudget = minVal === "" ? 0 : Number(minVal);
            const maxBudget = maxVal === "" ? Infinity : Number(maxVal);
            if (categories.length === 0 || regions.length === 0) return;
            if (!hasSearched && !dateVal) return;
            if (!dateVal || dateVal < todayStr || !isValidGuestCount(guestsNum)) return;
            if (isNaN(minBudget) || isNaN(maxBudget) || minBudget < 0 || maxBudget <= 0 || minBudget > maxBudget) return;
            lastSupplierParams = { guests: guestsNum, date: dateVal };
            lastFilteredSuppliers = filterSuppliers({ categories, regions, date: dateVal, guests: guestsNum, minBudget, maxBudget });
            renderSuppliers(lastFilteredSuppliers);
        });

        // שמירת ספק לאירוע שלי
        suppliersContainer.addEventListener("click", async (e) => {
            const btn = e.target.closest(".save-supplier-btn");
            if (!btn) return;

            const supplierDateInput = document.getElementById("supplier-date");
            const currentDateVal = supplierDateInput?.value || getSavedEventDate();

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

            const guestsNum = Number(supplierGuestsInput?.value) || getSavedEventGuests();
            if (!isValidGuestCount(guestsNum)) {
                clearFormErrors(suppliersSearchForm);
                showDynamicError(supplierGuestsInput, "נא להזין מספר אורחים (20–1500) לפני שמירת ספק");
                return;
            }

            const supplierId = parseInt(btn.getAttribute("data-supplier-id"), 10);
            const supplier = SUPPLIERS_DATA.find(s => s.id === supplierId);
            if (!supplier) return;

            if (!isItemAvailableOnDate("supplier", supplier.id, currentDateVal)) {
                alert(`מצטערים, הספק "${supplier.name}" תפוס בתאריך ${formatDisplayDate(currentDateVal)}. בחרו תאריך אחר או ספק פנוי.`);
                return;
            }

            const finalPrice = calculateSupplierPrice(supplier, guestsNum);
            const detailsText = supplier.category === "catering"
                ? `קייטרינג ל-${guestsNum} מוזמנים (₪${supplier.pricePerPlate} למנה)`
                : "חבילת שירות מלאה";

            const itemToSave = {
                id: supplier.id,
                type: "supplier",
                categoryName: supplier.categoryName,
                name: supplier.name,
                details: detailsText,
                price: finalPrice
            };

            if (!requireAuthForSave({ item: itemToSave, eventDate: currentDateVal, eventGuests: guestsNum })) return;

            if (!updateEventDateWithConflictCheck(currentDateVal)) return;
            if (!updateEventGuestsWithConflictCheck(guestsNum)) return;
            if (!updateEventRegionsWithConflictCheck(getSelectedSupplierRegions())) return;
            lastSupplierParams = { guests: guestsNum, date: currentDateVal };

            const result = await saveSupplierWithChoice(itemToSave);

            if (result.saved) {
                renderSuppliers(lastFilteredSuppliers);
                const actionMsg = result.replaced ? "הוחלף ונשמר" : "נשמר";
                alert(`הספק "${supplier.name}" ${actionMsg} בהצלחה לעמוד "האירוע שלי"!${getConflictsWarningText(currentDateVal, guestsNum)}`);
            }
        });
    }

    /* ==========================================
       6. עמוד האירוע שלי: תאריך, אורחים, התראות, תקציב והסרה (my-event.html)
       ========================================== */
    const myEventTbody = document.getElementById("my-event-tbody");

    function renderMyEventPage() {
        if (!myEventTbody) return;

        const items = getSavedEventItems();
        const totalBudget = getSavedTotalBudget();
        const currentEventDate = getSavedEventDate();
        const currentEventGuests = getSavedEventGuests();
        const isDateExpired = Boolean(currentEventDate && currentEventDate < todayStr);
        let usedBudget = 0;
        let hasIncompatibleItems = false;

        const dateDisplayEl = document.getElementById("my-event-date-display");
        if (dateDisplayEl) {
            if (!currentEventDate) {
                dateDisplayEl.textContent = "טרם נבחר תאריך לאירוע (לחצו על 'עריכת תאריך' לקביעת תאריך)";
            } else if (isDateExpired) {
                dateDisplayEl.innerHTML = `תאריך החתונה הנבחר: ${formatDisplayDate(currentEventDate)} <span class="status-badge-unavailable">(תאריך האירוע כבר חלף — מומלץ לעדכן לתאריך עתידי)</span>`;
            } else {
                dateDisplayEl.textContent = `תאריך החתונה הנבחר: ${formatDisplayDate(currentEventDate)}`;
            }
        }

        const currentRegions = getSavedEventRegions();
        const regionDisplayEl = document.getElementById("my-event-region-display");
        if (regionDisplayEl) {
            regionDisplayEl.textContent = currentRegions.length > 0
                ? `אזור האירוע: ${currentRegions.map(r => REGION_NAMES[r]).join(", ")}`
                : "טרם נבחר אזור לאירוע (לחצו על 'עריכת אזור' לבחירה)";
        }

        const guestsDisplayEl = document.getElementById("my-event-guests-display");
        if (guestsDisplayEl) {
            guestsDisplayEl.textContent = currentEventGuests
                ? `מספר אורחים מוזמנים: ${currentEventGuests.toLocaleString()} אורחים`
                : "טרם הוזן מספר אורחים (לחצו על 'עריכת אורחים' להגדרה)";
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
                const isDateOk = isItemAvailableOnDate(item.type, item.id, currentEventDate);
                const isGuestsOk = isItemCompatibleWithGuests(item.type, item.id, currentEventGuests);
                const isRegionOk = isItemInRegions(item.type, item.id, currentRegions);
                const isFullyCompatible = isDateOk && isGuestsOk && isRegionOk;

                if (!isFullyCompatible) {
                    hasIncompatibleItems = true;
                }

                let badgesHtml = "";
                if (!isDateOk) {
                    badgesHtml += `<br><span class="status-badge-unavailable">תפוס בתאריך האירוע!</span>`;
                }
                if (!isGuestsOk) {
                    const venue = VENUES_DATA.find(v => v.id === item.id);
                    const capText = venue ? ` (${venue.minGuests}-${venue.maxGuests})` : "";
                    badgesHtml += `<br><span class="status-badge-unavailable">לא מתאים לכמות האורחים${capText}!</span>`;
                }
                if (!isRegionOk) {
                    badgesHtml += `<br><span class="status-badge-unavailable">לא באזור האירוע!</span>`;
                }
                if (isFullyCompatible && !isDateExpired && (currentEventDate || currentEventGuests || currentRegions.length > 0)) {
                    badgesHtml += `<br><span class="status-badge-available">תואם לפרטי האירוע ✓</span>`;
                }

                const replaceLink = !isFullyCompatible
                    ? `<a href="${item.type === "venue" ? "search-venue.html" : "suppliers.html"}" class="btn btn-primary btn-sm">החלפה</a> `
                    : "";

                const tr = document.createElement("tr");
                if (!isFullyCompatible) {
                    tr.className = "row-unavailable";
                }

                tr.innerHTML = `
                    <td>${item.categoryName}</td>
                    <td>${item.name}</td>
                    <td>${item.details || "-"}${badgesHtml}</td>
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
        const alertDetailsSpan = document.getElementById("alert-event-details");
        if (alertBox) {
            if (isDateExpired) {
                if (alertDetailsSpan) {
                    alertDetailsSpan.textContent = "תאריך האירוע השמור במערכת כבר עבר. לחצו על 'עריכת תאריך' כדי לבחור תאריך חדש ולוודא שהאולם והספקים פנויים.";
                }
                alertBox.classList.remove("hidden");
            } else if (hasIncompatibleItems) {
                if (alertDetailsSpan) {
                    alertDetailsSpan.textContent = "חלק מהבחירות שלך אינן זמינות בתאריך, אינן מתאימות למספר האורחים או אינן באזור האירוע. מומלץ להחליף את הפריטים המסומנים.";
                }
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

        if (remainingBudget < 0) {
            if (warningMsg) warningMsg.classList.remove("hidden");
            if (progressBar) progressBar.style.backgroundColor = "var(--danger-color)";
        } else {
            if (warningMsg) warningMsg.classList.add("hidden");
            if (progressBar) progressBar.style.backgroundColor = "var(--primary-color)";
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

    // חיבור מודאל עריכת תאריך אירוע (כולל הקפצת אישור אם יש התנגשות)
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

            if (!updateEventDateWithConflictCheck(newDate)) return;

            renderMyEventPage();
            dateModal.classList.add("hidden");
        });
    }

    // חיבור מודאל עריכת מספר אורחים (כולל חישוב מחדש והקפצת אישור אם יש התנגשות)
    const guestsModal = document.getElementById("guests-modal");
    const editGuestsForm = document.getElementById("edit-guests-form");
    setupModal("guests-modal", "open-guests-modal", "close-guests-modal", "edit-guests-form", () => {
        const input = document.getElementById("new-event-guests");
        if (input) {
            input.value = getSavedEventGuests() || "";
        }
    });

    if (editGuestsForm && guestsModal) {
        editGuestsForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(editGuestsForm);

            const input = document.getElementById("new-event-guests");
            const newGuests = Number(input.value);

            if (!isValidGuestCount(newGuests)) {
                showFieldError("new-event-guests", "error-new-guests", "נא להזין מספר אורחים תקין (בין 20 ל-1,500)");
                return;
            }

            if (!updateEventGuestsWithConflictCheck(newGuests)) return;

            renderMyEventPage();
            guestsModal.classList.add("hidden");
        });
    }

    // חיבור מודאל עריכת אזור האירוע (כולל הקפצת אישור אם יש התנגשות)
    const regionModal = document.getElementById("region-modal");
    const editRegionForm = document.getElementById("edit-region-form");
    setupModal("region-modal", "open-region-modal", "close-region-modal", "edit-region-form", () => {
        const saved = getSavedEventRegions();
        document.querySelectorAll('#edit-region-form input[name="new-region"]').forEach(cb => {
            cb.checked = saved.includes(cb.value);
        });
    });

    if (editRegionForm && regionModal) {
        editRegionForm.addEventListener("submit", (e) => {
            e.preventDefault();
            clearFormErrors(editRegionForm);

            const chosen = Array.from(
                editRegionForm.querySelectorAll('input[name="new-region"]:checked')
            ).map(cb => cb.value);

            if (chosen.length === 0) {
                showFieldError("", "error-new-region", "יש לבחור לפחות אזור אחד");
                return;
            }

            if (!updateEventRegionsWithConflictCheck(chosen)) return;

            renderMyEventPage();
            regionModal.classList.add("hidden");
        });
    }

    /* ==========================================
       7. השלמת שמירה אוטומטית לאחר חזרה מהתחברות/הרשמה
       ========================================== */
    const pendingData = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.PENDING_SAVE), null);
    const loggedInUser = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER), null);

    if (pendingData && loggedInUser) {
        const currentPage = window.location.pathname.split("/").pop();
        if (currentPage === pendingData.returnUrl && !pendingData.item) {
            sessionStorage.removeItem(STORAGE_KEYS.PENDING_SAVE);
        } else if (currentPage === pendingData.returnUrl) {
            sessionStorage.removeItem(STORAGE_KEYS.PENDING_SAVE);
            const searchForm = getSearchForm();
            restoreFormState(searchForm, pendingData.formState);
            const dateOk = updateEventDateWithConflictCheck(pendingData.eventDate);
            const guestsOk = dateOk && updateEventGuestsWithConflictCheck(pendingData.eventGuests);
            // מריץ שוב את החיפוש שהמשתמש ביצע לפני ההתחברות
            if (searchForm && pendingData.hasSearched) {
                searchForm.requestSubmit();
            }
            if (dateOk && guestsOk) {
                const res = pendingData.item.type === "supplier" && window.saveSupplierWithChoice
                    ? await window.saveSupplierWithChoice(pendingData.item)
                    : saveEventItem(pendingData.item);
                if (res.saved) {
                    // אם לא בוצע חיפוש לפני ההתחברות, הרשימה מסוננת לפי פרטי האירוע שנשמרו
                    if (!pendingData.hasSearched) {
                        lastFilteredVenues = lastFilteredVenues.filter(v =>
                            isItemAvailableOnDate("venue", v.id, pendingData.eventDate) &&
                            isItemCompatibleWithGuests("venue", v.id, pendingData.eventGuests));
                        lastFilteredSuppliers = lastFilteredSuppliers.filter(s =>
                            isItemAvailableOnDate("supplier", s.id, pendingData.eventDate));
                    }
                    if (renderVenuesFn) renderVenuesFn(lastFilteredVenues);
                    if (renderSuppliersFn) renderSuppliersFn(lastFilteredSuppliers);
                    const actionMsg = res.replaced ? "הוחלף ונשמר" : "נשמר";
                    alert(`הפריט "${pendingData.item.name}" ${actionMsg} בהצלחה לעמוד "האירוע שלי"!${getConflictsWarningText(pendingData.eventDate, pendingData.eventGuests)}`);
                }
            }
        }
    }
});