/* =========================================================
   PRIME FORGE v5.0 — MAINTENANCE MODE
   - Master switch ON/OFF
   - No password / no bypass
   - Allowlist for maintenance page + assets only
   ========================================================= */

(() => {
  // ✅ MASTER SWITCH — true = site under maintenance
  const MAINTENANCE_ON = false;

  // Optional end time shown as a countdown on maintenance.html. Leave "" for no countdown.
  // Format: YYYY-MM-DDTHH:mm:ss±HH:mm
  const MAINTENANCE_END_ISO = "";

  // Pages always allowed during maintenance
  const ALLOWLIST = [
    "/maintenance.html",
    "maintenance.html"
  ];

  // Asset folders always allowed
  const ALLOW_FOLDERS = [
    "/css/",
    "/js/",
    "/images/",
    "/files/",
    "/sounds/"
  ];

  const MAINTENANCE_PAGE = "maintenance.html";

  const stripQSHash = (s) => (s || "").split("?")[0].split("#")[0];
  const path = stripQSHash(window.location.pathname);
  const currentPath = path.endsWith("/") ? path + "index.html" : path;
  const baseDir = currentPath.substring(0, currentPath.lastIndexOf("/") + 1);

  const isAllowedByPage = () =>
    ALLOWLIST.some((p) => currentPath.endsWith(p) || path.endsWith(p));

  const isAllowedByFolder = () =>
    ALLOW_FOLDERS.some((folder) => currentPath.includes(folder) || path.includes(folder));

  // Pages that must always load (maintenance.html, 404.html) opt out with <html data-no-maintenance>
  const optedOut = document.documentElement.hasAttribute("data-no-maintenance");
  const allowed = optedOut || isAllowedByPage() || isAllowedByFolder();

  if (MAINTENANCE_ON && !allowed) {
    window.location.replace(baseDir + MAINTENANCE_PAGE);
    return;
  }

  // Public info for maintenance.html (no bypass API)
  window.PF_MAINT = {
    on: MAINTENANCE_ON,
    endISO: MAINTENANCE_END_ISO
  };
})();
