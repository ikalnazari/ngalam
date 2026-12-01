/* ===== NGALAM — Auth: REGISTER (Username + Email, LocalStorage) ===== */
(() => {
  'use strict';

  const USERS_KEY = 'ngalam_users';

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
    catch { return []; }
  }
  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'auth-backdrop';
  backdrop.id = 'authBackdrop';
  backdrop.innerHTML = `
    <div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="registerTitle">
      <button type="button" class="auth-close" id="authClose" aria-label="Tutup">×</button>
      <span class="auth-kicker">JOIN NGALAM</span>
      <h2 id="registerTitle">Buat Akun</h2>
      <p class="auth-sub">Daftar untuk mulai memesan cabin dan menyimpan reservasi kamu.</p>

      <div class="auth-alert" id="registerAlert" role="alert"></div>

      <form id="registerForm" novalidate autocomplete="on">
        <div class="auth-field" data-field="name">
          <label for="regName">Nama lengkap</label>
          <input id="regName" name="name" type="text" placeholder="Nama kamu" autocomplete="name">
          <div class="auth-error"></div>
        </div>

        <div class="auth-field" data-field="username">
          <label for="regUsername">Username</label>
          <input id="regUsername" name="username" type="text" placeholder="contoh: andrian99" autocomplete="username">
          <div class="auth-error"></div>
        </div>

        <div class="auth-field" data-field="email">
          <label for="regEmail">Email</label>
          <input id="regEmail" name="email" type="email" placeholder="nama@email.com" autocomplete="email">
          <div class="auth-error"></div>
        </div>

        <div class="auth-field" data-field="phone">
          <label for="regPhone">No. WhatsApp</label>
          <input id="regPhone" name="phone" type="tel" placeholder="08xxxxxxxxxx" autocomplete="tel">
          <div class="auth-error"></div>
        </div>

        <div class="auth-field" data-field="password">
          <label for="regPassword">Password</label>
          <div class="auth-input-wrap">
            <input id="regPassword" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password">
            <button type="button" class="auth-toggle-pass" data-toggle="regPassword">Lihat</button>
          </div>
          <div class="auth-strength" id="strengthBar" data-level="0"><span></span><span></span><span></span><span></span></div>
          <div class="auth-strength-text" id="strengthText"></div>
          <div class="auth-error"></div>
        </div>

        <div class="auth-field" data-field="confirm">
          <label for="regConfirm">Konfirmasi password</label>
          <div class="auth-input-wrap">
            <input id="regConfirm" name="confirm" type="password" placeholder="Ulangi password" autocomplete="new-password">
            <button type="button" class="auth-toggle-pass" data-toggle="regConfirm">Lihat</button>
          </div>
          <div class="auth-error"></div>
        </div>

        <button type="submit" class="auth-submit" id="registerSubmit">Daftar Sekarang</button>
      </form>

      <p class="auth-switch">Sudah punya akun? <a href="#login" id="goLogin">Login</a></p>
    </div>`;
  document.body.appendChild(backdrop);

  const $ = id => document.getElementById(id);
  const form = $('registerForm');
  const alertBox = $('registerAlert');
  const submitBtn = $('registerSubmit');
  const fieldEl = name => form.querySelector(`[data-field="${name}"]`);

  let lastFocus = null;
  function openRegister() {
    lastFocus = document.activeElement;
    resetForm();
    backdrop.classList.add('is-open');
    document.body.classList.add('auth-open');
    setTimeout(() => $('regName').focus(), 60);
  }
  function closeRegister() {
    backdrop.classList.remove('is-open');
    document.body.classList.remove('auth-open');
    if (location.hash === '#register') history.replaceState(null, '', location.pathname + location.search);
    lastFocus?.focus?.();
  }
  function resetForm() {
    form.reset();
    alertBox.className = 'auth-alert';
    alertBox.textContent = '';
    form.querySelectorAll('.auth-field').forEach(f => f.classList.remove('has-error', 'is-valid'));
    updateStrength('');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Daftar Sekarang';
  }

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href="#register"]');
    if (link) { e.preventDefault(); openRegister(); }
  });
  $('authClose').addEventListener('click', closeRegister);
  backdrop.addEventListener('click', e => { if (e.target === backdrop) closeRegister(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) closeRegister();
  });
  window.addEventListener('hashchange', () => { if (location.hash === '#register') openRegister(); });
  if (location.hash === '#register') openRegister();

  $('goLogin').addEventListener('click', e => { e.preventDefault(); closeRegister(); });

  form.querySelectorAll('.auth-toggle-pass').forEach(btn => btn.addEventListener('click', () => {
    const input = $(btn.dataset.toggle);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Sembunyikan' : 'Lihat';
  }));

  const rules = {
    name: v => v.trim().length < 3 ? 'Nama minimal 3 karakter.' : '',
    username: v => !/^[a-zA-Z0-9._]{3,20}$/.test(v.trim()) ? 'Username 3–20 karakter (huruf, angka, titik, atau _ tanpa spasi).' : '',
    email: v => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Format email tidak valid.' : '',
    phone: v => !/^(\+62|62|0)8[0-9]{8,12}$/.test(v.replace(/[\s-]/g, '')) ? 'Nomor WhatsApp tidak valid (contoh: 081234567890).' : '',
    password: v => v.length < 8 ? 'Password minimal 8 karakter.'
      : !/[A-Za-z]/.test(v) || !/[0-9]/.test(v) ? 'Password harus berisi huruf dan angka.' : '',
    confirm: v => v !== $('regPassword').value ? 'Konfirmasi password tidak sama.' : ''
  };

  function validateField(name) {
    const wrap = fieldEl(name);
    const msg = rules[name](form.elements[name].value);
    wrap.classList.toggle('has-error', !!msg);
    wrap.classList.toggle('is-valid', !msg);
    wrap.querySelector('.auth-error').textContent = msg;
    return !msg;
  }

  Object.keys(rules).forEach(name => {
    form.elements[name].addEventListener('blur', () => validateField(name));
    form.elements[name].addEventListener('input', () => {
      if (fieldEl(name).classList.contains('has-error')) validateField(name);
      if (name === 'password' && form.elements.confirm.value) validateField('confirm');
    });
  });

  function updateStrength(v) {
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/[0-9]/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) score++;
    if (!v) score = 0;
    $('strengthBar').dataset.level = score;
    $('strengthText').textContent = ['', 'Lemah', 'Cukup', 'Bagus', 'Kuat'][score];
  }
  form.elements.password.addEventListener('input', e => updateStrength(e.target.value));

  function showError(message, field) {
    alertBox.className = 'auth-alert is-error';
    alertBox.textContent = message;
    if (field && fieldEl(field)) {
      const wrap = fieldEl(field);
      wrap.classList.add('has-error');
      wrap.classList.remove('is-valid');
      wrap.querySelector('.auth-error').textContent = message;
      form.elements[field].focus();
    }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    alertBox.className = 'auth-alert';

    const results = Object.keys(rules).map(validateField);
    if (results.includes(false)) {
      form.querySelector('.has-error input')?.focus();
      return;
    }

    const name = form.elements.name.value.trim();
    const username = form.elements.username.value.trim().toLowerCase();
    const email = form.elements.email.value.trim().toLowerCase();
    const phone = form.elements.phone.value.trim();
    const password = form.elements.password.value;

    const users = getUsers();
    if (users.some(u => u.username === username)) {
      showError('Username ini sudah dipakai. Coba username lain.', 'username');
      return;
    }
    if (users.some(u => u.email === email)) {
      showError('Email ini sudah terdaftar. Silakan langsung Login.', 'email');
      return;
    }

    users.push({
      id: Date.now().toString(),
      name,
      username,
      email,
      phone,
      password,
      status: 'active',
      createdAt: new Date().toLocaleString('id-ID')
    });
    saveUsers(users);

    alertBox.className = 'auth-alert is-success';
    alertBox.textContent = 'Pendaftaran berhasil! Silakan login dengan username atau email kamu.';
    form.reset();
    updateStrength('');
    form.querySelectorAll('.auth-field').forEach(f => f.classList.remove('is-valid'));
    submitBtn.disabled = true;
    submitBtn.textContent = 'Berhasil ✓';

    setTimeout(() => {
      closeRegister();
      location.hash = '#login';
    }, 1200);
  });
})();