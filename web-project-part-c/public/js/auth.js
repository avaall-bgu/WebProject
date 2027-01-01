/* ==========================================
   auth.js - טפסי ההתחברות וההרשמה
   ========================================== */

/* מציג שגיאה ליד השדה שהשרת ציין, או כהודעה בעמוד אם לא צוין שדה */
function showServerError(err, inputsByField) {
    const input = inputsByField[err.field];
    if (input) {
        showDynamicError(input, err.message);
    } else {
        showToast(err.message, 'error');
    }
}

/* אחרי ההתחברות חוזרים לעמוד שממנו הגיעו, או לדף הבית */
function leaveWithMessage(message) {
    const pending = readPendingAction();
    showToast(message, 'success');
    setTimeout(() => { window.location.href = pending ? pending.page : 'index.html'; }, 800);
}

function switchForms(formToHide, formToShow) {
    clearFormErrors(formToHide);
    formToHide.classList.add('hidden');
    formToShow.classList.remove('hidden');
}

async function submitRegister(e) {
    e.preventDefault();
    clearFormErrors(e.target);

    const nameInput = document.getElementById('reg-name');
    const emailInput = document.getElementById('reg-email');
    const passwordInput = document.getElementById('reg-password');
    const confirmInput = document.getElementById('reg-confirm-password');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!name) return showDynamicError(nameInput, 'נא להזין שם מלא');
    if (!isValidEmail(email)) return showDynamicError(emailInput, 'נא להזין כתובת אימייל תקינה');
    if (password.length < 6) return showDynamicError(passwordInput, 'הסיסמה חייבת להכיל לפחות 6 תווים');
    if (password !== confirmInput.value) return showDynamicError(confirmInput, 'הסיסמה ואימות הסיסמה אינם תואמים');

    try {
        await API.register({ name, email, password });
        leaveWithMessage('ההרשמה הושלמה בהצלחה!');
    } catch (err) {
        showServerError(err, { name: nameInput, email: emailInput, password: passwordInput });
    }
}

async function submitLogin(e) {
    e.preventDefault();
    clearFormErrors(e.target);

    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!isValidEmail(email)) return showDynamicError(emailInput, 'נא להזין כתובת אימייל תקינה');
    if (!password) return showDynamicError(passwordInput, 'נא להזין סיסמה');

    try {
        const { user } = await API.login({ email, password });
        leaveWithMessage(`ברוך הבא, ${user.name}!`);
    } catch (err) {
        showServerError(err, { email: emailInput, password: passwordInput });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    document.getElementById('goto-register-btn').addEventListener('click', () => switchForms(loginForm, registerForm));
    document.getElementById('goto-login-btn').addEventListener('click', () => switchForms(registerForm, loginForm));

    loginForm.addEventListener('submit', submitLogin);
    registerForm.addEventListener('submit', submitRegister);
});
