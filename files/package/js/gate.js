/* Prime Forge Private Resources — gate + sign-in
   NOTE: this is a client-side gate. It keeps casual visitors out, but anything in a static page's
   source (credentials, file passwords, download links) can be read by a determined visitor.
   Do not rely on it for anything truly secret — host sensitive files behind a real server.

   Credentials: edit LOGIN_USER / LOGIN_PASSWORD below. File passwords live in package.html (data-password).
   The session uses sessionStorage, so it ends when the tab closes; a refresh keeps it.
*/
(function () {
  var LOGIN_USER = "Primeadmin";
  var LOGIN_PASSWORD = "Primeadmin";
  var AUTH_KEY = "pf_pkg_authed";
  var COUNTDOWN_SECS = 6;

  var screenEntry = document.getElementById("screenEntry");
  var serverLock = document.getElementById("serverLock");
  var mainContent = document.getElementById("mainContent");
  var btnEnterGate = document.getElementById("btnEnterGate");
  var usernameInput = document.getElementById("serverUsername");
  var passwordInput = document.getElementById("serverPassword");
  var enterBtn = document.getElementById("enterBtn");
  var lockError = document.getElementById("lockError");
  var lockTogglePw = document.getElementById("lockTogglePw");
  var countNum = document.getElementById("countNum");
  var lockCountdown = document.getElementById("lockCountdown");
  var lockStatus = document.getElementById("lockStatus");
  var pkgLogoutBtn = document.getElementById("pkgLogoutBtn");

  var countdownTimer = null;
  var canEnter = false;
  var remaining = COUNTDOWN_SECS;
  var loggingIn = false;

  function clearAuth() {
    try { sessionStorage.removeItem(AUTH_KEY); } catch (e) {}
  }

  function setAuth() {
    try {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify({
        ok: true,
        user: LOGIN_USER,
        ts: Date.now()
      }));
    } catch (e) {}
  }

  function isAuthed() {
    try {
      var raw = sessionStorage.getItem(AUTH_KEY);
      if (!raw) return false;
      // Support both old "1" value and new JSON
      if (raw === "1") return true;
      var data = JSON.parse(raw);
      return !!(data && data.ok === true);
    } catch (e) {
      return false;
    }
  }

  function showMain() {
    if (screenEntry) screenEntry.hidden = true;
    if (serverLock) serverLock.hidden = true;
    if (mainContent) mainContent.hidden = false;
  }

  function showLogin() {
    if (screenEntry) screenEntry.hidden = true;
    if (mainContent) mainContent.hidden = true;
    if (serverLock) serverLock.hidden = false;
    startCountdown();
    if (usernameInput) setTimeout(function () { usernameInput.focus(); }, 80);
  }

  // Screen 1 → Screen 2
  btnEnterGate && btnEnterGate.addEventListener("click", function () {
    showLogin();
  });

  function startCountdown() {
    canEnter = false;
    remaining = COUNTDOWN_SECS;
    if (enterBtn) {
      enterBtn.disabled = true;
      enterBtn.textContent = "Sign in";
    }
    if (lockCountdown) {
      lockCountdown.hidden = false;
      lockCountdown.innerHTML = 'Wait <span id="countNum">' + remaining + "</span>s to activate…";
    }
    if (lockStatus) lockStatus.textContent = "";

    if (countdownTimer) clearInterval(countdownTimer);
    var t = countdownTimer = setInterval(function () {
      remaining--;
      var el = document.getElementById("countNum");
      if (el) el.textContent = String(Math.max(0, remaining));
      if (remaining <= 0) {
        clearInterval(t);
        canEnter = true;
        if (enterBtn) enterBtn.disabled = false;
        if (lockCountdown) {
          lockCountdown.textContent = "Ready — enter credentials to proceed.";
        }
      }
    }, 1000);
  }

  function showError(msg) {
    if (lockError) {
      lockError.textContent = msg || "Incorrect username or password.";
      lockError.hidden = false;
      setTimeout(function () { lockError.hidden = true; }, 2800);
    }
    if (lockStatus) lockStatus.textContent = "Access denied.";
  }

  function tryLogin() {
    if (!canEnter || loggingIn) return;
    var user = (usernameInput && usernameInput.value || "").trim();
    var pass = (passwordInput && passwordInput.value || "").trim();

    if (!user || !pass) {
      showError("Please enter both username and password.");
      return;
    }

    loggingIn = true;
    if (enterBtn) {
      enterBtn.disabled = true;
      enterBtn.textContent = "Verifying…";
    }
    if (lockStatus) lockStatus.textContent = "Authenticating…";

    // Short loading feedback
    setTimeout(function () {
      if (user !== LOGIN_USER || pass !== LOGIN_PASSWORD) {
        loggingIn = false;
        showError("Incorrect username or password.");
        if (enterBtn) {
          enterBtn.disabled = false;
          enterBtn.textContent = "Sign in";
        }
        if (passwordInput) {
          passwordInput.focus();
          passwordInput.select();
        }
        return;
      }

      // Success
      if (lockStatus) lockStatus.textContent = "Access granted.";
      if (enterBtn) enterBtn.textContent = "Welcome";
      setAuth();
      if (countdownTimer) clearInterval(countdownTimer);
      setTimeout(function () {
        loggingIn = false;
        showMain();
      }, 320);
    }, 450);
  }

  enterBtn && enterBtn.addEventListener("click", tryLogin);
  passwordInput && passwordInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      tryLogin();
    }
  });
  usernameInput && usernameInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (passwordInput) passwordInput.focus();
    }
  });

  // Show / hide password
  lockTogglePw && lockTogglePw.addEventListener("click", function () {
    if (!passwordInput) return;
    if (passwordInput.type === "password") {
      passwordInput.type = "text";
      this.textContent = "Hide";
      this.setAttribute("aria-label", "Hide password");
    } else {
      passwordInput.type = "password";
      this.textContent = "Show";
      this.setAttribute("aria-label", "Show password");
    }
  });

  // Manual logout
  function doLogout() {
    if (!confirm("Are you sure you want to log out?")) return;
    clearAuth();
    if (mainContent) mainContent.hidden = true;
    if (usernameInput) usernameInput.value = "";
    if (passwordInput) passwordInput.value = "";
    // Return to entry card so user can go through the gate again
    if (serverLock) serverLock.hidden = true;
    if (screenEntry) screenEntry.hidden = false;
  }

  pkgLogoutBtn && pkgLogoutBtn.addEventListener("click", doLogout);

  // Resume if already authed this browser session (survives refresh, dies on tab close)
  try {
    if (isAuthed()) {
      showMain();
    }
  } catch (e) {}

  // pagehide: sessionStorage already clears when the tab closes.
  // We do NOT clear on pagehide so refresh keeps the user logged in.
  window.addEventListener("pagehide", function () {
    // Intentionally empty — sessionStorage handles tab-close logout.
  });

})();
