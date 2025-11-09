// script.js (thay thế nguyên file)
document.addEventListener('DOMContentLoaded', () => {
  // === Element refs (đảm bảo DOM đã load) ===
  const keyInput = document.getElementById('key-input');
  const btnValidate = document.getElementById('btn-validate');
  const logBox = document.getElementById('log');

  const loginSection = document.getElementById('login-section');
  const statusSection = document.getElementById('status-section');
  const functionsSection = document.getElementById('functions-section');

  const keyStatusSpan = document.getElementById('key-status');
  const countdownSpan = document.getElementById('countdown');

  const funcCheckboxes = document.querySelectorAll('input[type="checkbox"][data-func]');

  const bubbleContainer = document.getElementById('bubble-container');

  const toast = document.getElementById('toast');
  const btnLogout = document.getElementById('btn-logout');

  let countdownInterval = null;
  let bubbleInterval = null;

  // Blacklist key đã logout (từ localStorage)
  let blacklistKeys = JSON.parse(localStorage.getItem('blacklistKeys') || '[]');

  // --- Utility / UI ---
  function log(message) {
    const now = new Date();
    const time = now.toLocaleTimeString();
    if (logBox) {
      logBox.textContent = `[${time}] ${message}\n` + logBox.textContent;
    }
    console.log(`[LOG ${time}]`, message);
  }

  function showToast(msg, duration = 2200) {
    if (!toast) {
      console.warn('Toast element missing:', msg);
      return;
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  // --- Blacklist helpers ---
  function isBlacklisted(key) {
    if (!key) return false;
    return blacklistKeys.includes(key);
  }

  function addBlacklist(key) {
    if (!key) return;
    if (!blacklistKeys.includes(key)) {
      blacklistKeys.push(key);
      localStorage.setItem('blacklistKeys', JSON.stringify(blacklistKeys));
      log(`Added to blacklist: ${key}`);
    }
  }

  // --- Key format / storage ---
  function validateKeyFormat(key) {
    if (!key || typeof key !== 'string') return false;
    if (!key.toUpperCase().startsWith('NARU-')) return false;
    const dayPart = key.slice(5).trim();
    const dayNum = parseInt(dayPart, 10);
    return Number.isInteger(dayNum) && dayNum > 0;
  }

  function getDaysFromKey(key) {
    const n = parseInt(key.slice(5).trim(), 10);
    return Number.isInteger(n) ? n : 0;
  }

  function saveKey(key, days) {
    const now = Date.now();
    const expireAt = now + days * 24 * 60 * 60 * 1000;
    localStorage.setItem('app_key', key);
    localStorage.setItem('app_expire', expireAt.toString());
    log(`Saved key ${key} (expires in ${days} day(s))`);
  }

  function clearKeyStorage() {
    localStorage.removeItem('app_key');
    localStorage.removeItem('app_expire');
  }

  function clearKeyState() {
    // clear stored key, reset UI state
    clearKeyStorage();
    funcCheckboxes.forEach(chk => {
      chk.checked = false;
    });
    updateFuncCheckboxes(false);
  }

  function isKeyValid() {
    const key = localStorage.getItem('app_key');
    const expire = Number(localStorage.getItem('app_expire') || 0);
    if (!key || !expire) return false;
    return Date.now() < expire;
  }

  // --- Save / load function states ---
  function saveFuncState(name, checked) {
    try {
      localStorage.setItem('func_' + name, checked ? '1' : '0');
    } catch (e) { console.warn('saveFuncState error', e); }
  }

  function loadFuncState(name) {
    return localStorage.getItem('func_' + name) === '1';
  }

  function loadFuncCheckboxes() {
    funcCheckboxes.forEach(chk => {
      const funcName = chk.dataset.func;
      chk.checked = loadFuncState(funcName);
    });
  }

  function updateFuncCheckboxes(enabled) {
    funcCheckboxes.forEach(chk => {
      chk.disabled = !enabled;
      if (!enabled) chk.checked = false;
    });
  }

  // --- Countdown ---
  function formatTime(ms) {
    if (ms <= 0) return "00:00:00";
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
      const expire = Number(localStorage.getItem('app_expire') || 0);
      const now = Date.now();
      const remain = expire - now;

      if (remain <= 0) {
        clearInterval(countdownInterval);
        log("🔴 Key đã hết hạn. Vui lòng nhập lại key mới.");
        if (keyStatusSpan) keyStatusSpan.textContent = "OFFLINE";
        if (countdownSpan) countdownSpan.textContent = "00:00:00";
        updateFuncCheckboxes(false);
        if (functionsSection) functionsSection.classList.add('hidden');
        if (statusSection) statusSection.classList.add('hidden');
        if (loginSection) loginSection.classList.remove('hidden');
        clearKeyState();
        stopEffects();
        showToast('Key đã hết hạn', 3500);
        return;
      }

      if (countdownSpan) countdownSpan.textContent = formatTime(remain);
    }, 1000);
  }

  // --- Bubbles & effects ---
  function createBubble() {
    if (!bubbleContainer) return;
    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    const size = Math.random() * 20 + 10;
    bubble.style.width = size + 'px';
    bubble.style.height = size + 'px';
    bubble.style.left = Math.random() * 100 + '%';
    bubble.style.animationDuration = (Math.random() * 10 + 5) + 's';
    bubble.style.animationDelay = (Math.random() * 10) + 's';
    bubbleContainer.appendChild(bubble);
    setTimeout(() => { bubble.remove(); }, 16000);
  }

  function startBubbles() {
    if (bubbleInterval) clearInterval(bubbleInterval);
    bubbleInterval = setInterval(createBubble, 700);
  }

  function stopBubbles() {
    if (bubbleInterval) clearInterval(bubbleInterval);
    if (bubbleContainer) bubbleContainer.innerHTML = '';
  }

  function startEffects() {
    document.body.classList.add('rainbow-bg');
    startBubbles();
  }

  function stopEffects() {
    document.body.classList.remove('rainbow-bg');
    stopBubbles();
  }

  // --- Open menu with key ---
  function openAppWithKey(key) {
    log(`✅ Key hợp lệ: ${key}`);
    if (keyStatusSpan) keyStatusSpan.textContent = "ONLINE";
    if (statusSection) statusSection.classList.remove('hidden');
    if (functionsSection) functionsSection.classList.remove('hidden');
    if (loginSection) loginSection.classList.add('hidden');
    updateFuncCheckboxes(true);
    loadFuncCheckboxes();
    startCountdown();
    startEffects();
    showToast('Đăng nhập thành công', 1500);
  }

  // --- Event handlers ---

  // Validate button
  btnValidate && btnValidate.addEventListener('click', () => {
    try {
      const rawKey = (keyInput && keyInput.value || '').trim().toUpperCase();
      console.log('Attempt login with key:', rawKey);

      if (!rawKey) {
        log("⚠️ Vui lòng nhập key!");
        showToast('Vui lòng nhập key');
        return;
      }

      if (!validateKeyFormat(rawKey)) {
        log("❌ Key không hợp lệ! Phải bắt đầu bằng 'NARU-' theo sau là số ngày.");
        showToast('Key không hợp lệ (NARU-<số>)');
        return;
      }

      if (isBlacklisted(rawKey)) {
        log("⚠️ Key này đã bị đăng xuất và không thể đăng nhập lại.");
        showToast('Key đã bị khóa, liên hệ admin');
        return;
      }

      const days = getDaysFromKey(rawKey);
      if (!days || days <= 0) {
        showToast('Số ngày không hợp lệ');
        return;
      }

      saveKey(rawKey, days);
      openAppWithKey(rawKey);
    } catch (e) {
      console.error('Error on btnValidate click:', e);
      showToast('Lỗi nội bộ, xem console');
    }
  });

  // Checkbox change: save state + toast
  funcCheckboxes.forEach(chk => {
    chk.addEventListener('change', () => {
      const funcName = (chk.dataset.func || '').toUpperCase();
      saveFuncState(chk.dataset.func, chk.checked);
      showToast(`${chk.checked ? 'Bật' : 'Tắt'} chức năng ${funcName}`);
      log(`${chk.checked ? 'Bật' : 'Tắt'} ${funcName}`);
    });
  });

  // Logout button
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      const currentKey = localStorage.getItem('app_key');
      if (currentKey) addBlacklist(currentKey);
      clearKeyState();
      if (keyStatusSpan) keyStatusSpan.textContent = "OFFLINE";
      if (countdownSpan) countdownSpan.textContent = "00:00:00";
      if (functionsSection) functionsSection.classList.add('hidden');
      if (statusSection) statusSection.classList.add('hidden');
      if (loginSection) loginSection.classList.remove('hidden');
      stopEffects();
      log("🔴 Đã đăng xuất key. Key này sẽ không thể đăng nhập lại.");
      showToast("Bạn đã đăng xuất. Key bị khóa.", 3000);
    });
  }

  // On load: restore if key valid and not blacklisted
  (function initialLoad() {
    try {
      if (isKeyValid()) {
        const key = localStorage.getItem('app_key');
        if (isBlacklisted(key)) {
          clearKeyState();
          log("⚠️ Key hiện tại đã bị khóa do đăng xuất trước đó.");
          showToast('Key hiện tại đã bị khóa', 3000);
          stopEffects();
        } else {
          openAppWithKey(localStorage.getItem('app_key'));
        }
      } else {
        clearKeyState();
        if (keyStatusSpan) keyStatusSpan.textContent = "OFFLINE";
        if (statusSection) statusSection.classList.add('hidden');
        if (functionsSection) functionsSection.classList.add('hidden');
        if (loginSection) loginSection.classList.remove('hidden');
        stopEffects();
      }
    } catch (e) {
      console.error('initialLoad error', e);
    }
  })();

  // Expose some helpers to console for debugging
  window._appDebug = {
    blacklistKeys,
    clearBlacklist: () => { blacklistKeys = []; localStorage.removeItem('blacklistKeys'); log('Blacklist cleared'); },
    showLS: () => console.log('LS:', { ...localStorage }),
  };
});