/* SAT question bank: one question per screen, checked at once, with an explanation.
   Address: sat-question-bank.html?topic=<id>&level=easy|medium|hard */
(function () {
  "use strict";
  var IDX = JSON.parse(document.getElementById("qb-index").textContent);
  var LV = ["easy", "medium", "hard"], LN = { easy: "Easy", medium: "Medium", hard: "Hard" };
  var STORE = "navoprep:qb", RES = "navoprep:results";
  var p = new URLSearchParams(location.search), topic = p.get("topic"), level = p.get("level");
  if (LV.indexOf(level) < 0) level = "easy";
  var sec = null, name = "";
  IDX.forEach(function (s) { s[2].forEach(function (d) { d[1].forEach(function (k) { if (k[0] === topic) { sec = s[0]; name = k[1]; } }); }); });
  var lang = "en";
  try { lang = localStorage.getItem("navoprep:lang") || "en"; } catch (e) {}
  var home = (lang === "ru" ? "/ru/sat.html" : lang === "uz" ? "/uz/sat.html" : "/sat-practice-tests.html") + "#" + (sec || "math");
  if (!sec) { location.replace(home); return; }

  var $ = function (id) { return document.getElementById(id); };
  var root = $("qb-root"), math = sec === "math", data = null, qs = [], pos = 0, marks = "", given = {}, struck = {}, elim = false, t0 = 0;
  document.title = name + " | SAT question bank | NavoPrep";
  $("qb-name").textContent = name;
  $("qb-back").href = home;
  if (math) $("qb-sheet").hidden = false;
  if (math && window.NavoCalc) window.NavoCalc.attach($("qb-tools"));

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function setId() { return topic + "-" + level; }
  function save() { try { var a = read(STORE); a[setId()] = marks; localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {} }
  function count(c) { return marks.split(c).length - 1; }

  function val(t) {
    t = String(t).trim().replace(/\s+/g, "").replace(/−/g, "-").replace(/^\+/, "").replace(/^\$|%$/g, "");
    if (/^-?\d*\.?\d+\/\d*\.?\d+$/.test(t)) { var a = t.split("/"); return Number(a[1]) ? Number(a[0]) / Number(a[1]) : null; }
    t = t.replace(/,/g, "");
    return t === "" || isNaN(Number(t)) ? null : Number(t);
  }
  function right(q, g) {
    if (q.type === "mc") return g === q.answer;
    var v = val(g);
    return v !== null && q.answer.some(function (a) { return Math.abs(val(a) - v) < 1e-9; });
  }

  function load(lv, keep) {
    level = lv;
    qs = data[level]; given = {}; struck = {};
    marks = (read(STORE)[setId()] || "").slice(0, qs.length);
    while (marks.length < qs.length) marks += "-";
    history.replaceState(null, "", "?topic=" + topic + "&level=" + level);
    $("qb-levels").querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-l") === level)); });
    var next = marks.indexOf("-");
    if (next < 0) finish(); else show(next);
  }

  function show(i) {
    pos = i; t0 = Date.now();
    var q = qs[i], split = !math && q.context, done = given[i] !== undefined && given[i].checked, g = given[i] ? given[i].v : null, s = struck[i] || [];
    var h = '<div class="bb"><div class="bb-layout' + (split ? " split" : "") + '">';
    if (split) h += '<div class="bb-pass">' + q.context + "</div>";
    h += '<div class="bb-main q"><div class="bb-head"><span class="bb-num">' + (i + 1) + '</span><span class="qb-time" id="qb-time">0:00</span>' +
      (q.type === "mc" ? '<button type="button" class="bb-elim' + (elim ? " on" : "") + '" aria-pressed="' + elim + '" title="Cross out answer choices">ABC</button>' : "") + "</div>";
    if (q.context && !split) h += '<div class="context">' + q.context + "</div>";
    h += '<div class="stem">' + q.stem + "</div>";
    if (q.type === "input") {
      h += '<input type="text" id="qb-in" autocomplete="off" aria-label="Your answer"' + (done ? ' readonly class="' + (given[i].ok ? "correct" : "wrong") + '"' : "") + ' value="' + esc(g == null ? "" : g) + '"><p class="hint">Type a number. Fractions like 7/2 and decimals like 3.5 are both fine.</p>';
    } else {
      h += '<div class="opts' + (elim && !done ? " elim" : "") + '">';
      q.options.forEach(function (o, k) {
        var off = s.indexOf(k) >= 0, c = done ? (k === q.answer ? " correct" : k === g ? " wrong" : "") : "";
        h += '<div class="bb-opt' + (off && !done ? " struck" : "") + '"><label class="opt' + c + '"><input type="radio" name="qb-o" value="' + k + '"' + (g === k ? " checked" : "") + (done ? " disabled" : "") + '><span class="letter">' + "ABCD"[k] + "</span><span>" + o + "</span></label>" +
          '<button type="button" class="bb-x" data-x="' + k + '" aria-label="' + (off ? "Undo cross-out of " : "Cross out ") + "ABCD"[k] + '">' + (off ? "Undo" : "ABCD"[k]) + "</button></div>";
      });
      h += "</div>";
    }
    h += '<div id="qb-why" aria-live="polite">' + (done ? why(q, given[i].ok) : "") + "</div></div></div>" + foot(done) + "</div>";
    root.innerHTML = h;
    window.scrollTo({ top: 0 });
  }
  function why(q, ok) {
    var a = q.type === "mc" ? "ABCD"[q.answer] : q.answer[0].replace("-", "−");
    return '<div class="qb-why ' + (ok ? "ok" : "no") + '"><b>' + (ok ? "Correct" : "Not quite. The answer is " + a) + "</b>" + q.explain + "</div>";
  }
  function foot(done) {
    return '<div class="bb-pop" id="qb-pop" hidden></div><div class="bb-foot"><button class="btn secondary" id="qb-prev" type="button"' + (pos ? "" : " disabled") + '>Back</button>' +
      '<button class="bb-navbtn" id="qb-nav" type="button" aria-expanded="false" aria-controls="qb-pop">' + (pos + 1) + " of " + qs.length + ' <span aria-hidden="true">&#9662;</span></button>' +
      '<button class="btn" id="qb-go" type="button">' + (done ? "Next" : "Check") + "</button></div>";
  }
  function grid() {
    var h = '<div class="bb-pop-head"><b>' + LN[level] + ": " + (qs.length - count("-")) + " of " + qs.length + ' answered</b><button type="button" class="bb-close" aria-label="Close">&times;</button></div><div class="mock-nav bb-grid">';
    for (var i = 0; i < qs.length; i++) h += '<button type="button" data-go="' + i + '" class="' + (marks[i] === "1" ? "ok" : marks[i] === "0" ? "no" : "") + (i === pos ? " here" : "") + '">' + (i + 1) + "</button>";
    return h + '</div><button type="button" class="btn secondary" id="qb-reset">Start this level again</button>';
  }
  function check() {
    var q = qs[pos], v;
    if (q.type === "mc") { var c = root.querySelector("input[name=qb-o]:checked"); v = c ? Number(c.value) : null; }
    else { v = $("qb-in").value.trim(); if (val(v) === null) v = null; }
    if (v === null) { $("qb-why").innerHTML = '<p class="qb-err">' + (q.type === "mc" ? "Choose an answer first." : "Type a number first.") + "</p>"; return; }
    var ok = right(q, v), fresh = marks.indexOf("-") >= 0, top = window.scrollY;
    given[pos] = { v: v, ok: ok, checked: true };
    marks = marks.slice(0, pos) + (ok ? "1" : "0") + marks.slice(pos + 1);
    save();
    if (fresh && marks.indexOf("-") < 0) record();
    show(pos);
    window.scrollTo({ top: top });
    $("qb-why").scrollIntoView({ block: "nearest" });
    $("qb-go").focus({ preventScroll: true });
  }
  /* a finished level goes to the progress page and syncs with the account */
  function record() {
    try {
      var all = read(RES), id = "sat-qb-" + setId(), old = all[id] || {}, n = count("1");
      all[id] = { last: n, total: qs.length, best: Math.max(old.best || 0, n), tries: (old.tries || 0) + 1, date: new Date().toISOString().slice(0, 10) };
      localStorage.setItem(RES, JSON.stringify(all));
    } catch (e) {}
  }
  function next() {
    for (var k = 1; k <= qs.length; k++) { var j = (pos + k) % qs.length; if (marks[j] === "-") return show(j); }
    finish();
  }
  function finish() {
    var n = count("1"), up = LV[LV.indexOf(level) + 1], wrong = count("0");
    root.innerHTML = '<div class="bb-review"><h2>' + LN[level] + " level finished</h2><p>" + n + " of " + qs.length + " correct.</p><div class=\"btn-row\">" +
      (wrong ? '<button class="btn" type="button" id="qb-wrong">Redo the ' + wrong + " I missed</button>" : "") +
      (up ? '<button class="btn' + (wrong ? " secondary" : "") + '" type="button" id="qb-up">Go to ' + LN[up] + "</button>" : "") +
      '<button class="btn secondary" type="button" id="qb-reset">Start this level again</button><a class="btn secondary" href="' + home + '">All topics</a></div></div>';
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "qb-go") { if (given[pos] && given[pos].checked) next(); else check(); }
    else if (b.id === "qb-prev") show(pos - 1);
    else if (b.id === "qb-nav") { var o = $("qb-pop"); if (o.hidden) o.innerHTML = grid(); o.hidden = !o.hidden; b.setAttribute("aria-expanded", String(!o.hidden)); }
    else if (b.classList.contains("bb-close")) { $("qb-pop").hidden = true; $("qb-nav").setAttribute("aria-expanded", "false"); }
    else if (b.hasAttribute("data-go")) show(Number(b.getAttribute("data-go")));
    else if (b.id === "qb-reset") { marks = new Array(qs.length + 1).join("-"); save(); given = {}; struck = {}; show(0); }
    else if (b.id === "qb-wrong") { marks = marks.replace(/0/g, "-"); save(); given = {}; struck = {}; show(marks.indexOf("-")); }
    else if (b.id === "qb-up") load(LV[LV.indexOf(level) + 1]);
    else if (b.classList.contains("bb-elim")) { elim = !elim; show(pos); }
    else if (b.hasAttribute("data-x")) {
      var k = Number(b.getAttribute("data-x")), s = struck[pos] = struck[pos] || [], at = s.indexOf(k);
      if (at >= 0) s.splice(at, 1); else { s.push(k); if (given[pos] && given[pos].v === k) delete given[pos]; }
      show(pos);
    }
  });
  root.addEventListener("change", function (e) { if (e.target.name === "qb-o") given[pos] = { v: Number(e.target.value) }; });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !$("qb-go")) return;
    if (e.key === "Enter" && (e.target.id === "qb-in" || e.target.name === "qb-o")) { e.preventDefault(); $("qb-go").click(); }
  });
  setInterval(function () {
    var el = $("qb-time"); if (!el || (given[pos] && given[pos].checked)) return;
    var s = Math.floor((Date.now() - t0) / 1000), n = document.createTextNode(Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60);
    el.replaceChildren(n);
  }, 1000);
  $("qb-levels").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b && data) load(b.getAttribute("data-l")); });

  fetch("/assets/data/qb/" + topic + ".json?v=1").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { data = j; load(level); },
    function () { root.innerHTML = '<p class="qb-err">Could not load the questions. Check your connection and reload the page.</p>'; });
})();
