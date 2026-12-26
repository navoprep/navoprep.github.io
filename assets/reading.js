/* NavoPrep exam-style IELTS Academic Reading test: passage and questions side by side, one 60-minute clock,
   sentence marker, question navigation, marking, band score and the place in the text for every answer. */
(function () {
  "use strict";
  var cfgEl = document.getElementById("rx-data"); if (!cfgEl) return;
  var cfg = JSON.parse(cfgEl.textContent), KEY = "navoprep:results", SAVE = "navoprep:reading:" + cfg.id, MIN = 60;
  var BANDS = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1], [0, 0]];
  var LET = "ABCDEFGHIJ", NAME = { T: "TRUE", F: "FALSE", NG: "NOT GIVEN", Y: "YES", N: "NO" };
  var data, Q = {}, ans = {}, picks = {}, cur = 0, finished = false, end = 0, tick, result, root;
  function $(id) { return document.getElementById(id); }
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) { return String(s).toLowerCase().replace(/[,]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").replace(/\s*-\s*/g, "-").trim().replace(/[.]$/, ""); }
  function b1(x) { return x % 1 ? x.toFixed(1) : x + ".0"; }
  function nums(g) { return g.items ? g.items.map(function (i) { return i.n; }) : g.type === "pick2" ? g.n : Object.keys(g.answers).map(Number); }
  function item(n) { return Q[n].g.items.filter(function (x) { return x.n === n; })[0]; }

  var startBtn = $("rx-start"), saved = null;
  try { saved = JSON.parse(localStorage.getItem(SAVE)); if (saved && saved.end <= Date.now()) saved = null; } catch (e) {}
  fetch(cfg.data).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    data = d; startBtn.disabled = false; startBtn.textContent = saved ? "Continue the test" : "Start the test"; startBtn.onclick = start;
  }).catch(function () { startBtn.textContent = "Could not load the test. Please reload the page."; });

  function start() {
    if (saved) { ans = saved.ans || {}; picks = saved.picks || {}; end = saved.end; } else end = Date.now() + MIN * 60000;
    document.body.classList.add("lx", "rx");
    root = document.createElement("div"); root.style.cssText = "display:contents";
    root.innerHTML = '<div class="rx-top"><b>NavoPrep</b><span class="rx-id">IELTS Academic Reading · Test ' + cfg.n + '</span><span class="rx-time" id="rx-time" role="timer"></span><div class="rx-tools">' +
      '<button type="button" id="rx-hl" aria-pressed="false" title="Marker: click a sentence to highlight it">Marker</button><button type="button" id="rx-fs" aria-label="Change text size">Aa</button><button type="button" class="rx-w" id="rx-full" aria-label="Full screen">&#x26F6;</button></div></div>' +
      '<div class="rx-head" id="rx-head"></div><div class="rx-tabs"><button type="button" data-v="p" class="on">Passage</button><button type="button" data-v="q">Questions</button></div>' +
      '<div class="rx-split" id="rx-split" data-v="p"><div class="rx-pass" id="rx-pass" tabindex="0" aria-label="Reading passage"></div><div class="rx-bar" id="rx-bar" title="Drag to change the width">⋮</div><div class="rx-qs" id="rx-qs"></div></div>';
    document.querySelector("main").appendChild(root);
    document.body.insertAdjacentHTML("beforeend", '<div class="lx-arrows"><button type="button" id="rx-prev" aria-label="Previous passage">&#8249;</button><button type="button" id="rx-next" aria-label="Next passage">&#8250;</button></div><nav class="lx-nav" id="lx-nav" aria-label="Questions"></nav>');
    var ph = "", qh = "";
    data.parts.forEach(function (p, pi) {
      ph += '<article data-p="' + pi + '"><h2>' + esc(p.title) + "</h2>" + p.paras.map(function (x, k) {
        return '<p data-k="' + k + '">' + (x.l ? "<strong>" + x.l + "</strong>" : "") + (x.t.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*[’”]?\s*/g) || [x.t]).map(function (s) { return '<span class="rx-s">' + esc(s) + "</span>"; }).join("") + "</p>";
      }).join("") + "</article>";
      qh += '<section data-p="' + pi + '">' + p.groups.map(function (g, gi) { g.id = pi + "-" + gi; nums(g).forEach(function (n) { Q[n] = { g: g, p: pi }; }); return group(g); }).join("") + "</section>";
    });
    $("rx-pass").innerHTML = ph; $("rx-qs").innerHTML = qh;
    restore(); wire(); show(0); clock(); tick = setInterval(clock, 1000);
    window.addEventListener("beforeunload", function (e) { if (!finished) { e.preventDefault(); e.returnValue = ""; } });
  }

  function gapHtml(g, f) { return '<div class="lx-box">' + g.html.replace(/\{\{(\d+)\}\}/g, function (x, n) { return '<span id="rxq' + n + '"><b>' + n + "</b> " + f(n) + "</span>"; }) + "</div>"; }
  function sel(n, o) { return '<select data-q="' + n + '" aria-label="Question ' + n + '"><option value=""></option>' + o.map(function (x) { return "<option>" + x[0] + "</option>"; }).join("") + "</select>"; }
  function optBox(g) { return g.options[0][1] ? '<div class="lx-optbox">' + (g.title ? '<p class="rx-ttl">' + g.title + "</p>" : "") + g.options.map(function (o) { return "<p><b>" + o[0] + "</b>&nbsp; " + esc(o[1]) + "</p>"; }).join("") + "</div>" : ""; }
  function group(g) {
    var h = '<div class="lx-group"><h4>' + g.head + '</h4><p class="lx-instr">' + g.instr + "</p>";
    if (g.key) h += '<div class="rx-key">' + g.key.map(function (k) { return "<p><b>" + k[0] + "</b> " + k[1] + "</p>"; }).join("") + "</div>";
    if (g.type === "gap") h += gapHtml(g, function (n) { return '<input class="lx-gap" data-q="' + n + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Question ' + n + '">'; });
    else if (g.type === "boxgap") h += gapHtml(g, function (n) { return sel(n, g.options); }) + "<br>" + optBox(g);
    else if (g.type === "pick2") h += '<div class="lx-q" id="rxq' + g.n[0] + '"><p><span class="n">' + g.n.join("–") + "</span>" + g.stem + "</p>" + g.options.map(function (o, k) { return '<label class="lx-opt"><input type="checkbox" data-pick="' + g.id + '" value="' + k + '"><b>' + LET[k] + "</b><span>" + esc(o) + "</span></label>"; }).join("") + "</div>";
    else {
      if (g.type === "match") h += optBox(g);
      h += g.items.map(function (i) {
        var s = '<div class="lx-q" id="rxq' + i.n + '">' + '<p><span class="n">' + i.n + "</span>" + (g.type === "match" ? sel(i.n, g.options) + " " : "") + (g.first ? i.stem : esc(i.stem)) + "</p>";
        if (g.type === "mc") s += i.options.map(function (o, k) { return '<label class="lx-opt"><input type="radio" name="rx' + i.n + '" data-q="' + i.n + '" value="' + k + '"><b>' + LET[k] + "</b><span>" + esc(o) + "</span></label>"; }).join("");
        else if (g.type !== "match") s += '<div class="rx-row">' + (g.type === "tfng" ? ["T", "F", "NG"] : ["Y", "N", "NG"]).map(function (v) { return '<label class="lx-opt"><input type="radio" name="rx' + i.n + '" data-q="' + i.n + '" value="' + v + '"><span>' + NAME[v] + "</span></label>"; }).join("") + "</div>";
        return s + "</div>";
      }).join("");
    }
    return h + "</div>";
  }
  function restore() {
    all("[data-q]", $("rx-qs")).forEach(function (el) { var v = ans[el.getAttribute("data-q")]; if (v === undefined) return; if (el.type === "radio") el.checked = el.value === v; else el.value = v; });
    all("[data-pick]", $("rx-qs")).forEach(function (el) { el.checked = (picks[el.getAttribute("data-pick")] || []).indexOf(Number(el.value)) >= 0; });
  }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify({ ans: ans, picks: picks, end: end })); } catch (e) {} }

  function wire() {
    $("rx-qs").addEventListener("input", onAns); $("rx-qs").addEventListener("change", onAns);
    $("rx-prev").onclick = function () { show(cur - 1); }; $("rx-next").onclick = function () { show(cur + 1); };
    var hl = $("rx-hl");
    hl.onclick = function () { var on = hl.getAttribute("aria-pressed") !== "true"; hl.setAttribute("aria-pressed", on); $("rx-pass").classList.toggle("rx-mark", on); };
    $("rx-pass").addEventListener("click", function (e) { var s = e.target.closest(".rx-s"); if (s && hl.getAttribute("aria-pressed") === "true") s.classList.toggle("hl"); });
    var sizes = ["", "lx-l", "lx-xl", "lx-s"], si = 0, H = document.documentElement;
    $("rx-fs").onclick = function () { if (sizes[si]) H.classList.remove(sizes[si]); si = (si + 1) % 4; if (sizes[si]) H.classList.add(sizes[si]); };
    $("rx-full").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (H.requestFullscreen) H.requestFullscreen(); };
    all(".rx-tabs button").forEach(function (b) { b.onclick = function () { view(b.getAttribute("data-v")); }; });
    var bar = $("rx-bar"), box = $("rx-split");
    bar.onpointerdown = function (e) { bar.setPointerCapture(e.pointerId); bar.onpointermove = function (m) { var r = box.getBoundingClientRect(); box.style.setProperty("--rx", Math.min(70, Math.max(30, (m.clientX - r.left) / r.width * 100)) + "%"); }; };
    bar.onpointerup = bar.onpointercancel = function () { bar.onpointermove = null; };
    $("lx-nav").addEventListener("click", function (e) {
      var b = e.target.closest("[data-go]"), p = e.target.closest("[data-part]");
      if (e.target.closest("#rx-check")) return finished ? results() : ask();
      if (b) go(Number(b.getAttribute("data-go"))); else if (p) show(Number(p.getAttribute("data-part")));
    });
  }
  var pos = { p: 0, q: 0 };
  function view(v) {
    var box = $("rx-split"), old = box.getAttribute("data-v"), el = { p: $("rx-pass"), q: $("rx-qs") };
    if (old !== v && el[old].offsetHeight && !el[v].offsetHeight) { pos[old] = el[old].scrollTop; box.setAttribute("data-v", v); el[v].scrollTop = pos[v]; } else box.setAttribute("data-v", v);
    all(".rx-tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === v); }); }
  function box(n) { var g = Q[n].g; return $("rxq" + (g.type === "pick2" ? g.n[0] : n)); }
  function go(n) { view("q"); var el = box(n); el.scrollIntoView({ block: "center" }); var f = el.querySelector("input,select"); if (f && !finished) f.focus({ preventScroll: true }); }
  function show(pi) {
    if (pi < 0 || pi >= data.parts.length) return;
    cur = pi; var r = data.parts[pi].range;
    all("[data-p]", $("rx-split")).forEach(function (el) { el.hidden = Number(el.getAttribute("data-p")) !== pi; });
    $("rx-head").innerHTML = "<b>Part " + (pi + 1) + "</b><span>You should spend about 20 minutes on Questions " + r[0] + "–" + r[1] + ", which are based on Reading Passage " + (pi + 1) + ".</span>";
    $("rx-pass").scrollTop = $("rx-qs").scrollTop = 0; view("p"); pos.p = pos.q = 0; $("rx-pass").scrollTop = 0;
    $("rx-prev").disabled = !pi; $("rx-next").disabled = pi === data.parts.length - 1; nav();
  }
  function onAns(e) {
    if (finished) return; var t = e.target;
    if (e.type === "change" && t.classList.contains("lx-gap")) return; /* already saved on input; redrawing the bar here would lose the click that caused the change */
    if (t.hasAttribute("data-pick")) {
      var id = t.getAttribute("data-pick"), on = all("input:checked", t.closest(".lx-q"));
      if (on.length > 2) { t.checked = false; on = on.filter(function (x) { return x !== t; }); }
      picks[id] = on.map(function (x) { return Number(x.value); });
    } else if (t.hasAttribute("data-q")) { var n = t.getAttribute("data-q"); if (t.value.trim()) ans[n] = t.value; else delete ans[n]; }
    save(); nav();
  }
  function has(n) { var g = Q[n].g; return g.type === "pick2" ? (picks[g.id] || []).length > g.n.indexOf(n) : ans[n] !== undefined; }
  function nav() {
    $("lx-nav").innerHTML = data.parts.map(function (p, pi) {
      var ns = [], c = 0; for (var n = p.range[0]; n <= p.range[1]; n++) { ns.push(n); if (has(n)) c++; }
      if (pi !== cur) return '<div class="lx-navpart"><button type="button" style="width:auto;padding:0 10px" data-part="' + pi + '">Part ' + (pi + 1) + ' <span class="cnt">' + c + " of " + ns.length + "</span></button></div>";
      return '<div class="lx-navpart"><b>Part ' + (pi + 1) + "</b>" + ns.map(function (n) { return '<button type="button" data-go="' + n + '" aria-label="Question ' + n + (has(n) ? ", answered" : "") + '" class="' + (has(n) ? "done" : "") + (finished ? right(n) ? " lx-ok" : " lx-no" : "") + '">' + n + "</button>"; }).join("") + "</div>";
    }).join("") + '<button type="button" class="lx-check" id="rx-check">' + (finished ? "Show results" : "Finish") + "</button>";
  }
  function clock() {
    var s = Math.max(0, Math.round((end - Date.now()) / 1000)), t = $("rx-time");
    t.textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) + " left"; t.classList.toggle("low", s <= 300);
    if (!s) finish(true);
  }

  function modal(h) { all(".lx-modal").forEach(function (m) { m.remove(); }); var m = document.createElement("div"); m.className = "lx-modal"; m.setAttribute("role", "dialog"); m.innerHTML = "<div>" + h + "</div>"; document.body.appendChild(m); return m; }
  function ask() {
    var left = 0; for (var n = 1; n <= 40; n++) if (!has(n)) left++;
    var m = modal("<h2>Finish the test?</h2><p>" + (left ? "You have " + left + " unanswered question" + (left > 1 ? "s" : "") + ". A wrong answer costs nothing in IELTS, so it is worth guessing." : "All 40 questions are answered. You cannot change your answers after this.") + '</p><div class="lx-btns"><button type="button" class="pri" id="rx-yes">Finish and check</button><button type="button" id="rx-no">Go back</button></div>');
    $("rx-yes").onclick = function () { finish(false); }; $("rx-no").onclick = function () { m.remove(); };
  }
  function right(n) {
    var g = Q[n].g, v = ans[n];
    if (g.type === "pick2") return g.n.indexOf(n) < (picks[g.id] || []).filter(function (x) { return g.a.indexOf(x) >= 0; }).length;
    if (v === undefined) return false;
    if (g.type === "gap") return g.answers[n].some(function (a) { return norm(a) === norm(v); });
    return String(v) === String(g.type === "boxgap" ? g.answers[n] : item(n).a);
  }
  function key(n) { var g = Q[n].g; if (g.type === "gap") return g.answers[n][0]; if (g.type === "boxgap") return g.answers[n]; if (g.type === "pick2") return g.a.map(function (k) { return LET[k]; }).join(" and "); var a = item(n).a; return g.type === "mc" ? LET[a] : NAME[a] && g.type !== "match" ? NAME[a] : a; }
  function yours(n) { var g = Q[n].g, v = ans[n]; if (g.type === "pick2") return (picks[g.id] || []).map(function (k) { return LET[k]; }).join(", "); return v === undefined ? "" : g.type === "mc" ? LET[v] : g.type === "tfng" || g.type === "ynng" ? NAME[v] : v; }
  function finish(up) {
    if (finished) return; finished = true; clearInterval(tick); document.body.setAttribute("data-finished", "");
    var c = 0, types = {}, parts = [0, 0, 0];
    for (var n = 1; n <= 40; n++) { var ok = right(n), l = Q[n].g.label, t = types[l] = types[l] || [0, 0]; t[1]++; if (ok) { c++; t[0]++; parts[Q[n].p]++; } }
    var band = BANDS.filter(function (b) { return c >= b[0]; })[0][1];
    result = { c: c, band: band, types: types, parts: parts, up: up };
    try {
      localStorage.removeItem(SAVE);
      var st = JSON.parse(localStorage.getItem(KEY)) || {}, pr = st[cfg.id] || {};
      st[cfg.id] = { scaled: true, last: band, best: Math.max(pr.best || 0, band), tries: (pr.tries || 0) + 1, date: new Date().toISOString().slice(0, 10) }; localStorage.setItem(KEY, JSON.stringify(st));
    } catch (e) {}
    $("rx-time").textContent = "Finished";
    all("input,select", $("rx-qs")).forEach(function (el) { el.disabled = true; });
    for (n = 1; n <= 40; n++) why(n);
    nav(); results();
  }
  function why(n) {
    var g = Q[n].g, e = g.ev[n], w = document.createElement("div"), b = box(n), ok = right(n); w.className = "rx-why";
    w.innerHTML = '<b class="' + (ok ? "lx-ok" : "lx-no") + '">' + n + (ok ? " ✓ " : " ✗ ") + "</b> Answer: <b>" + esc(key(n)) + "</b>. " + (e.note ? esc(e.note) : "“" + esc(e.q) + "” <button type=\"button\">Show in the passage</button>");
    if (!e.note) w.querySelector("button").onclick = function () { place(Q[n].p, e); };
    var inp = b.querySelector(".lx-gap"); if (inp) inp.classList.add(ok ? "lx-ok" : "lx-no");
    if (g.html) b.closest(".lx-group").appendChild(w); else b.appendChild(w);
  }
  /* highlight the words that give the answer; they may run across two sentences */
  function place(p, e) {
    all(".rx-ev").forEach(function (m) { var o = m.parentNode; o.replaceChild(document.createTextNode(m.textContent), m); o.normalize(); });
    view("p");
    var para = document.querySelector('[data-p="' + p + '"] p[data-k="' + e.p + '"]'), first = null, from, to, pos = 0, txt = all(".rx-s", para).map(function (s) { return s.textContent; }).join("");
    from = txt.indexOf(e.q); to = from + e.q.length; if (from < 0) return;
    all(".rx-s", para).forEach(function (s) {
      var L = s.textContent.length, a = Math.max(0, from - pos), z = Math.min(L, to - pos); pos += L; if (a >= z) return;
      var r = document.createRange(), m = document.createElement("mark"); m.className = "rx-ev"; r.setStart(s.firstChild, a); r.setEnd(s.firstChild, z); r.surroundContents(m); first = first || m;
    });
    if (first) first.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function results() {
    var r = result, rows = "";
    for (var n = 1; n <= 40; n++) rows += "<tr><td>" + n + "</td><td><b>" + esc(key(n)) + "</b></td><td>" + (yours(n) ? esc(yours(n)) : '<span class="hint">no answer</span>') + '</td><td class="' + (right(n) ? "lx-ok" : "lx-no") + '">' + (right(n) ? "✓" : "✗") + "</td></tr>";
    var m = modal("<h2>Your result</h2>" + (r.up ? "<p>Time is up. Your answers were checked automatically.</p>" : "") + '<div class="lx-score"><div><span>Correct answers</span><b>' + r.c + ' / 40</b></div><div><span>Estimated band</span><b>' + b1(r.band) + '</b></div></div><p class="hint">Converted with an approximate IELTS Academic Reading table. The exact table changes a little from one exam to another.</p>' +
      '<div class="lx-btns"><button type="button" class="pri" id="rx-rev">Review my answers</button><button type="button" id="rx-again">Try again</button><a href="' + esc(cfg.back) + '">More tests</a></div><h3>By passage</h3><table class="lx-key">' + data.parts.map(function (p, i) { return "<tr><td>" + (i + 1) + ". " + esc(p.title) + "</td><td>" + r.parts[i] + " of " + (p.range[1] - p.range[0] + 1) + "</td></tr>"; }).join("") + '</table><h3>By question type</h3><table class="lx-key">' +
      Object.keys(r.types).map(function (k) { return "<tr><td>" + k + "</td><td>" + r.types[k][0] + " of " + r.types[k][1] + "</td></tr>"; }).join("") + '</table><h3>Answer key</h3><table class="lx-key"><tr><th>#</th><th>Correct answer</th><th>Your answer</th><th></th></tr>' + rows + "</table>");
    $("rx-rev").onclick = function () { m.remove(); view("q"); }; $("rx-again").onclick = function () { location.reload(); };
  }
})();
