/* NavoPrep exam-style IELTS Listening test.
   One continuous recording for the whole test (an MP3 file, with a narrator and reading pauses as in
   the real exam; the browser's English voices read the same script if the file does not load), one part on screen at a time, question navigation
   at the bottom, marking and band score at the end. */
(function () {
  "use strict";
  var cfgEl = document.getElementById("lx-data");
  if (!cfgEl) return;
  var cfg = JSON.parse(cfgEl.textContent);
  var STORE_KEY = "navoprep:results";
  var BANDS = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1], [0, 0]];
  var LET = "ABCDEFGHIJ";
  var data = null, Q = {}, answers = {}, picks = {}, current = 0, finished = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) { return String(s).toLowerCase().replace(/[£$€,]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").replace(/\s*-\s*/g, "-").replace(/[.]$/, "").trim(); }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function band(raw) { for (var i = 0; i < BANDS.length; i++) if (raw >= BANDS[i][0]) return BANDS[i][1]; return 0; }
  function b1(x) { return x % 1 ? x.toFixed(1) : x + ".0"; }
  function range(p) { var ns = []; p.groups.forEach(function (g) { groupNums(g).forEach(function (n) { ns.push(n); }); }); return [Math.min.apply(null, ns), Math.max.apply(null, ns)]; }
  function groupNums(g) {
    if (g.type === "gap") return Object.keys(g.answers).map(Number);
    if (g.type === "pick2") return g.n.slice();
    return g.items.map(function (it) { return it.n; });
  }

  /* ---------- page skeleton ---------- */
  document.body.classList.add("lx");
  var main = document.querySelector("main");
  var wm = document.createElement("div"); wm.className = "lx-wm"; wm.textContent = "NAVOPREP"; document.body.appendChild(wm);
  main.insertAdjacentHTML("afterbegin",
    '<div class="lx-brand"><div><b>NavoPrep</b> <span>IELTS Listening &middot; Test ' + esc(cfg.n) + '</span></div><div class="lx-tools">' +
    '<button type="button" id="lx-fs" title="Text size" aria-label="Change text size">Aa</button><button type="button" id="lx-full" title="Full screen" aria-label="Full screen">&#x26F6;</button></div></div>' +
    '<div class="lx-player" role="group" aria-label="Recording"><button type="button" class="lx-play" id="lx-play" aria-label="Play">&#9654;</button>' +
    '<span class="lx-time" id="lx-t">0:00</span><div class="lx-bar" id="lx-bar" title="Go to a point in the recording"><i id="lx-fill"></i></div><span class="lx-time" id="lx-tt">0:00</span>' +
    '<input class="lx-vol" id="lx-vol" type="range" min="0" max="1" step="0.1" value="1" aria-label="Volume"><button type="button" class="lx-speed" id="lx-speed">1x</button></div>' +
    '<div class="lx-now" id="lx-now" aria-live="polite">Press play when you are ready. The recording runs for the whole test.</div><div id="lx-parts"><p>Loading the test...</p></div>');
  document.body.insertAdjacentHTML("beforeend", '<div class="lx-arrows"><button type="button" id="lx-prev" aria-label="Previous part">&#8249;</button><button type="button" id="lx-next" aria-label="Next part">&#8250;</button></div><nav class="lx-nav" id="lx-nav" aria-label="Questions"></nav>');

  var sizes = ["", "lx-l", "lx-xl", "lx-s"], si = 0;
  $("lx-fs").onclick = function () { document.documentElement.classList.remove(sizes[si]); si = (si + 1) % sizes.length; if (sizes[si]) document.documentElement.classList.add(sizes[si]); };
  $("lx-full").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };

  fetch(cfg.data).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { data = d; build(); },
    function () { $("lx-parts").innerHTML = '<p class="lx-msg">The test could not be loaded. Check your connection and reload the page.</p>'; });

  /* ---------- questions ---------- */
  function build() {
    var h = "";
    data.parts.forEach(function (p, pi) {
      var r = range(p);
      h += '<section class="lx-part' + (pi === 0 ? " on" : "") + '" id="lx-p' + pi + '"><div class="lx-parthead"><b>' + esc(p.title) + "</b>Listen and answer questions " + r[0] + "–" + r[1] + ".</div>";
      p.groups.forEach(function (g, gi) {
        g.id = pi + "-" + gi;
        groupNums(g).forEach(function (n) { Q[n] = { g: g, part: pi }; });
        h += groupHtml(g);
      });
      h += "</section>";
    });
    $("lx-parts").innerHTML = h;
    $("lx-parts").addEventListener("input", onAnswer);
    $("lx-parts").addEventListener("change", onAnswer);
    $("lx-prev").onclick = function () { show(current - 1); };
    $("lx-next").onclick = function () { show(current + 1); };
    navHtml(); show(0); if (data.audio) prepareFile(); else prepareAudio();
  }
  function groupHtml(g) {
    var instr = String(g.instr || ""), plan = "", m = instr.match(/<div class='ix-chart'>([\s\S]*)<\/div>/);
    if (m) { plan = '<div class="lx-plan">' + m[1] + "</div>"; instr = instr.replace(m[0], ""); }
    var h = '<div class="lx-group"><h4>' + esc(g.head) + '</h4><p class="lx-instr">' + instr.replace(/(ONE WORD AND\/OR A NUMBER|ONE WORD ONLY|NO MORE THAN [A-Z ]+|TWO|THREE|FOUR|FIVE|SIX)/g, "<b>$1</b>") + "</p>" + plan;
    if (g.type === "gap") {
      h += '<div class="lx-box">' + g.html.replace(/\{\{(\d+)\}\}/g, function (x, n) { return '<b>' + n + '.</b> <input class="lx-gap" id="lxq' + n + '" data-q="' + n + '" placeholder="' + n + '" autocomplete="off" spellcheck="false" aria-label="Question ' + n + '">'; }).replace(/<table class='ix-table'>/g, "<table>") + "</div>";
    } else if (g.type === "mc") {
      g.items.forEach(function (it) {
        h += '<div class="lx-q" id="lxq' + it.n + '"><p><span class="n">' + it.n + "</span>" + esc(it.stem) + "</p>" + it.options.map(function (o, k) {
          return '<label class="lx-opt"><input type="radio" name="lxr' + it.n + '" data-q="' + it.n + '" value="' + k + '"><b>' + LET[k] + "</b><span>" + esc(o) + "</span></label>";
        }).join("") + "</div>";
      });
    } else if (g.type === "pick2") {
      h += '<div class="lx-q" id="lxq' + g.n[0] + '"><p><span class="n">' + g.n[0] + "–" + g.n[1] + "</span>" + esc(g.stem) + "</p>" + g.options.map(function (o, k) {
        return '<label class="lx-opt"><input type="checkbox" data-pick="' + g.id + '" value="' + k + '"><b>' + LET[k] + "</b><span>" + esc(o) + "</span></label>";
      }).join("") + "</div>";
    } else if (g.type === "match") {
      if (g.options.some(function (o) { return o[1]; })) h += '<div class="lx-optbox">' + g.options.map(function (o) { return "<p><b>" + esc(o[0]) + "</b>&nbsp; " + esc(o[1]) + "</p>"; }).join("") + "</div>";
      g.items.forEach(function (it) {
        h += '<div class="lx-q" id="lxq' + it.n + '"><span class="n">' + it.n + "</span>" + esc(it.stem) + ' <select data-q="' + it.n + '" aria-label="Question ' + it.n + '"><option value=""></option>' +
          g.options.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[0]) + "</option>"; }).join("") + "</select></div>";
      });
    }
    return h + "</div>";
  }
  function onAnswer(e) {
    if (finished) return;
    var t = e.target;
    if (e.type === "change" && t.classList.contains("lx-gap")) return; /* already saved on input; redrawing the bar here would lose the click that caused the change */
    if (t.hasAttribute("data-pick")) {
      var gid = t.getAttribute("data-pick"), box = t.closest(".lx-q"), on = [].slice.call(box.querySelectorAll("input:checked"));
      if (on.length > 2) { t.checked = false; on = on.filter(function (x) { return x !== t; }); }
      picks[gid] = on.map(function (x) { return Number(x.value); });
    } else if (t.hasAttribute("data-q")) {
      var n = t.getAttribute("data-q"), v = t.value;
      if (v === "" || v == null) delete answers[n]; else answers[n] = v;
    }
    navHtml();
  }
  function answered(n) {
    var q = Q[n];
    if (q.g.type === "pick2") return (picks[q.g.id] || []).length > q.g.n.indexOf(Number(n));
    return answers[n] !== undefined && String(answers[n]).trim() !== "";
  }
  function navHtml() {
    if (!data) return;
    $("lx-nav").innerHTML = data.parts.map(function (p, pi) {
      var r = range(p), ns = [], c = 0;
      for (var n = r[0]; n <= r[1]; n++) { ns.push(n); if (answered(n)) c++; }
      if (pi !== current) return '<div class="lx-navpart" data-part="' + pi + '"><b>' + esc(p.title) + '</b><span class="cnt">' + c + " of " + ns.length + "</span></div>";
      return '<div class="lx-navpart"><b>' + esc(p.title) + "</b>" + ns.map(function (n) { return '<button type="button" data-go="' + n + '" class="' + (answered(n) ? "done" : "") + '">' + n + "</button>"; }).join("") + "</div>";
    }).join("") + '<button type="button" class="lx-check" id="lx-check">' + (finished ? "Show results" : "Check answers") + "</button>";
    [].forEach.call($("lx-nav").querySelectorAll("[data-part]"), function (el) { el.onclick = function () { show(Number(el.getAttribute("data-part"))); }; });
    [].forEach.call($("lx-nav").querySelectorAll("[data-go]"), function (el) {
      el.onclick = function () { var t = $("lxq" + el.getAttribute("data-go")); if (t) { t.scrollIntoView({ block: "center", behavior: "smooth" }); if (t.focus && t.tagName === "INPUT") t.focus({ preventScroll: true }); } };
    });
    $("lx-check").onclick = finished ? showResults : askFinish;
  }
  function show(pi) {
    if (!data || pi < 0 || pi >= data.parts.length) return;
    current = pi;
    [].forEach.call(document.querySelectorAll(".lx-part"), function (s, i) { s.classList.toggle("on", i === pi); });
    $("lx-prev").disabled = pi === 0; $("lx-next").disabled = pi === data.parts.length - 1;
    navHtml();
  }

  /* ---------- one continuous recording ---------- */
  var FEM = /female|samantha|victoria|karen|moira|tessa|fiona|serena|susan|hazel|libby|sonia|jenny|aria|zira|kate|emma|amy|olivia|natasha|catherine|allison|ava|nicky|sara|martha|joanna|salli|kimberly|ivy|kendra|maisie|mia|clara|ellie|sally|zoe|google uk english female|google us english/i;
  var MAL = /\bmale|daniel|alex\b|fred|tom\b|oliver|arthur|george|ryan|guy|david|mark|james|rishi|aaron|lee\b|gordon|thomas|william|brian|matthew|joey|justin|russell|noah|eric|liam|ethan|andrew|christopher|roger|google uk english male/i;
  var items = [], cum = [], total = 0, pos = 0, playing = false, timer = null, itemStart = 0, rate = 1, vol = 1, cast = {}, startedPart = -1;
  var synth = window.speechSynthesis;
  function enVoices() {
    var v = (synth ? synth.getVoices() : []).filter(function (x) { return /^en/i.test(x.lang); });
    return v.sort(function (a, b) { return ((/GB|AU|IE|NZ/i.test(a.lang) ? 0 : 1) - (/GB|AU|IE|NZ/i.test(b.lang) ? 0 : 1)); });
  }
  function castVoices() {
    var vs = enVoices(), fem = vs.filter(function (v) { return FEM.test(v.name); }), mal = vs.filter(function (v) { return !FEM.test(v.name) && MAL.test(v.name); });
    var other = vs.filter(function (v) { return fem.indexOf(v) < 0 && mal.indexOf(v) < 0; }), fi = 0, mi = 0;
    cast = { N: { voice: other[0] || mal[0] || fem[0] || vs[0], pitch: 1 } };
    data.parts.forEach(function (p) {
      var seen = {};
      p.script.forEach(function (l) {
        var c = l[0], key = p.title + c; if (seen[c]) return; seen[c] = 1;
        if (c.charAt(0) === "F") { cast[key] = { voice: fem[fi % Math.max(1, fem.length)] || other[0] || vs[0], pitch: fem.length > fi ? 1 : 1.15 }; fi++; }
        else { cast[key] = { voice: mal[mi % Math.max(1, mal.length)] || other[0] || vs[0], pitch: mal.length > mi ? 1 : 0.82 }; mi++; }
      });
    });
  }
  function say(text, who, part) { (String(text).match(/[^.!?]+[.!?]+["’”]?|[^.!?]+$/g) || []).forEach(function (t) { if (t.trim()) items.push({ text: t.trim(), who: who, part: part }); }); }
  function wait(sec, part, label) { items.push({ pause: sec, part: part, label: label }); }
  function prepareAudio() {
    var NUM = ["", "one", "two", "three", "four"];
    say("IELTS Listening practice test " + cfg.n + ", from NavoPrep. In this test you will hear a number of different recordings, and you will have to answer questions on what you hear. There will be time for you to read the instructions and questions, and you will have a chance to check your work. All the recordings will be played once only. The test is in four parts. Now turn to part one.", "N", 0);
    wait(2, 0);
    data.parts.forEach(function (p, pi) {
      var r = range(p), fr = [];
      p.groups.slice(0, p.split ? (p.splitGroup || 1) : p.groups.length).forEach(function (g) { fr = fr.concat(groupNums(g)); });
      say("Part " + NUM[pi + 1] + ". " + p.intro + " First, you have some time to look at questions " + r[0] + " to " + Math.max.apply(null, fr) + ".", "N", pi);
      wait(pi === 0 ? 30 : 25, pi, "Time to read questions " + r[0] + "–" + Math.max.apply(null, fr));
      say("Now listen carefully and answer questions " + r[0] + " to " + Math.max.apply(null, fr) + ".", "N", pi);
      var half = p.split || 0;
      p.script.forEach(function (l, li) {
        if (half && li === half && p.groups[p.splitGroup || 1]) {
          var g2 = groupNums(p.groups[p.splitGroup || 1]);
          say("Before you hear the rest of the recording, you have some time to look at questions " + Math.min.apply(null, g2) + " to " + r[1] + ".", "N", pi);
          wait(20, pi, "Time to read questions " + Math.min.apply(null, g2) + "–" + r[1]);
          say("Now listen and answer questions " + Math.min.apply(null, g2) + " to " + r[1] + ".", "N", pi);
        }
        say(l[1], p.title + l[0], pi); items.push({ pause: 0.35, part: pi });
      });
      if (pi < 3) { say("That is the end of part " + NUM[pi + 1] + ". You now have half a minute to check your answers. Now turn to part " + NUM[pi + 2] + ".", "N", pi); wait(30, pi, "Time to check your answers"); }
      else { say("That is the end of part four. You now have two minutes to check your answers.", "N", pi); wait(120, pi, "Time to check your answers"); say("That is the end of the Listening test.", "N", pi); }
    });
    cum = []; total = 0;
    items.forEach(function (it) { it.base = it.pause !== undefined ? it.pause : 0.35 + it.text.split(/\s+/).length / 2.6; cum.push(total); total += it.base; });
    $("lx-tt").textContent = fmt(total);
    $("lx-play").onclick = function () { if (playing) pause(); else play(); };
    $("lx-bar").onclick = function (e) {
      var r = this.getBoundingClientRect(), target = (e.clientX - r.left) / r.width * total, i = 0;
      while (i < items.length - 1 && cum[i + 1] <= target) i++;
      var was = playing; stop(); pos = i; tick(); if (was) play();
    };
    $("lx-vol").oninput = function () { vol = Number(this.value); };
    $("lx-speed").onclick = function () { var sp = [1, 1.25, 1.5, 0.75], k = (sp.indexOf(rate) + 1) % sp.length; rate = sp[k]; this.textContent = rate + "x"; if (playing) { stop(); play(); } };
    tick();
  }
  /* The whole test as one MP3. data.audio.cues: [start, part, label, length of the pause] */
  function prepareFile() {
    var A = data.audio, a = new Audio(), speechStop = stop, waiting = false;
    a.preload = "metadata"; a.src = A.src;
    function icon(on) { $("lx-play").innerHTML = on ? "&#10074;&#10074;" : "&#9654;"; $("lx-play").setAttribute("aria-label", on ? "Pause" : "Play"); }
    function now() {
      var t = a.currentTime, len = a.duration || A.len, cue = A.cues[0];
      $("lx-t").textContent = fmt(t); $("lx-tt").textContent = fmt(len); $("lx-fill").style.width = (100 * t / len) + "%";
      if (!playing) return;
      A.cues.forEach(function (c) { if (c[0] <= t) cue = c; });
      if (cue[1] !== startedPart) { startedPart = cue[1]; show(cue[1]); }
      $("lx-now").textContent = waiting ? "Loading the recording..." : cue[2] && t < cue[0] + cue[3] ? cue[2] + ": " + fmt(cue[0] + cue[3] - t) : data.parts[cue[1]].title;
    }
    function broken() {
      if (!a) return;
      var was = playing; a.onerror = null; a = null; stop = speechStop; playing = false; startedPart = -1; icon(false);
      prepareAudio(); if (was) play();
    }
    stop = function () { playing = false; a.pause(); icon(false); };
    a.onerror = broken;
    a.ontimeupdate = a.onloadedmetadata = function () { if (a) now(); };
    a.onwaiting = function () { waiting = true; if (a) now(); };
    a.onplaying = function () { waiting = false; if (a) now(); };
    a.onended = function () { stop(); $("lx-now").textContent = "The recording has finished. Check your answers, then press Check answers."; };
    $("lx-play").onclick = function () {
      if (playing) { stop(); $("lx-now").textContent = "Paused"; return; }
      playing = true; waiting = a.readyState < 3; icon(true); a.playbackRate = rate; now();
      var p = a.play(); if (p) p.catch(function (e) { if (a && e.name !== "AbortError" && !a.error) { stop(); $("lx-now").textContent = "Press play again to start the recording."; } });
    };
    $("lx-bar").onclick = function (e) { var r = this.getBoundingClientRect(); a.currentTime = (e.clientX - r.left) / r.width * (a.duration || A.len); now(); };
    $("lx-vol").oninput = function () { a.volume = Number(this.value); };
    $("lx-speed").onclick = function () { var sp = [1, 1.25, 1.5, 0.75]; rate = sp[(sp.indexOf(rate) + 1) % sp.length]; this.textContent = rate + "x"; a.playbackRate = rate; };
    now();
  }
  function elapsed() { if (pos >= items.length) return total; var e = cum[pos]; if (playing) e += Math.min(items[pos].base, (Date.now() - itemStart) / 1000 * (items[pos].pause !== undefined ? 1 : rate)); return e; }
  function tick() {
    var e = elapsed();
    $("lx-t").textContent = fmt(e); $("lx-fill").style.width = (100 * e / total) + "%";
    var it = items[Math.min(pos, items.length - 1)];
    if (it && it.label && playing) $("lx-now").textContent = it.label + ": " + fmt(it.base - (Date.now() - itemStart) / 1000);
    else if (playing) $("lx-now").textContent = data.parts[it.part].title;
  }
  function play() {
    if (!synth || !enVoices().length) { $("lx-now").innerHTML = '<span class="lx-msg">Your browser has no English voices for the recording. Please open this test in Google Chrome or on a phone.</span>'; return; }
    if (pos >= items.length) pos = 0;
    castVoices(); playing = true; $("lx-play").innerHTML = "&#10074;&#10074;"; $("lx-play").setAttribute("aria-label", "Pause");
    timer = setInterval(tick, 250); run();
  }
  function stop() { playing = false; clearInterval(timer); clearTimeout(runT); if (synth) synth.cancel(); $("lx-play").innerHTML = "&#9654;"; $("lx-play").setAttribute("aria-label", "Play"); }
  function pause() { stop(); tick(); $("lx-now").textContent = "Paused"; }
  var runT = null, token = 0;
  function run() {
    if (!playing) return;
    if (pos >= items.length) { stop(); $("lx-now").textContent = "The recording has finished. Check your answers, then press Check answers."; tick(); return; }
    var it = items[pos], my = ++token;
    if (it.part !== startedPart) { startedPart = it.part; show(it.part); }
    itemStart = Date.now();
    if (it.pause !== undefined) { runT = setTimeout(function () { if (my === token && playing) { pos++; run(); } }, it.pause * 1000); return; }
    var u = new SpeechSynthesisUtterance(it.text), c = cast[it.who] || cast.N;
    if (c && c.voice) { u.voice = c.voice; u.lang = c.voice.lang; } else u.lang = "en-GB";
    u.pitch = c ? c.pitch : 1; u.rate = (it.who === "N" ? 0.92 : 0.96) * rate; u.volume = vol;
    var done = false;
    u.onend = function () { if (done || my !== token || !playing) return; done = true; pos++; runT = setTimeout(run, 60); };
    u.onerror = function (e) { if (done || my !== token || !playing) return; done = true; if (e.error === "interrupted" || e.error === "canceled") return; pos++; runT = setTimeout(run, 60); };
    synth.speak(u);
  }

  /* ---------- marking ---------- */
  function isRight(n) {
    var q = Q[n], g = q.g;
    if (g.type === "pick2") { var c = (picks[g.id] || []).filter(function (x) { return g.a.indexOf(x) >= 0; }).length; return g.n.indexOf(Number(n)) < c; }
    var v = answers[n]; if (v === undefined) return false;
    if (g.type === "gap") return g.answers[n].some(function (a) { return norm(a) === norm(v); });
    if (g.type === "mc") { var it = g.items.filter(function (x) { return x.n === Number(n); })[0]; return Number(v) === it.a; }
    var m = g.items.filter(function (x) { return x.n === Number(n); })[0]; return String(v) === String(m.a);
  }
  function rightText(n) {
    var g = Q[n].g;
    if (g.type === "gap") return g.answers[n][0];
    if (g.type === "pick2") return g.a.map(function (k) { return LET[k]; }).join(" and ");
    var it = g.items.filter(function (x) { return x.n === Number(n); })[0];
    return g.type === "mc" ? LET[it.a] : it.a;
  }
  function yourText(n) {
    var g = Q[n].g;
    if (g.type === "pick2") { var p = picks[g.id] || []; return p.length ? p.map(function (k) { return LET[k]; }).join(", ") : ""; }
    var v = answers[n]; if (v === undefined) return "";
    return g.type === "mc" ? LET[Number(v)] : String(v);
  }
  function modal(html) { var m = document.createElement("div"); m.className = "lx-modal"; m.innerHTML = "<div>" + html + "</div>"; document.body.appendChild(m); return m; }
  function askFinish() {
    var left = 0; for (var n = 1; n <= 40; n++) if (Q[n] && !answered(n)) left++;
    if (!left) return finish();
    var m = modal("<h2>Finish the test?</h2><p>You have " + left + " unanswered question" + (left === 1 ? "" : "s") + ". In the real exam a blank answer scores zero, so it is worth guessing.</p>" +
      '<div class="lx-btns"><button type="button" class="pri" id="lx-yes">Finish and check</button><button type="button" id="lx-no">Go back</button></div>');
    $("lx-yes").onclick = function () { m.remove(); finish(); };
    $("lx-no").onclick = function () { m.remove(); };
  }
  var result = null;
  function finish() {
    document.body.setAttribute("data-finished", "");
    stop(); finished = true;
    var c = 0, rows = [];
    for (var n = 1; n <= 40; n++) { if (!Q[n]) continue; var ok = isRight(n); if (ok) c++; rows.push({ n: n, right: rightText(n), yours: yourText(n), ok: ok }); }
    result = { c: c, band: band(c), rows: rows };
    try {
      var all = JSON.parse(localStorage.getItem(STORE_KEY)) || {}, prev = all[cfg.id] || {};
      all[cfg.id] = { scaled: true, last: result.band, best: Math.max(prev.best || 0, result.band), tries: (prev.tries || 0) + 1, date: new Date().toISOString().slice(0, 10) };
      localStorage.setItem(STORE_KEY, JSON.stringify(all));
    } catch (e) {}
    [].forEach.call(document.querySelectorAll("#lx-parts input, #lx-parts select"), function (el) { el.disabled = true; });
    rows.forEach(function (r) { var el = $("lxq" + r.n); if (el) el.classList.add(r.ok ? "lx-ok" : "lx-no"); });
    navHtml(); showResults();
  }
  function showResults() {
    var r = result;
    var m = modal("<h2>Your result</h2>" + '<div class="lx-score"><div><span>Correct answers</span><b>' + r.c + ' / 40</b></div><div><span>Estimated band</span><b>' + b1(r.band) + "</b></div></div>" +
      '<p class="hint">The raw score is converted with the usual IELTS Listening table.</p>' +
      '<div class="lx-btns"><button type="button" class="pri" id="lx-close">Review my answers</button><button type="button" id="lx-again">Try again</button><a href="' + esc(cfg.back) + '">More tests</a></div>' +
      '<h3>Answer key</h3><table class="lx-key"><tr><th>#</th><th>Correct answer</th><th>Your answer</th><th></th></tr>' + r.rows.map(function (x) {
        return "<tr><td>" + x.n + "</td><td><b>" + esc(x.right) + "</b></td><td>" + (x.yours ? esc(x.yours) : '<span class="hint">no answer</span>') + '</td><td class="' + (x.ok ? "lx-ok" : "lx-no") + '">' + (x.ok ? "&#10003;" : "&#10007;") + "</td></tr>";
      }).join("") + "</table><h3>Transcripts</h3>" + data.parts.map(function (p) {
        var names = p.names || {};
        return '<details class="lx-tr"><summary><b>' + esc(p.title) + "</b></summary>" + p.script.map(function (l) { return "<p><b>" + esc(names[l[0]] || l[0]) + ":</b> " + esc(l[1]) + "</p>"; }).join("") + "</details>";
      }).join(""));
    $("lx-close").onclick = function () { m.remove(); };
    $("lx-again").onclick = function () { location.reload(); };
  }
})();
