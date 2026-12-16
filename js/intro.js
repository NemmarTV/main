/* =========================
   Prime Forge v5.0 — intro splash
   - Once per browser session
   - Skipped for reduced-motion users
   - Click / Esc / any key skips it
   - Never blocks the page if the image fails
========================= */
(function () {
  "use strict";

  var MIN_MS = 1000;
  var FADE_MS = 450;
  var STORAGE_KEY = "pf_intro_seen_v5";

  function reduced() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (_) {
      return false;
    }
  }

  function seen() {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function markSeen() {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch (_) {}
  }

  function root() {
    var p = window.location.pathname || "";
    return p.indexOf("/files/") !== -1 ? "../../" : "";
  }

  if (reduced() || seen()) return;

  function build() {
    var el = document.createElement("div");
    el.className = "pf-intro";
    el.id = "pfIntro";
    el.setAttribute("role", "status");
    el.setAttribute("aria-label", "Loading Prime Forge");

    el.innerHTML =
      '<div class="pf-intro-mark">' +
      '<img src="' + root() + 'images/brand/prime-forge-mark.svg" width="96" height="96" alt="" />' +
      "</div>" +
      '<div class="pf-intro-brand">PRIME <span>FORGE</span></div>' +
      '<div class="pf-intro-bar" aria-hidden="true"><span></span></div>';

    document.body.appendChild(el);
    document.body.classList.add("pf-intro-lock");

    var start = Date.now();
    var closed = false;

    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", close);
      el.classList.add("is-done");
      document.body.classList.remove("pf-intro-lock");
      markSeen();
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, FADE_MS + 50);
    }

    function closeAfterMin() {
      setTimeout(close, Math.max(0, MIN_MS - (Date.now() - start)));
    }

    el.addEventListener("click", close);
    document.addEventListener("keydown", close);

    var img = el.querySelector("img");
    if (img) {
      // A missing image must never loop or hold the page hostage.
      img.addEventListener("error", function () {
        img.style.display = "none";
      });
    }

    if (document.readyState === "complete") closeAfterMin();
    else window.addEventListener("load", closeAfterMin, { once: true });

    // Hard cap: the splash can never outlive this.
    setTimeout(close, 3500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
