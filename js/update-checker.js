/**
 * Prime Forge v5.0 — Android app update checker
 * - Runs only inside the Android app (WebView / standalone / opt-in), never for normal browsers
 * - Compares CURRENT_VERSION_CODE with version.json -> versionCode
 * - "Later" hides the popup for this session; the (i) button brings it back
 * - Download opens https only (no intent:// navigation)
 * - All server text is escaped before it touches innerHTML
 */
(function () {
  // ========== EDIT EVERY TIME YOU BUILD A NEW APK ==========
  // Must stay in step with version.json -> versionCode. 500 = Prime Forge v5.0.
  var CURRENT_VERSION_CODE = 500;
  var VERSION_URL = 'https://nemmartv.github.io/main1/version.json';
  // =========================================================

  var STORAGE_PENDING = 'pf_pending_update';
  var STORAGE_LAST_FETCH = 'pf_last_update_fetch';
  var STORAGE_FORCE = 'pf_force_apk_check';
  var SESSION_DISMISS = 'pf_update_dismissed_session';
  var FETCH_COOLDOWN_MS = 2 * 60 * 1000; // limits network only, not the popup
  var DEBUG = false;

  var pendingData = null;

  function log() {
    if (!DEBUG) return;
    try { console.log.apply(console, ['[PrimeForge Update]'].concat([].slice.call(arguments))); } catch (e) {}
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeHttps(url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (url.indexOf('//') === 0) url = 'https:' + url;
    return /^https:\/\//i.test(url) ? url : '';
  }

  // ---- Is this page running inside the Android app? ----
  // Plain Android browsers must NOT see the APK popup, so there is no "any Android" fallback.
  function isLikelyApp() {
    var ua = navigator.userAgent || '';
    try {
      if (/(?:^|[?&])app=1(?:&|$)/.test(location.search)) localStorage.setItem(STORAGE_FORCE, '1');
      if (localStorage.getItem(STORAGE_FORCE) === '1' || localStorage.getItem('pb_force_apk_check') === '1') return true;
    } catch (e) {}
    if (location.protocol === 'file:' || location.protocol === 'content:') return true;
    if (window.cordova || window.PhoneGap || window.Capacitor || window.Android || window.JSBridge) return true;
    if (!/Android/i.test(ua)) return false;
    if (/; wv\)/i.test(ua)) return true;
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    } catch (e) {}
    return false;
  }

  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function unstore(key) { try { localStorage.removeItem(key); } catch (e) {} }

  function loadPending() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_PENDING) || 'null');
      if (data && Number(data.versionCode) > CURRENT_VERSION_CODE) return data;
    } catch (e) {}
    unstore(STORAGE_PENDING);
    return null;
  }

  function isSessionDismissed() { try { return sessionStorage.getItem(SESSION_DISMISS) === '1'; } catch (e) { return false; } }
  function setSessionDismissed() { try { sessionStorage.setItem(SESSION_DISMISS, '1'); } catch (e) {} }
  function clearSessionDismissed() { try { sessionStorage.removeItem(SESSION_DISMISS); } catch (e) {} }

  function shouldFetchNetwork() {
    try {
      var last = localStorage.getItem(STORAGE_LAST_FETCH);
      return !last || Date.now() - parseInt(last, 10) > FETCH_COOLDOWN_MS;
    } catch (e) { return true; }
  }

  // ---- Opening the download outside the WebView ----
  function openNative(url) {
    var tries = [
      function () { if (window.Android) { var n = ['openBrowser', 'openExternal', 'openURL', 'openUrl', 'open']; for (var i = 0; i < n.length; i++) if (typeof Android[n[i]] === 'function') { Android[n[i]](url); return true; } } return false; },
      function () { if (window.JSBridge && typeof JSBridge.openBrowser === 'function') { JSBridge.openBrowser(url); return true; } return false; },
      function () { if (typeof window.openBrowser === 'function') { window.openBrowser(url); return true; } return false; },
      function () { if (typeof window.openExternal === 'function') { window.openExternal(url); return true; } return false; },
      function () { if (window.webView && typeof window.webView.openBrowser === 'function') { window.webView.openBrowser(url); return true; } return false; },
      function () { if (window.cordova && cordova.InAppBrowser) { cordova.InAppBrowser.open(url, '_system'); return true; } return false; },
      function () { if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Browser) { Capacitor.Plugins.Browser.open({ url: url }); return true; } return false; }
    ];
    for (var k = 0; k < tries.length; k++) {
      try { if (tries[k]()) { log('native bridge', k); return true; } } catch (e) {}
    }
    return false;
  }

  function hiddenFrame(src, ms) {
    try {
      var f = document.createElement('iframe');
      f.style.cssText = 'display:none;width:0;height:0;border:0;';
      f.src = src;
      document.body.appendChild(f);
      setTimeout(function () { try { f.remove(); } catch (e) {} }, ms);
    } catch (e) {}
  }

  function openExternalDownload(url) {
    url = safeHttps(url);
    if (!url) return;
    if (openNative(url)) return;

    // Chrome scheme + intent via hidden iframes (never touches location.href)
    hiddenFrame('googlechrome://navigate?url=' + encodeURIComponent(url), 1500);
    hiddenFrame('intent://' + url.replace(/^https:\/\//i, '') +
      '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;' +
      'package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url) + ';end', 1500);

    try {
      var a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 200);
    } catch (e) {}

    setTimeout(function () {
      var card = document.querySelector('.pf-upd-card');
      if (!card || document.getElementById('pf-upd-browser-tip')) return;
      var tip = document.createElement('p');
      tip.id = 'pf-upd-browser-tip';
      tip.className = 'pf-upd-tip';
      tip.innerHTML = 'If the download did not open: long-press the link below and choose Open in browser.<br>' +
        '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url) + '</a>';
      card.appendChild(tip);
    }, 800);
  }

  // ---- UI ----
  function injectStyles() {
    if (document.getElementById('pf-update-css')) return;
    var css = document.createElement('style');
    css.id = 'pf-update-css';
    css.textContent = [
      '#pf-update-modal{position:fixed;inset:0;z-index:99999;font-family:var(--pf-font-body,system-ui,sans-serif);}',
      '.pf-upd-overlay{position:absolute;inset:0;background:rgba(5,6,9,.82);display:flex;align-items:center;justify-content:center;padding:16px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}',
      '.pf-upd-card{background:var(--pf-surface,#14161d);color:var(--pf-text,#f4f5f8);border-radius:20px;padding:26px 22px 22px;max-width:380px;width:100%;max-height:90vh;overflow:auto;border:1px solid var(--pf-ember-b,rgba(255,90,31,.32));box-shadow:0 24px 60px rgba(0,0,0,.6);animation:pfUpdIn .3s ease-out;}',
      '@keyframes pfUpdIn{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}',
      '.pf-upd-badge{display:inline-block;background:var(--pf-ember-a,rgba(255,90,31,.14));color:var(--pf-gold,#ffb21f);border:1px solid var(--pf-ember-b,rgba(255,90,31,.32));font:600 11px/1 var(--pf-font-mono,monospace);letter-spacing:.14em;padding:6px 10px;border-radius:999px;margin-bottom:12px;}',
      '.pf-upd-title{margin:0 0 4px;font:700 1.35rem/1.2 var(--pf-font-head,sans-serif);}',
      '.pf-upd-ver{margin:0 0 12px;font-size:.82rem;color:var(--pf-gold,#ffb21f);font-weight:700;}',
      '.pf-upd-msg{margin:0 0 14px;font-size:.92rem;line-height:1.55;color:var(--pf-text-2,#b9bfcc);}',
      '.pf-upd-list{margin:0 0 18px;padding:10px 12px 10px 28px;background:rgba(255,255,255,.04);border-radius:12px;border:1px solid var(--pf-line,rgba(255,255,255,.08));font-size:.85rem;color:var(--pf-text-2,#b9bfcc);line-height:1.5;}',
      '.pf-upd-list li{margin-bottom:3px;}',
      '.pf-upd-actions{display:flex;gap:10px;}',
      '.pf-upd-btn{flex:1;text-align:center;padding:13px 10px;min-height:46px;border-radius:12px;font:700 .9rem var(--pf-font-body,sans-serif);text-decoration:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.pf-upd-primary{background:var(--pf-grad,linear-gradient(135deg,#ff4d17,#ffb21f));color:#1a0f02;}',
      '.pf-upd-secondary{background:rgba(255,255,255,.08);color:var(--pf-text,#f4f5f8);border:1px solid var(--pf-line-2,rgba(255,255,255,.14));}',
      '.pf-upd-btn:focus-visible,#pf-update-info-btn:focus-visible{outline:2px solid var(--pf-gold,#ffb21f);outline-offset:2px;}',
      '.pf-upd-tip{margin:12px 0 0;font-size:.78rem;line-height:1.45;color:var(--pf-text-3,#8d94a5);}',
      '.pf-upd-tip a{color:var(--pf-steel,#5aa9ff);word-break:break-all;}',
      '@media(max-width:400px){.pf-upd-actions{flex-direction:column}}',
      '#pf-update-info-btn{position:fixed;right:16px;bottom:72px;z-index:99990;width:44px;height:44px;border-radius:14px;border:1px solid var(--pf-ember-b,rgba(255,90,31,.32));background:var(--pf-surface-2,#1a1d26);color:var(--pf-gold,#ffb21f);box-shadow:0 12px 30px -10px rgba(0,0,0,.8);cursor:pointer;-webkit-tap-highlight-color:transparent;display:none;place-items:center;}',
      '#pf-update-info-btn.show{display:grid;}',
      '#pf-update-info-btn:active{transform:scale(.94);}',
      '#pf-update-info-btn .pf-i-dot{position:absolute;top:6px;right:6px;width:9px;height:9px;background:var(--pf-ember,#ff5a1f);border-radius:50%;box-shadow:0 0 0 2px var(--pf-surface-2,#1a1d26);}'
    ].join('');
    document.head.appendChild(css);
  }

  function ensureInfoButton() {
    injectStyles();
    var btn = document.getElementById('pf-update-info-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'pf-update-info-btn';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Update available — view details');
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg><span class="pf-i-dot"></span>';
      btn.addEventListener('click', function () {
        clearSessionDismissed();
        if (pendingData) showModal(pendingData, true);
        else check(true, true);
      });
      document.body.appendChild(btn);
    }
    btn.classList.toggle('show', !!(pendingData && Number(pendingData.versionCode) > CURRENT_VERSION_CODE));
  }

  function showModal(data, forceShow) {
    if (!data) return;
    if (!forceShow && isSessionDismissed()) {
      log('session dismissed — skip auto modal');
      ensureInfoButton();
      return;
    }
    if (document.getElementById('pf-update-modal')) return;

    injectStyles();
    pendingData = data;
    store(STORAGE_PENDING, JSON.stringify(data));
    ensureInfoButton();

    var apk = safeHttps(data.apkUrl);
    var list = '';
    if (data.changelog && data.changelog.length) {
      list = '<ul class="pf-upd-list">' +
        data.changelog.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
    }
    var later = data.forceUpdate ? '' : '<button type="button" class="pf-upd-btn pf-upd-secondary" id="pf-upd-later">Later</button>';
    var download = apk
      ? '<a class="pf-upd-btn pf-upd-primary" id="pf-upd-download" href="' + esc(apk) + '" target="_blank" rel="noopener noreferrer">Download update</a>'
      : '';

    var modal = document.createElement('div');
    modal.id = 'pf-update-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'pf-upd-title');
    modal.innerHTML =
      '<div class="pf-upd-overlay"><div class="pf-upd-card">' +
        '<div class="pf-upd-badge">UPDATE</div>' +
        '<h2 class="pf-upd-title" id="pf-upd-title">' + esc(data.title || 'Update available') + '</h2>' +
        '<p class="pf-upd-ver">Version ' + esc(data.version || '') + '</p>' +
        '<p class="pf-upd-msg">' + esc(data.message || 'A new version is available.').replace(/\n/g, '<br>') + '</p>' +
        list +
        '<div class="pf-upd-actions">' + download + later + '</div>' +
      '</div></div>';

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    function close() {
      setSessionDismissed();
      modal.remove();
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      ensureInfoButton();
    }
    function onKey(e) { if (e.key === 'Escape' && !data.forceUpdate) close(); }
    document.addEventListener('keydown', onKey);

    var dlBtn = document.getElementById('pf-upd-download');
    if (dlBtn) {
      dlBtn.addEventListener('click', function (e) {
        // Native bridge first; otherwise let the normal <a target=_blank> navigate.
        if (openNative(apk)) e.preventDefault();
      });
      try { dlBtn.focus(); } catch (e) {}
    }
    var laterBtn = document.getElementById('pf-upd-later');
    if (laterBtn) laterBtn.addEventListener('click', close);
  }

  function applyServerData(data) {
    if (!data || !data.versionCode) return;
    if (Number(data.versionCode) > CURRENT_VERSION_CODE) {
      pendingData = data;
      store(STORAGE_PENDING, JSON.stringify(data));
      showModal(data, false);
    } else {
      pendingData = null;
      unstore(STORAGE_PENDING);
      log('up to date');
    }
    ensureInfoButton();
  }

  function check(forceNetwork, forceShow) {
    if (!isLikelyApp()) return;

    var cached = loadPending();
    if (cached) {
      pendingData = cached;
      ensureInfoButton();
      showModal(cached, !!forceShow);
    }

    if (!forceNetwork && !shouldFetchNetwork()) return;

    fetch(VERSION_URL + '?t=' + Date.now(), { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        store(STORAGE_LAST_FETCH, String(Date.now()));
        applyServerData(data);
        if (forceShow && pendingData) showModal(pendingData, true);
      })
      .catch(function (e) {
        log('fetch failed:', e && e.message ? e.message : e);
        if (forceShow && pendingData) showModal(pendingData, true); // offline: still show cached update
      });
  }

  function init() {
    if (!isLikelyApp()) return;
    check(true, false);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') check(false, false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // Public helpers (console / debugging). The old name started with a digit, which is a
  // syntax error in JS and silently killed this whole file in earlier versions.
  window.PrimeForgeUpdate = {
    check: function () { check(true, true); },
    forceEnable: function () { store(STORAGE_FORCE, '1'); clearSessionDismissed(); check(true, true); },
    openDownload: openExternalDownload,
    showAgain: function () {
      clearSessionDismissed();
      if (pendingData) showModal(pendingData, true);
      else check(true, true);
    },
    currentVersionCode: CURRENT_VERSION_CODE,
    isApp: isLikelyApp,
    clearCooldown: function () { unstore(STORAGE_LAST_FETCH); clearSessionDismissed(); }
  };
})();
