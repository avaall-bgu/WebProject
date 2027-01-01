/* ==========================================
   ui.js - ניהול הודעות למשתמש (Toast) ומודאל אישור מותאם
   מחליף לחלוטין את alert() ו-confirm() של הדפדפן
   ========================================== */

function getToastContainer() {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.className = "toast-container";
        document.body.appendChild(container);
    }
    return container;
}

/**
 * מציג הודעה צפה שאינה עוצרת את המשתמש
 * @param {string} message - תוכן ההודעה
 * @param {'success'|'error'|'warning'|'info'} type - סוג ההודעה
 * @param {number} duration - זמן תצוגה במילישניות
 */
function showToast(message, type = "info", duration = 4500) {
    const container = getToastContainer();
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    const textSpan = document.createElement("span");
    textSpan.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-close";
    closeBtn.setAttribute("aria-label", "סגור הודעה");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => toast.remove());

    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    if (duration > 0) {
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, duration);
    }
}

/**
 * מודאל אישור מעוצב במקום confirm() של הדפדפן
 * @returns {Promise<boolean>}
 */
function showConfirmModal(title, message, confirmText = "אישור", cancelText = "ביטול") {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "modal";

        const box = document.createElement("div");
        box.className = "modal-content card";

        const titleEl = document.createElement("h3");
        titleEl.textContent = title;

        const msgEl = document.createElement("p");
        msgEl.style.whiteSpace = "pre-line";
        msgEl.textContent = message;

        const actions = document.createElement("div");
        actions.className = "flex-between modal-actions";

        const confirmBtn = document.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.className = "btn btn-primary";
        confirmBtn.textContent = confirmText;

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "btn btn-outline";
        cancelBtn.textContent = cancelText;

        const cleanup = (result) => {
            overlay.remove();
            resolve(result);
        };

        confirmBtn.addEventListener("click", () => cleanup(true));
        cancelBtn.addEventListener("click", () => cleanup(false));
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) cleanup(false);
        });

        actions.appendChild(confirmBtn);
        actions.appendChild(cancelBtn);
        box.appendChild(titleEl);
        box.appendChild(msgEl);
        box.appendChild(actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);
    });
}

/**
 * חלון עם כמה אפשרויות לבחירה, וכפתור ביטול
 * @param {{text: string, value: any}[]} choices
 * @returns {Promise<any>} הערך של האפשרות שנבחרה, או null בביטול
 */
function showChoiceModal(title, message, choices, cancelText = "ביטול") {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "modal";
        overlay.innerHTML = `
            <div class="modal-content card">
                <h3></h3>
                <p></p>
                <div class="same-category-actions"></div>
            </div>`;
        overlay.querySelector("h3").textContent = title;
        overlay.querySelector("p").textContent = message;

        const finish = (value) => {
            overlay.remove();
            resolve(value);
        };

        const actions = overlay.querySelector(".same-category-actions");
        [...choices, { text: cancelText, value: null }].forEach((choice, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `btn ${index === 0 ? "btn-primary" : "btn-outline"} btn-block`;
            button.textContent = choice.text;
            button.addEventListener("click", () => finish(choice.value));
            actions.appendChild(button);
        });

        overlay.addEventListener("click", (e) => { if (e.target === overlay) finish(null); });
        document.body.appendChild(overlay);
    });
}
