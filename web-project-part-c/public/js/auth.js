document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const gotoRegisterBtn = document.getElementById('goto-register-btn');
    const gotoLoginBtn = document.getElementById('goto-login-btn');

    if (gotoRegisterBtn && gotoLoginBtn) {
        gotoRegisterBtn.addEventListener('click', () => {
            clearFormErrors(loginForm);
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
        });
        gotoLoginBtn.addEventListener('click', () => {
            clearFormErrors(registerForm);
            registerForm.classList.add('hidden');
            loginForm.classList.remove('hidden');
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearFormErrors(registerForm);

            const nameInput = document.getElementById('reg-name');
            const emailInput = document.getElementById('reg-email');
            const passwordInput = document.getElementById('reg-password');
            const confirmInput = document.getElementById('reg-confirm-password');

            const name = nameInput.value.trim();
            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;

            if (!name) return showDynamicError(nameInput, 'נא להזין שם מלא');
            if (!email || !isValidEmail(email)) return showDynamicError(emailInput, 'נא להזין כתובת אימייל תקינה');
            if (!password || password.length < 6) return showDynamicError(passwordInput, 'הסיסמה חייבת להכיל לפחות 6 תווים');
            if (password !== confirmPassword) return showDynamicError(confirmInput, 'הסיסמה ואימות הסיסמה אינם תואמים');

            try {
                const res = await API.register({ name, email, password });
                setCurrentUser(res.user);
                showToast('ההרשמה הושלמה בהצלחה! מעביר אותך...', 'success');
                setTimeout(() => { window.location.href = 'search-venue.html'; }, 800);
            } catch (err) {
                if (err.message.includes('אימייל')) {
                    showDynamicError(emailInput, err.message);
                } else {
                    showToast(err.message, 'error');
                }
            }
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearFormErrors(loginForm);

            const emailInput = document.getElementById('login-email');
            const passwordInput = document.getElementById('login-password');

            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value;

            if (!email || !isValidEmail(email)) return showDynamicError(emailInput, 'נא להזין כתובת אימייל תקינה');
            if (!password) return showDynamicError(passwordInput, 'נא להזין סיסמה');

            try {
                const res = await API.login({ email, password });
                setCurrentUser(res.user);
                showToast(`ברוך הבא, ${res.user.name}!`, 'success');
                setTimeout(() => { window.location.href = 'my-event.html'; }, 800);
            } catch (err) {
                showDynamicError(passwordInput, err.message);
            }
        });
    }
});