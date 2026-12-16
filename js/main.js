/* =========================================================
   Prime Forge — main.js v5.0
   Navigation (drawer + dropdown), header state, scroll reveal,
   animated counters, back-to-top, tournament countdown.
   ========================================================= */
(function () {
  "use strict";

  var doc = document;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var DESKTOP_MIN = 1081; // keep in sync with the 1080px breakpoint in prime-forge.css

  // Pause decorative CSS animations while the tab is hidden
  doc.addEventListener("visibilitychange", function () {
    if (doc.body) doc.body.classList.toggle("pb-hidden", doc.visibilityState === "hidden");
  });

  /* ---------- Active navigation (fallback if the page wasn't pre-marked) ---------- */
  var NAV_MAP = {
    "index.html": "home", "about.html": "about", "blog.html": "blog", "event.html": "events",
    "games.html": "games", "download.html": "downloads", "contact.html": "contact",
    "reels.html": "reels", "donate.html": "donate", "roblox.html": "roblox", "pubgsteam.html": "pubg"
  };

  function currentFile() {
    var p = (window.location.pathname || "").split("?")[0].split("#")[0];
    if (!p || p.charAt(p.length - 1) === "/") return "index.html";
    return p.substring(p.lastIndexOf("/") + 1) || "index.html";
  }

  var navLinks = doc.querySelector("[data-navlinks]");
  var navToggle = doc.querySelector(".nav-toggle");

  if (navLinks && !navLinks.querySelector("[aria-current]")) {
    var key = NAV_MAP[currentFile()]; // unknown pages (privacy, terms, …) highlight nothing
    if (key) {
      var cur = navLinks.querySelector('[data-nav="' + key + '"]');
      if (cur) cur.setAttribute("aria-current", "page");
    }
  }
  if (navLinks) {
    var trig = navLinks.querySelector(".nav-trigger");
    if (trig && navLinks.querySelector(".nav-mega [aria-current]")) trig.classList.add("has-active");
  }

  /* ---------- Mobile drawer ---------- */
  function setMenuOpen(open) {
    if (!navLinks || !navToggle) return;
    navLinks.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    doc.body.classList.toggle("nav-open", open);
  }

  if (navLinks && navToggle) {
    navToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenuOpen(!navLinks.classList.contains("open"));
    });
    doc.addEventListener("click", function (e) {
      if (!(e.target instanceof Element)) return;
      if (!navLinks.contains(e.target) && !navToggle.contains(e.target)) setMenuOpen(false);
    });
    navLinks.addEventListener("click", function (e) {
      if (e.target instanceof Element && e.target.closest("a")) setMenuOpen(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= DESKTOP_MIN) setMenuOpen(false);
    });
  }

  /* ---------- Dropdown (click, hover on desktop, Esc / outside / Tab-out to close) ---------- */
  var items = doc.querySelectorAll(".nav-item");
  function setItemOpen(item, open) {
    var btn = item.querySelector(".nav-trigger");
    item.classList.toggle("open", open);
    if (btn) btn.setAttribute("aria-expanded", String(open));
  }
  function closeAllItems(except) {
    items.forEach(function (it) { if (it !== except) setItemOpen(it, false); });
  }
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  items.forEach(function (item) {
    var btn = item.querySelector(".nav-trigger");
    var timer = 0;
    if (!btn) return;

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      // With a mouse the menu is already open from hover — a click keeps it open instead of closing it.
      var willOpen = (canHover && window.innerWidth >= DESKTOP_MIN) ? true : !item.classList.contains("open");
      closeAllItems(item);
      setItemOpen(item, willOpen);
    });
    if (canHover) {
      item.addEventListener("mouseenter", function () {
        if (window.innerWidth < DESKTOP_MIN) return;
        clearTimeout(timer);
        closeAllItems(item);
        setItemOpen(item, true);
      });
      item.addEventListener("mouseleave", function () {
        if (window.innerWidth < DESKTOP_MIN) return;
        timer = setTimeout(function () { setItemOpen(item, false); }, 160);
      });
    }
    item.addEventListener("focusout", function (e) {
      if (!(e.relatedTarget instanceof Node) || !item.contains(e.relatedTarget)) {
        if (window.innerWidth >= DESKTOP_MIN) setItemOpen(item, false);
      }
    });
  });

  doc.addEventListener("click", function (e) {
    if (!(e.target instanceof Element) || !e.target.closest(".nav-item")) closeAllItems(null);
  });
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openItem = doc.querySelector(".nav-item.open");
    if (openItem) {
      var b = openItem.querySelector(".nav-trigger");
      setItemOpen(openItem, false);
      if (b && openItem.contains(doc.activeElement)) b.focus();
    }
    if (navLinks && navLinks.classList.contains("open")) {
      setMenuOpen(false);
      if (navToggle) navToggle.focus();
    }
  });

  /* ---------- Header state + back-to-top ---------- */
  var header = doc.querySelector(".site-header");
  var toTop = doc.getElementById("toTop");
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    if (header) header.classList.toggle("scrolled", y > 24);
    if (toTop) toTop.classList.toggle("show", y > 700);
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = doc.querySelectorAll(".reveal");
  if (reveals.length) {
    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
        });
      }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add("visible"); });
    }
  }

  /* ---------- Animated counters (numeric values only: "50", "6+") ---------- */
  var NUMERIC = /^\d+\+?$/;
  function animateCount(el, finalText) {
    var plus = finalText.charAt(finalText.length - 1) === "+";
    var target = parseInt(finalText, 10);
    var start = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(eased * target) + (plus ? "+" : "");
      if (p < 1) window.requestAnimationFrame(step); else el.textContent = finalText;
    })(start);
  }
  var counters = doc.querySelectorAll("[data-count]");
  counters.forEach(function (el) {
    var finalText = (el.getAttribute("data-count") || "").trim();
    if (!NUMERIC.test(finalText)) { if (finalText) el.textContent = finalText; return; } // e.g. "24/7": just show it
    if (reduceMotion || !("IntersectionObserver" in window)) { el.textContent = finalText; return; }
    var cio = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { cio.disconnect(); animateCount(el, finalText); }
    }, { threshold: 0.6 });
    cio.observe(el);
  });

  /* ---------- Tournament countdown (#tournamentCountdown, optional) ---------- */
  var cd = doc.getElementById("tournamentCountdown");
  if (cd) {
    var end = new Date(cd.getAttribute("data-end") || "2026-12-31T20:00:00+08:00").getTime();
    var set = function (id, v) { var n = doc.getElementById(id); if (n) n.textContent = String(v).padStart(2, "0"); };
    var tick = function () {
      var diff = Math.max(0, end - Date.now());
      set("cdDays", Math.floor(diff / 86400000));
      set("cdHours", Math.floor((diff % 86400000) / 3600000));
      set("cdMins", Math.floor((diff % 3600000) / 60000));
      set("cdSecs", Math.floor((diff % 60000) / 1000));
    };
    tick();
    setInterval(tick, 1000);
  }
})();
