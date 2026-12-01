/* ===== NGALAM — Auth: LOGIN (Username / Email + Cek Deactive, LocalStorage) ===== */
(() => {
  'use strict';

  const USERS_KEY = 'ngalam_users';
  const SESSION_KEY = 'ngalam_current_user';
  const $ = id => document.getElementById(id);

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
    catch { return []; }
  }
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch { return null; }
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'auth-backdrop';
  backdrop.id = 'loginBackdrop';
  backdrop.innerHTML = `
    <div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="loginTitle">
      <button type="button" class="auth-close" id="loginClose" aria-label="Tutup">×</button>
      <span class="auth-kicker">WELCOME BACK</span>
      <h2 id="loginTitle">Masuk</h2>
      <p class="auth-sub">Login menggunakan username atau email yang sudah terdaftar.</p>

      <div class="auth-alert" id="loginAlert" role="alert"></div>

      <form id="loginForm" novalidate autocomplete="on">
        <div class="auth-field" data-field="identifier">
          <label for="logIdentifier">Username atau Email</label>
          <input id="logIdentifier" name="identifier" type="text" placeholder="username atau nama@email.com" autocomplete="username">
          <div class="auth-error"></div>
        </div>

        <div class="auth-field" data-field="password">
          <label for="logPassword">Password</label>
          <div class="auth-input-wrap">
            <input id="logPassword" name="password" type="password" placeholder="Password kamu" autocomplete="current-password">
            <button type="button" class="auth-toggle-pass" id="logToggle">Lihat</button>
          </div>
          <div class="auth-error"></div>
        </div>

        <button type="submit" class="auth-submit" id="loginSubmit">Login</button>
      </form>

      <p class="auth-switch">Belum punya akun? <a href="#register" id="goRegister">Daftar</a></p>
    </div>`;
  document.body.appendChild(backdrop);

  const form = $('loginForm');
  const alertBox = $('loginAlert');
  const submitBtn = $('loginSubmit');
  const fieldEl = name => form.querySelector(`[data-field="${name}"]`);

  let lastFocus = null;
  function resetForm() {
    form.reset();
    alertBox.className = 'auth-alert';
    alertBox.textContent = '';
    form.querySelectorAll('.auth-field').forEach(f => f.classList.remove('has-error', 'is-valid'));
    $('logPassword').type = 'password';
    $('logToggle').textContent = 'Lihat';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Login';
  }
  function openLogin() {
    lastFocus = document.activeElement;
    resetForm();
    backdrop.classList.add('is-open');
    document.body.classList.add('auth-open');
    setTimeout(() => $('logIdentifier').focus(), 60);
  }
  function closeLogin() {
    backdrop.classList.remove('is-open');
    document.body.classList.remove('auth-open');
    if (location.hash === '#login') history.replaceState(null, '', location.pathname + location.search);
    lastFocus?.focus?.();
  }

  document.addEventListener('click', e => {
    if (e.target.closest('a[href="#login"]')) { e.preventDefault(); openLogin(); }
  });
  $('loginClose').addEventListener('click', closeLogin);
  backdrop.addEventListener('click', e => { if (e.target === backdrop) closeLogin(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) closeLogin();
  });
  window.addEventListener('hashchange', () => { if (location.hash === '#login') openLogin(); });
  if (location.hash === '#login') openLogin();

  $('goRegister').addEventListener('click', () => closeLogin());

  $('logToggle').addEventListener('click', () => {
    const input = $('logPassword');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    $('logToggle').textContent = show ? 'Sembunyikan' : 'Lihat';
  });

  const rules = {
    identifier: v => !v.trim() ? 'Username atau email wajib diisi.' : '',
    password: v => !v ? 'Password wajib diisi.' : ''
  };
  function validateField(name) {
    const wrap = fieldEl(name);
    const msg = rules[name](form.elements[name].value);
    wrap.classList.toggle('has-error', !!msg);
    wrap.querySelector('.auth-error').textContent = msg;
    return !msg;
  }
  Object.keys(rules).forEach(name => {
    form.elements[name].addEventListener('blur', () => validateField(name));
    form.elements[name].addEventListener('input', () => {
      if (fieldEl(name).classList.contains('has-error')) validateField(name);
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    alertBox.className = 'auth-alert';

    const results = Object.keys(rules).map(validateField);
    if (results.includes(false)) {
      form.querySelector('.has-error input')?.focus();
      return;
    }

    const inputId = form.elements.identifier.value.trim().toLowerCase();
    const password = form.elements.password.value;
    const users = getUsers();

    const user = users.find(u =>
      (u.email === inputId || u.username === inputId) && u.password === password
    );

    if (!user) {
      alertBox.className = 'auth-alert is-error';
      alertBox.textContent = 'Username/email belum terdaftar atau password salah.';
      form.elements.password.value = '';
      return;
    }

    if (user.status === 'deactivated') {
      alertBox.className = 'auth-alert is-error';
      alertBox.textContent = 'Akun kamu sedang dinonaktifkan oleh admin. Hubungi admin NGALAM.';
      return;
    }

    localStorage.setItem(SESSION_KEY, JSON.stringify({
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email
    }));
    alertBox.className = 'auth-alert is-success';
    alertBox.textContent = `Selamat datang kembali, ${user.name}!`;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Berhasil ✓';
    showLoggedIn(user.name);
    setTimeout(closeLogin, 900);
  });

  const desktopBox = document.querySelector('.desktop-auth-actions');
  const mobileBox = document.querySelector('.mobile-auth-links');
  const original = {
    desktop: desktopBox ? desktopBox.innerHTML : '',
    mobile: mobileBox ? mobileBox.innerHTML : ''
  };

  function buildUserLinks(box, prefix, name) {
    if (!box) return;
    const first = (name || 'Akun').trim().split(/\s+/)[0];
    const shortName = first.length > 14 ? first.slice(0, 13) + '…' : first;

    const greet = document.createElement('a');
    greet.className = `${prefix}-login-link`;
    greet.href = '#akun';
    greet.dataset.auth = 'user';
    greet.textContent = `Hai, ${shortName}`;

    const out = document.createElement('a');
    out.className = `${prefix}-register-link`;
    out.href = '#logout';
    out.textContent = 'Logout';

    box.replaceChildren(greet, out);
  }
  function showLoggedIn(name) {
    buildUserLinks(desktopBox, 'desktop', name);
    buildUserLinks(mobileBox, 'mobile', name);
    document.body.classList.add('is-logged-in');
  }
  function showLoggedOut() {
    if (desktopBox) desktopBox.innerHTML = original.desktop;
    if (mobileBox) mobileBox.innerHTML = original.mobile;
    document.body.classList.remove('is-logged-in');
  }

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href="#akun"], a[href="#logout"]');
    if (!link) return;
    e.preventDefault();
    if (link.getAttribute('href') !== '#logout') return;
    localStorage.removeItem(SESSION_KEY);
    showLoggedOut();
  });

  /* cek sesi + pastikan akun belum dihapus/dinonaktifkan admin */
  const activeUser = getSession();
  if (activeUser) {
    const freshUser = getUsers().find(u => u.email === activeUser.email && u.status !== 'deactivated');
    if (freshUser) {
      showLoggedIn(freshUser.name);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }
})();