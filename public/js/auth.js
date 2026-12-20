(function initAuthPage() {
  const { escapeHtml } = window.Store;
  const { initLayout, showToast, setButtonLoading, refreshIcons } = window.UI;

  initLayout('auth');

  const params = new URLSearchParams(window.location.search);
  const redirectTarget = params.get('redirect') || '';

  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const alertBox = document.getElementById('auth-alert');

  function showTab(mode) {
    alertBox.innerHTML = '';
    if (mode === 'register') {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      registerForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
    } else {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      loginForm.classList.remove('hidden');
      registerForm.classList.add('hidden');
    }
  }

  tabLogin.addEventListener('click', () => showTab('login'));
  tabRegister.addEventListener('click', () => showTab('register'));
  if (params.get('mode') === 'register') showTab('register');

  function showError(msg) {
    alertBox.innerHTML = `<div class="alert alert-error"><i data-lucide="alert-circle" style="width:17px;height:17px;flex-shrink:0;"></i><span>${escapeHtml(msg)}</span></div>`;
    refreshIcons();
  }

  function safeRedirect(user) {
    if (redirectTarget && redirectTarget.startsWith('/') && !redirectTarget.startsWith('//')) {
      window.location.href = redirectTarget;
      return;
    }
    window.location.href = user.role === 'admin' ? '/admin.html' : '/profile.html';
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.innerHTML = '';
    const btn = document.getElementById('login-submit-btn');
    setButtonLoading(btn, true, 'Signing In...');

    try {
      const data = await window.API.post('/api/auth/login', {
        email: document.getElementById('login-email').value.trim(),
        password: document.getElementById('login-password').value,
      });
      window.Store.setSession(data.user, data.token);
      showToast(data.message, 'success');
      setTimeout(() => safeRedirect(data.user), 350);
    } catch (err) {
      showError(err.message);
      setButtonLoading(btn, false);
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.innerHTML = '';
    const btn = document.getElementById('reg-submit-btn');
    setButtonLoading(btn, true, 'Creating Account...');

    try {
      const data = await window.API.post('/api/auth/register', {
        name: document.getElementById('reg-name').value.trim(),
        email: document.getElementById('reg-email').value.trim(),
        phone: document.getElementById('reg-phone').value.trim(),
        password: document.getElementById('reg-password').value,
      });
      window.Store.setSession(data.user, data.token);
      showToast(data.message, 'success');
      setTimeout(() => safeRedirect(data.user), 350);
    } catch (err) {
      showError(err.message);
      setButtonLoading(btn, false);
    }
  });
})();
