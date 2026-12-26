/* NavoPrep home page motion: intro curtain, hero line reveal, scroll reveals,
   counters, running strip, card light, custom cursor and smooth scrolling.
   Text stays in the HTML, so search engines see the same page as before. */
/* header menu and accounts */
(function(){if(window.__navoSite)return;var s=document.createElement("script");s.src="/assets/site.js?v=8";document.head.appendChild(s);})();
(function () {
  "use strict";
  window.NavoMotion = true;
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var hero = document.getElementById("top");

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- hero ---------- */
  function splitLines(h) {
    var i = 0;
    var parts = [];
    Array.prototype.slice.call(h.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { parts.push(document.createTextNode(" ")); return; }
          var line = el("span", "mo-line"); var inner = el("span"); inner.textContent = w;
          inner.style.setProperty("--i", i++); line.appendChild(inner); parts.push(line);
        });
      } else {
        var line2 = el("span", "mo-line"); var inner2 = el("span");
        inner2.appendChild(node.cloneNode(true)); inner2.style.setProperty("--i", i++);
        line2.appendChild(inner2); parts.push(line2);
      }
    });
    h.setAttribute("aria-label", h.textContent);
    h.textContent = "";
    parts.forEach(function (p) { h.appendChild(p); });
    $$(".mo-line", h).forEach(function (l) { l.setAttribute("aria-hidden", "true"); });
  }

  if (hero) {
    var h1 = $("h1", hero);
    if (h1) splitLines(h1);
    var copy = h1 ? h1.parentNode : null;
    if (copy) {
      var d = 450;
      $$(":scope > *", copy).forEach(function (c) {
        if (c === h1) return;
        c.classList.add("mo-rise"); c.style.setProperty("--d", d); d += 120;
      });
    }
    var glow = el("div", "mo-kb");
    glow.setAttribute("aria-hidden", "true");
    glow.style.cssText = "position:absolute;inset:-10%;pointer-events:none;background:radial-gradient(ellipse 45% 40% at 72% 58%, rgba(255,240,204,0.06), rgba(0,0,0,0) 70%)";
    hero.insertBefore(glow, hero.firstChild);
    var visual = $('[aria-hidden="true"][style*="flex: 1 1 440px"]', hero);
    if (visual) {
      visual.classList.add("mo-rise"); visual.style.setProperty("--d", 700);
      var card = $('[style*="perspective"]', visual);
      if (card) card.classList.add("mo-float");
      var checked = $$("span", visual).filter(function (s) { return s.textContent.trim() === "Checked"; })[0];
      if (checked) checked.insertBefore(el("i", "mo-ping"), checked.firstChild);
    }
    var note = hero.lastElementChild;
    if (note && note.tagName === "P") { note.classList.add("mo-rise"); note.style.setProperty("--d", 1000); }
  }

  /* ---------- section labels and running strip ---------- */
  function eyebrow(section, num, label, left) {
    if (!section) return;
    var h2 = $("h2", section); if (!h2) return;
    var e = el("p", "mo-eyebrow" + (left ? " left" : ""), "<b>" + num + "</b><i></i>" + label);
    e.setAttribute("aria-hidden", "true");
    e.setAttribute("data-reveal", "fade");
    h2.parentNode.insertBefore(e, h2);
  }
  eyebrow(document.getElementById("tests"), "01", "Practice tests");
  eyebrow(document.getElementById("china"), "02", "Study in China");
  eyebrow(document.getElementById("faq"), "03", "Questions", true);
  var cta = $$("section").filter(function (s) { return /first test/i.test(s.textContent) && $("h2", s); })[0];
  eyebrow(cta, "04", "Start today");

  var china = document.getElementById("china");
  if (china) {
    var words = ["SAT", "IELTS", "<em>CSCA</em>", "HSK", "Desmos built in", "<em>AI Writing check</em>", "Speaking feedback", "<em>Free</em>", "Your progress saved"];
    var row = words.map(function (w) { return w + "<i></i>"; }).join("");
    var strip = el("div", "mo-marquee", '<div class="mo-track"><span>' + row + "</span><span>" + row + "</span></div>");
    strip.setAttribute("aria-hidden", "true");
    china.parentNode.insertBefore(strip, china);
    china.style.paddingTop = "140px";
  }

  /* ---------- reveal targets ---------- */
  function mark(list, kind, step, start) {
    list.forEach(function (n, k) {
      if (!n || n.hasAttribute("data-reveal")) return;
      n.setAttribute("data-reveal", kind || "");
      n.style.setProperty("--d", (start || 0) + k * (step || 0));
    });
  }
  ["tests", "china"].forEach(function (id) {
    var s = document.getElementById(id); if (!s) return;
    mark([$("h2", s)], "", 0, 0);
    mark([$("h2 + p", s)], "", 0, 120);
    var cards = $$("article", s);
    mark(cards, "scale", 130, 100);
    cards.forEach(function (c) { c.classList.add("mo-card"); });
  });
  var stats = $$("section").filter(function (s) { return /400 to 1600/.test(s.textContent) && !s.id; })[0];
  if (stats) mark($$(":scope > div > div", stats), "", 140, 0);
  var faq = document.getElementById("faq");
  if (faq) {
    mark($$(":scope > div:first-child > *", faq).filter(function (n) { return !n.classList.contains("mo-eyebrow"); }), "", 120, 0);
    mark($$("details", faq), "", 90, 150);
  }
  if (cta) mark($$(":scope > div:last-child > *", cta).filter(function (n) { return !n.classList.contains("mo-eyebrow"); }), "", 120, 0);
  var foot = $("footer");
  if (foot) mark($$(":scope > div", foot), "fade", 150, 0);

  $$('#start a, header a[href^="tests/"], section a[style*="inline-flex"]').forEach(function (a) { a.classList.add("mo-btn"); });

  /* ---------- counters ---------- */
  var counters = [];
  if (stats) {
    $$(":scope > div > div > div:first-child", stats).forEach(function (box) {
      box.innerHTML = box.textContent.replace(/\d+/g, function (n) { return '<span data-to="' + n + '">' + n + "</span>"; });
      box.setAttribute("aria-label", box.textContent);
      counters.push(box);
    });
  }
  function count(box) {
    var nums = $$("[data-to]", box);
    var t0 = performance.now(), dur = 1600;
    function step(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      nums.forEach(function (n) { n.textContent = Math.round(+n.getAttribute("data-to") * e); });
      if (p < 1) requestAnimationFrame(step);
    }
    nums.forEach(function (n) { n.textContent = "0"; });
    requestAnimationFrame(step);
  }

  /* ---------- observers ---------- */
  var targets = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (t) { io.observe(t); });
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { count(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  } else {
    targets.forEach(function (t) { t.classList.add("in"); });
  }

  /* ---------- card light that follows the pointer ---------- */
  if (finePointer && !reduce) {
    $$(".mo-card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--mx", (e.clientX - r.left) + "px");
        c.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- custom cursor ---------- */
  if (finePointer && !reduce) {
    var ring = el("div", "mo-cursor hide"), dot = el("div", "mo-cursor-dot hide");
    document.body.appendChild(ring); document.body.appendChild(dot);
    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX; my = e.clientY;
      ring.classList.remove("hide"); dot.classList.remove("hide");
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      var hot = e.target.closest && e.target.closest("a, button, summary, input, select, textarea");
      ring.classList.toggle("hot", !!hot);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { ring.classList.add("hide"); dot.classList.add("hide"); });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- scroll progress ---------- */
  var bar = el("div", "mo-progress"); bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
  }
  window.addEventListener("scroll", progress, { passive: true });
  progress();

  /* ---------- smooth scrolling (Lenis), loaded only for mouse users ---------- */
  if (!reduce && finePointer) {
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js";
    s.async = true;
    s.onload = function () {
      if (!window.Lenis) return;
      var lenis = window.__lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
      $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var id = a.getAttribute("href");
          var target = id === "#top" ? 0 : document.querySelector(id);
          if (target === null) return;
          e.preventDefault();
          lenis.scrollTo(target, { offset: -72 });
        });
      });
    };
    document.head.appendChild(s);
  }

  /* ---------- intro curtain, then start ---------- */
  function go() { requestAnimationFrame(function () { root.classList.add("mo-go"); }); }
  var pre = $(".mo-pre");
  if (pre && root.classList.contains("mo-intro") && !reduce) {
    try { sessionStorage.setItem("mo_seen", "1"); } catch (e) {}
    setTimeout(function () { pre.classList.add("out"); go(); }, 850);
    setTimeout(function () { pre.parentNode && pre.parentNode.removeChild(pre); root.classList.remove("mo-intro"); }, 1700);
  } else {
    if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
    root.classList.remove("mo-intro");
    go();
  }
})();
