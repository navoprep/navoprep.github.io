/* NavoPrep site loader: header menu, accounts, result history and the
   sign-in gate on test pages. Include once per page (app.js does it for
   pages that load app.js). */
(function () {
  "use strict";
  if (window.__navoSite) return;
  window.__navoSite = true;
  var d = document, html = d.documentElement;
  try { if (localStorage.getItem("navoprep:theme") === "dark") html.classList.add("dark"); } catch (e) {}
  var V = "8";
  var lang = (html.lang || "en").slice(0, 2);
  var isTest = /\/tests\//.test(location.pathname);
  /* tests are written in the exam language; the sign-in window follows the language the visitor chose */
  if (isTest) { try { var saved = localStorage.getItem("navoprep:lang"); if (saved === "ru" || saved === "uz") lang = saved; } catch (e) {} }

  function css(href) { var l = d.createElement("link"); l.rel = "stylesheet"; l.href = href; d.head.appendChild(l); }
  function js(src, module) { var s = d.createElement("script"); s.src = src; if (module) s.type = "module"; else s.defer = true; d.head.appendChild(s); return s; }

  css("/assets/menu.css?v=" + V);
  js("/assets/menu.js?v=" + V);
  var authScript = js("/assets/auth.js?v=" + V, true);

  /* every saved result also goes into a dated history list */
  var RES = "navoprep:results", HIST = "navoprep:history";
  try {
    var ls = window.localStorage, proto = Storage.prototype, orig = proto.setItem;
    var raw = window.__navoRawSet = function (k, v) { return orig.call(ls, k, v); };
    proto.setItem = function (k, v) {
      if (this !== ls) return orig.call(this, k, v);
      if (k === RES) {
        try {
          var before = JSON.parse(ls.getItem(RES)) || {}, after = JSON.parse(v) || {}, hist = JSON.parse(ls.getItem(HIST)) || [];
          var changed = false;
          Object.keys(after).forEach(function (id) {
            var a = after[id], b = before[id];
            if (a && (!b || (a.tries || 0) > (b.tries || 0))) {
              hist.unshift({ id: id, score: a.last, total: a.total || null, scaled: !!a.scaled, t: Date.now() });
              changed = true;
            }
          });
          if (changed) raw(HIST, JSON.stringify(hist.slice(0, 300)));
          raw(k, v);
          if (changed) setTimeout(function () { window.dispatchEvent(new CustomEvent("navo-result")); }, 0);
          return;
        } catch (e) { /* fall through */ }
      }
      return raw(k, v);
    };
  } catch (e) { /* storage blocked */ }

  if (!isTest) return;
  js("/assets/certbtn.js?v=" + V);

  /* tests need an account */
  var T = {
    en: { wait: "Checking your account...", title: "Sign in to take this test", text: "Tests on NavoPrep are free, but you need an account. It takes a minute, and your scores are saved to it so you can see them on any device.", go: "Sign in or create an account", fail: "Could not reach the sign-in service. Check your internet connection and reload the page.", retry: "Reload" },
    ru: { wait: "Проверяем аккаунт...", title: "Войдите, чтобы пройти тест", text: "Тесты на NavoPrep бесплатные, но нужен аккаунт. Это займёт минуту, а результаты сохранятся в нём и будут видны на любом устройстве.", go: "Войти или создать аккаунт", fail: "Не удалось связаться с сервисом входа. Проверьте интернет и обновите страницу.", retry: "Обновить" },
    uz: { wait: "Akkaunt tekshirilmoqda...", title: "Testni ishlash uchun kiring", text: "NavoPrep testlari bepul, lekin akkaunt kerak. Bu bir daqiqa oladi, natijalaringiz esa unda saqlanadi va istalgan qurilmada ko‘rinadi.", go: "Kirish yoki akkaunt ochish", fail: "Kirish xizmatiga ulanib bo‘lmadi. Internetni tekshirib, sahifani yangilang.", retry: "Yangilash" }
  };
  T = T[lang] || T.en;
  var mini = /\/sat-/.test(location.pathname) ? ["sat-mini", "SAT"] : /\/csca-math/.test(location.pathname) ? ["csca-math-mini", "CSCA Math"] : /\/ielts-/.test(location.pathname) ? ["not-given", "IELTS"] : null;
  T.alt = !mini ? "" : '<p class="nv-gate-alt">' + (lang === "ru" ? 'Без аккаунта: <a href="/ru/' + mini[0] + '.html">мини-тест на 8 вопросов</a>'
    : lang === "uz" ? 'Akkauntsiz: <a href="/uz/' + mini[0] + '.html">8 savollik mini-test</a>'
    : 'No account yet? Try 8 ' + mini[1] + ' questions, explained <a href="/ru/' + mini[0] + '.html" lang="ru">на русском</a> or <a href="/uz/' + mini[0] + '.html" lang="uz">o‘zbekcha</a>') + "</p>";

  html.classList.add("nv-gated");
  var gate = d.createElement("div");
  gate.className = "nv-gate";
  gate.setAttribute("role", "dialog");
  gate.setAttribute("aria-modal", "true");
  gate.innerHTML = '<div class="nv-gate-card"><p class="nv-gate-wait">' + T.wait + "</p></div>";
  function mount() { d.body.appendChild(gate); var m = d.querySelector("main"); if (m) m.setAttribute("inert", ""); }
  if (d.body) mount(); else d.addEventListener("DOMContentLoaded", mount);

  var next = encodeURIComponent(location.pathname + location.search);
  function locked() {
    gate.innerHTML = '<div class="nv-gate-card"><h2>' + T.title + "</h2><p>" + T.text + '</p><a class="nv-gate-btn" href="/account.html?next=' + next + '">' + T.go + "</a>" + T.alt + "</div>";
  }
  function open() {
    html.classList.remove("nv-gated");
    if (gate.parentNode) gate.parentNode.removeChild(gate);
    var m = d.querySelector("main"); if (m) m.removeAttribute("inert");
  }
  var decided = false;
  window.addEventListener("navo-auth", function (e) {
    decided = true;
    if (e.detail) open(); else { if (!gate.parentNode) mount(); html.classList.add("nv-gated"); locked(); }
  });
  function failed() {
    if (decided) return;
    gate.innerHTML = '<div class="nv-gate-card"><h2>' + T.title + "</h2><p>" + T.fail + '</p><a class="nv-gate-btn" href="">' + T.retry + "</a></div>";
  }
  authScript.addEventListener("error", failed);
  setTimeout(failed, 12000);
})();
