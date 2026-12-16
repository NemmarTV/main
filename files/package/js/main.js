/* Prime Forge Private Resources — download modal + per-file passwords
   Each file card carries its own data-password in package.html.
*/
(function () {
  var modal = document.getElementById("dlModal");
  var modalClose = document.getElementById("modalClose");
  var modalTitle = document.getElementById("modalTitle");
  var modalSub = document.getElementById("modalSub");
  var progressLabel = document.getElementById("progressLabel");
  var progressPct = document.getElementById("progressPct");
  var progressFill = document.getElementById("progressFill");
  var modalReady = document.getElementById("modalReady");
  var filePassword = document.getElementById("filePassword");
  var fileTogglePw = document.getElementById("fileTogglePw");
  var btnConfirmPw = document.getElementById("btnConfirmPw");
  var filePwError = document.getElementById("filePwError");

  var current = null; // { file, password, name }
  var progressDone = false;
  var unlocked = false;
  var progressTimer = null;

  function openModal(meta) {
    current = meta;
    progressDone = false;
    unlocked = false;
    if (filePassword) filePassword.value = "";
    if (filePwError) filePwError.hidden = true;
    if (modalReady) modalReady.hidden = true;
    if (progressFill) progressFill.style.width = "0%";
    if (progressPct) progressPct.textContent = "0%";
    if (progressLabel) progressLabel.textContent = "Initializing…";
    if (modalTitle) modalTitle.textContent = "Preparing download…";
    if (modalSub) modalSub.textContent = "Verifying authorization…";
    if (modal) modal.hidden = false;
    runProgress();
    if (modalClose) modalClose.focus();
  }

  function closeModal() {
    if (progressTimer) clearInterval(progressTimer);
    if (modal) modal.hidden = true;
    current = null;
  }

  function runProgress() {
    var pct = 0;
    var steps = [
      { at: 15, label: "Checking access…" },
      { at: 40, label: "Verifying package…" },
      { at: 70, label: "Preparing secure link…" },
      { at: 100, label: "Ready to proceed" }
    ];
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = setInterval(function () {
      pct += 4;
      if (pct > 100) pct = 100;
      if (progressFill) progressFill.style.width = pct + "%";
      if (progressPct) progressPct.textContent = pct + "%";
      for (var i = 0; i < steps.length; i++) {
        if (pct >= steps[i].at) {
          if (progressLabel) progressLabel.textContent = steps[i].label;
        }
      }
      if (pct >= 100) {
        clearInterval(progressTimer);
        progressDone = true;
        if (modalTitle) modalTitle.textContent = "Ready";
        if (modalSub) modalSub.textContent = (current && current.name ? current.name + " — " : "") + "authorization verified";
        if (modalReady) modalReady.hidden = false;
        if (filePassword) filePassword.focus();
      }
    }, 50);
  }

  function startDownload() {
    if (!current || !current.file) return;
    var url = current.file;
    var isAbs = /^https?:\/\//i.test(url);
    var filename = "CF-PH.rar";
    try {
      if (!isAbs) {
        var base = window.location.href.replace(/[^/]*$/, "");
        url = new URL(current.file, base).href;
        filename = (current.file.split("/").pop() || filename).split("?")[0];
      } else {
        var m = url.match(/\/([^/?#]+\.(?:rar|zip|7z))(?:\?|$)/i);
        if (m) filename = m[1];
      }
    } catch (e) {}
    if (isAbs) {
      var a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      closeModal();
      return;
    }
    fetch(url).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.blob();
    }).then(function (blob) {
      var obj = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = obj; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(obj); }, 2000);
      closeModal();
    }).catch(function () {
      var a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      closeModal();
    });
  }

  // Bind download buttons
  document.querySelectorAll(".btn-download").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".file-card");
      if (!card) return;
      openModal({
        id: card.getAttribute("data-id"),
        file: card.getAttribute("data-file"),
        password: card.getAttribute("data-password"),
        name: card.getAttribute("data-name") || "File"
      });
    });
  });

  function confirmFilePassword() {
    if (!current || !progressDone) return;
    var entered = (filePassword && filePassword.value || "").trim();
    if (entered !== String(current.password || "")) {
      if (filePwError) {
        filePwError.hidden = false;
        setTimeout(function () { filePwError.hidden = true; }, 2500);
      }
      return;
    }
    unlocked = true;
    startDownload();
  }

  btnConfirmPw && btnConfirmPw.addEventListener("click", confirmFilePassword);
  filePassword && filePassword.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      confirmFilePassword();
    }
  });

  fileTogglePw && fileTogglePw.addEventListener("click", function () {
    if (!filePassword) return;
    if (filePassword.type === "password") {
      filePassword.type = "text";
      this.textContent = "Hide";
    } else {
      filePassword.type = "password";
      this.textContent = "Show";
    }
  });

  modalClose && modalClose.addEventListener("click", closeModal);
  modal && modal.addEventListener("click", function (e) {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
  });
})();
