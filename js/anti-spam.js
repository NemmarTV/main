/* Prime Forge v5.0 — client-side anti-spam helper
   Note: pure client checks can be bypassed by determined attackers.
   For strong protection use a backend/proxy or Discord bot rate limits.
*/
(function (global) {
  var SPAM_PATTERNS = [
    /logfree/i,
    /checklogsfree/i,
    /panel\.checklogs/i,
    /@everyone/i,
    /@here/i,
    /discord\.gg\/[a-z0-9]+/i,
    /free\s*logs?/i,
    /vip\s*services?/i,
    /checker.*log/i,
    /webhook/i,
    /bit\.ly/i,
    /tinyurl/i
  ];

  function now() { return Date.now(); }

  function get(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function set(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (e) {}
  }

  function textLooksSpam() {
    var parts = [];
    for (var i = 0; i < arguments.length; i++) parts.push(String(arguments[i] || ""));
    var blob = parts.join("\n");
    for (var j = 0; j < SPAM_PATTERNS.length; j++) {
      if (SPAM_PATTERNS[j].test(blob)) return true;
    }
    // too many links
    var links = blob.match(/https?:\/\//gi);
    if (links && links.length >= 2) return true;
    return false;
  }

  /**
   * Create a form guard.
   * opts: {
   *   prefix: 'pb_support',
   *   cooldownMs: 60000,
   *   once: true,
   *   minFillMs: 2500,
   *   maxAttempts: 3,
   *   attemptWindowMs: 10 * 60 * 1000,
   *   honeypotSelector: '.pf-hp',
   *   banMs: 24h (bans expire; a false positive from browser autofill no longer locks a visitor out forever)
   *   onSpam: function(reason){},
   *   form: HTMLFormElement,
   *   startedAt: number (page load time)
   * }
   */
  function createGuard(opts) {
    opts = opts || {};
    var prefix = opts.prefix || "pf_form";
    var KEY_LAST = prefix + "_last";
    var KEY_USED = prefix + "_used";
    var KEY_ATTEMPTS = prefix + "_attempts";
    var KEY_BANNED = prefix + "_banned";
    var cooldownMs = opts.cooldownMs != null ? opts.cooldownMs : 60000;
    var once = opts.once !== false;
    var minFillMs = opts.minFillMs != null ? opts.minFillMs : 2500;
    var maxAttempts = opts.maxAttempts != null ? opts.maxAttempts : 3;
    var attemptWindowMs = opts.attemptWindowMs != null ? opts.attemptWindowMs : 10 * 60 * 1000;
    var startedAt = opts.startedAt || now();
    var banMs = opts.banMs != null ? opts.banMs : 24 * 60 * 60 * 1000;

    function isBanned() {
      // Stored as a timestamp; legacy "1" values count as long expired.
      var t = parseInt(get(KEY_BANNED, "0"), 10) || 0;
      return t > 0 && now() - t < banMs;
    }
    function ban(reason) {
      set(KEY_BANNED, String(now()));
      if (typeof opts.onSpam === "function") opts.onSpam(reason || "spam");
    }
    function hasUsedOnce() {
      return once && get(KEY_USED, "") === "1";
    }
    function remainingCooldown() {
      var last = parseInt(get(KEY_LAST, "0"), 10) || 0;
      if (!last) return 0;
      var left = cooldownMs - (now() - last);
      return left > 0 ? left : 0;
    }
    function recordAttempt() {
      var raw = get(KEY_ATTEMPTS, "[]");
      var list = [];
      try { list = JSON.parse(raw) || []; } catch (e) { list = []; }
      var t = now();
      list = list.filter(function (x) { return t - x < attemptWindowMs; });
      list.push(t);
      set(KEY_ATTEMPTS, JSON.stringify(list));
      if (list.length > maxAttempts) {
        ban("too_many_attempts");
        return false;
      }
      return true;
    }
    function checkHoneypot() {
      if (!opts.form) return true;
      var hp = opts.form.querySelector(opts.honeypotSelector || ".pf-hp, .pb-hp");
      if (!hp) return true;
      if ((hp.value || "").trim() !== "") {
        ban("honeypot");
        return false;
      }
      return true;
    }
    function checkMinTime() {
      // Too fast = reject this try, but do NOT permanent-ban (normal users can be quick)
      if (now() - startedAt < minFillMs) {
        return false;
      }
      return true;
    }
    function isTooFast() {
      return (now() - startedAt) < minFillMs;
    }
    function markSuccess() {
      set(KEY_USED, "1");
      set(KEY_LAST, String(now()));
    }
    function formatMs(ms) {
      return Math.ceil(ms / 1000) + "s";
    }

    return {
      isBanned: isBanned,
      ban: ban,
      hasUsedOnce: hasUsedOnce,
      remainingCooldown: remainingCooldown,
      recordAttempt: recordAttempt,
      checkHoneypot: checkHoneypot,
      checkMinTime: checkMinTime,
      isTooFast: isTooFast,
      markSuccess: markSuccess,
      formatMs: formatMs,
      textLooksSpam: textLooksSpam
    };
  }

  function showSpamWall(container) {
    container = container || document.body;
    var existing = document.getElementById("pfBanWall");
    if (existing) {
      existing.style.display = "grid";
      return;
    }
    var wall = document.createElement("div");
    wall.id = "pfBanWall";
    wall.className = "pf-ban-wall";
    wall.setAttribute("role", "alert");
    wall.innerHTML =
      '<div class="pf-ban-card">' +
        '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>' +
        '<h2>Forms paused</h2>' +
        '<p>Our spam filter flagged this browser, so the forms are locked for now. ' +
        'If this is a mistake, try again in 24 hours or reach us on Discord.</p>' +
      "</div>";
    container.appendChild(wall);
  }

  global.PB_ANTISPAM = global.PF_ANTISPAM = {
    createGuard: createGuard,
    showSpamWall: showSpamWall,
    textLooksSpam: textLooksSpam
  };
})(window);
