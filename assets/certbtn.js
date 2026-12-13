/* NavoPrep: "Get a certificate" button on the result screen of full tests. */
(function () {
  "use strict";
  var file = location.pathname.split("/").pop().replace(/\.html$/, "");
  var m, info = null;
  if ((m = file.match(/^sat-full-(\d+)$/))) info = { title: "SAT Practice Test " + m[1], sub: "Full-length adaptive digital SAT", label: "Total score", max: "1600" };
  else if ((m = file.match(/^ielts-full-(\d+)$/))) info = { title: "IELTS Academic Practice Test " + m[1], sub: "Listening and Reading", label: "Overall band", max: "9" };
  else if ((m = file.match(/^hsk4-mock-(\d+)$/))) info = { title: "HSK 4 Practice Test " + m[1], sub: "HSK 3.0 format: listening, reading and writing", label: "Total score", max: null };
  else if ((m = file.match(/^csca-math-(\d+)(-zh)?$/))) info = { title: "CSCA Mathematics Practice Test " + m[1], sub: m[2] ? "Chinese-language paper" : "English-language paper", label: "Score", max: "100" };
  if (!info) return;

  var css = document.createElement("style");
  css.textContent =
    ".nv-cert{margin:22px auto 0;max-width:520px;padding:18px 20px;border:1px solid var(--line);border-radius:12px;text-align:center}" +
    ".nv-cert p{margin:0 0 12px}.nv-cert label{display:block;font-size:14px;margin:0 0 6px;opacity:.8}" +
    ".nv-cert input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:8px;border:1px solid var(--line,#dbe4e4);background:var(--bg,#fff);color:var(--ink,#0b1c1f);font:inherit;margin-bottom:12px}" +
    ".nv-cert .nv-cert-err{color:var(--bad,#b4433a);font-size:14px;margin:10px 0 0}";
  document.head.appendChild(css);

  function result() {
    try { return (JSON.parse(localStorage.getItem("navoprep:results")) || {})[file] || null; } catch (e) { return null; }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function add(box) {
    if (box.querySelector(".nv-cert") || !result()) return;
    var u = window.NavoAuth && window.NavoAuth.user;
    var name = u ? (u.displayName || (u.email || "").split("@")[0]) : "";
    var el = document.createElement("div");
    el.className = "nv-cert";
    el.innerHTML = "<p><b>Get a NavoPrep certificate for this result</b></p>" +
      '<label for="nv-cert-name">Name on the certificate</label><input id="nv-cert-name" maxlength="60" value="' + esc(name) + '">' +
      '<button type="button" class="btn">Create certificate</button><p class="nv-cert-err" hidden></p>';
    box.appendChild(el);
    var btn = el.querySelector("button"), err = el.querySelector(".nv-cert-err");
    btn.addEventListener("click", function () {
      var r = result(), nm = el.querySelector("input").value.trim();
      if (!nm) { err.hidden = false; err.textContent = "Type the name to print on the certificate."; return; }
      if (!r || !window.NavoAuth || !window.NavoAuth.issueCert) { err.hidden = false; err.textContent = "Sign in first, then try again."; return; }
      var max = info.max || (r.max ? String(r.max) : (r.total ? String(r.total) : null));
      var parts = [];
      Array.prototype.forEach.call(document.querySelectorAll(".result.show .score-split > div"), function (d) {
        var n = d.querySelector(".hint"), v = d.querySelector("b");
        if (n && v) parts.push({ name: n.textContent.trim().slice(0, 40), value: v.textContent.trim().slice(0, 20) });
      });
      var score = String(r.last), sub = info.sub;
      var ix = document.querySelector(".result.show .ix-bands");
      if (ix) {
        parts = [];
        Array.prototype.forEach.call(ix.children, function (d) {
          var n = d.querySelector(".hint"), v = d.querySelector("b");
          if (n && v && !/overall/i.test(n.textContent)) parts.push({ name: n.textContent.trim(), value: v.textContent.trim() });
        });
        var wb = document.getElementById("ix-wband"), sb = document.getElementById("ix-sband"), ov = document.getElementById("ix-overall");
        parts.push({ name: "Writing", value: wb && wb.value ? wb.value : "" });
        parts.push({ name: "Speaking", value: sb && sb.value ? sb.value : "" });
        if (ov && ov.textContent.trim()) score = ov.textContent.trim();
        sub = wb && wb.value && sb && sb.value ? "Listening, Reading, Writing and Speaking" : "Listening and Reading";
      }
      btn.disabled = true; err.hidden = true;
      window.NavoAuth.issueCert({
        name: nm.slice(0, 60), testId: file, title: info.title, sub: sub, label: info.label,
        score: score, max: max, parts: parts.slice(0, 6), date: new Date().toISOString().slice(0, 10)
      }).then(function (id) { location.href = "/certificate.html?id=" + encodeURIComponent(id); },
        function (e) { console.warn(e); btn.disabled = false; err.hidden = false; err.textContent = "Could not create the certificate. Check your connection and try again."; });
    });
  }

  function scan() { var r = document.querySelector(".result.show"); if (r) add(r); }
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("navo-result", function () { setTimeout(scan, 50); });
  scan();
})();
