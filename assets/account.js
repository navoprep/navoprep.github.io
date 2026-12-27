/* NavoPrep account page: sign in, create account, Google, password reset, progress. */
(function () {
  "use strict";
  var d = document;
  var lang = "en";
  try { lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("navoprep:lang") || "en"; } catch (e) {}
  if (["en", "ru", "uz"].indexOf(lang) < 0) lang = "en";
  var T = {
    en: {},
    ru: { loading: "Аккаунт", checking: "Проверяем аккаунт...", h1: "Аккаунт NavoPrep", lead: "Все тесты бесплатные. Войдите или создайте аккаунт, чтобы их проходить, и ваши результаты сохранятся на всех устройствах.",
      tabIn: "Вход", tabUp: "Регистрация", google: "Войти через Google", or: "или по email", name: "Ваше имя", email: "Email", pass: "Пароль", passHint: "Не меньше 6 символов.",
      submitIn: "Войти", submitUp: "Создать аккаунт", forgot: "Забыли пароль?", privacy: "NavoPrep хранит ваше имя, email и результаты тестов, чтобы показывать ваш прогресс. Мы никому их не передаём и не продаём. Вход работает через Google Firebase.",
      signedAs: "Вы вошли как", continue: "К тестам", signout: "Выйти", progress: "Мой прогресс", history: "История тестов", hello: "Привет",
      empty: "Вы ещё не прошли ни одного теста. Начните с любого, и результат появится здесь.", best: "Лучший", tries: "попыток", test: "Тест", score: "Результат", date: "Дата",
      synced: "Синхронизировано с аккаунтом", needEmail: "Введите email, и мы отправим ссылку для сброса пароля.", resetSent: "Письмо со ссылкой отправлено. Проверьте почту и папку «Спам».",
      e: { "auth/invalid-email": "Неверный формат email.", "auth/missing-password": "Введите пароль.", "auth/weak-password": "Пароль должен быть не короче 6 символов.",
        "auth/email-already-in-use": "Этот email уже зарегистрирован. Перейдите на вкладку «Вход».", "auth/invalid-credential": "Неверный email или пароль.",
        "auth/user-not-found": "Аккаунт с таким email не найден.", "auth/wrong-password": "Неверный пароль.", "auth/too-many-requests": "Слишком много попыток. Подождите немного и попробуйте снова.",
        "auth/popup-closed-by-user": "Окно Google было закрыто до входа.", "auth/network-request-failed": "Нет связи с сервером. Проверьте интернет.", other: "Не получилось. Попробуйте ещё раз." } },
    uz: { loading: "Akkaunt", checking: "Akkaunt tekshirilmoqda...", h1: "NavoPrep akkaunti", lead: "Barcha testlar bepul. Ularni ishlash uchun kiring yoki akkaunt oching, natijalaringiz esa barcha qurilmalarda saqlanadi.",
      tabIn: "Kirish", tabUp: "Ro‘yxatdan o‘tish", google: "Google orqali kirish", or: "yoki email orqali", name: "Ismingiz", email: "Email", pass: "Parol", passHint: "Kamida 6 ta belgi.",
      submitIn: "Kirish", submitUp: "Akkaunt ochish", forgot: "Parolni unutdingizmi?", privacy: "NavoPrep natijalaringizni ko‘rsatish uchun ismingiz, emailingiz va test natijalaringizni saqlaydi. Ular hech kimga berilmaydi va sotilmaydi. Kirish Google Firebase orqali ishlaydi.",
      signedAs: "Siz kirdingiz:", continue: "Testlarga o‘tish", signout: "Chiqish", progress: "Natijalarim", history: "Testlar tarixi", hello: "Salom",
      empty: "Hali birorta test ishlamadingiz. Istalganidan boshlang, natija shu yerda chiqadi.", best: "Eng yaxshi", tries: "urinish", test: "Test", score: "Natija", date: "Sana",
      synced: "Akkaunt bilan sinxronlandi", needEmail: "Emailingizni kiriting, parolni tiklash havolasini yuboramiz.", resetSent: "Havola yuborildi. Pochtangizni va «Spam» papkasini tekshiring.",
      e: { "auth/invalid-email": "Email noto‘g‘ri yozilgan.", "auth/missing-password": "Parolni kiriting.", "auth/weak-password": "Parol kamida 6 ta belgidan iborat bo‘lsin.",
        "auth/email-already-in-use": "Bu email allaqachon ro‘yxatdan o‘tgan. «Kirish» bo‘limiga o‘ting.", "auth/invalid-credential": "Email yoki parol noto‘g‘ri.",
        "auth/user-not-found": "Bunday email bilan akkaunt topilmadi.", "auth/wrong-password": "Parol noto‘g‘ri.", "auth/too-many-requests": "Urinishlar juda ko‘p. Biroz kutib, qayta urinib ko‘ring.",
        "auth/popup-closed-by-user": "Google oynasi kirishdan oldin yopildi.", "auth/network-request-failed": "Serverga ulanib bo‘lmadi. Internetni tekshiring.", other: "Bo‘lmadi. Qayta urinib ko‘ring." } }
  };
  var EN = { hello: "Hello", empty: "You have not taken any tests yet. Start with any of them and your result will show up here.", best: "Best", tries: "tries", test: "Test", score: "Score", date: "Date",
    synced: "Synced with your account", needEmail: "Type your email and we will send you a link to reset your password.", resetSent: "We sent you a link. Check your inbox and the spam folder.",
    submitIn: "Sign in", submitUp: "Create account",
    e: { "auth/invalid-email": "That email address does not look right.", "auth/missing-password": "Type your password.", "auth/weak-password": "The password needs at least 6 characters.",
      "auth/email-already-in-use": "This email already has an account. Use the Sign in tab.", "auth/invalid-credential": "Wrong email or password.",
      "auth/user-not-found": "There is no account with this email.", "auth/wrong-password": "Wrong password.", "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
      "auth/popup-closed-by-user": "The Google window was closed before you signed in.", "auth/network-request-failed": "Could not reach the server. Check your internet connection.", other: "That did not work. Please try again." } };
  var L = lang === "en" ? EN : T[lang];
  function t(k) { return L[k] || EN[k] || ""; }
  if (lang !== "en") {
    d.documentElement.lang = lang;
    d.querySelectorAll("[data-t]").forEach(function (el) { var v = T[lang][el.getAttribute("data-t")]; if (v) el.textContent = v; });
  }

  var $ = function (id) { return d.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var next = params.get("next");
  if (!next || next.charAt(0) !== "/" || next.charAt(1) === "/") next = null;
  if (next) $("acc-next").href = next;

  var mode = "in";
  function setMode(m) {
    mode = m;
    d.querySelectorAll("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-tab") === m)); });
    $("f-name").hidden = m !== "up";
    $("pass-hint").hidden = m !== "up";
    $("acc-forgot").hidden = m === "up";
    $("acc-pass").setAttribute("autocomplete", m === "up" ? "new-password" : "current-password");
    $("acc-submit").textContent = t(m === "up" ? "submitUp" : "submitIn");
    msg("");
  }
  d.querySelectorAll("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-tab")); }); });
  if (params.get("mode") === "up") setMode("up");

  function msg(text, ok) { var m = $("acc-msg"); m.textContent = text; m.className = "acc-msg" + (text ? (ok ? " ok" : " err") : ""); }
  function fail(e) { console.warn(e); msg((L.e && L.e[e && e.code]) || EN.e[e && e.code] || (L.e || EN.e).other); busy(false); }
  function busy(on) { $("acc-submit").disabled = on; $("acc-google").disabled = on; }
  function api() { return window.NavoAuth && window.NavoAuth.ready ? window.NavoAuth : null; }

  $("acc-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var a = api(); if (!a) return msg(EN.e["auth/network-request-failed"]);
    var email = $("acc-email").value.trim(), pass = $("acc-pass").value, name = $("acc-name").value.trim();
    busy(true); msg("");
    (mode === "up" ? a.signUp(name, email, pass) : a.signIn(email, pass)).catch(fail);
  });
  $("acc-google").addEventListener("click", function () {
    var a = api(); if (!a) return msg(EN.e["auth/network-request-failed"]);
    busy(true); msg("");
    a.google().catch(fail);
  });
  /* Browsers inside Telegram, Instagram or TikTok: Google refuses to sign people in there */
  var ua = navigator.userAgent, android = /Android/.test(ua);
  if (/; wv\)|FBAN|FBAV|Instagram|musical_ly|BytedanceWebview|TikTok|Telegram/i.test(ua) || window.TelegramWebview || window.TelegramWebviewProxy) {
    var W = {
      en: ["Google sign-in does not work inside this app. Use email below, or open the site in your browser.", "Open in Chrome", "Tap the menu (⋯) at the top and choose “Open in browser”."],
      ru: ["Внутри этого приложения вход через Google не работает. Войдите по email ниже или откройте сайт в обычном браузере.", "Открыть в Chrome", "Нажмите меню (⋯) вверху и выберите «Открыть в браузере»."],
      uz: ["Bu ilova ichida Google orqali kirish ishlamaydi. Quyida email bilan kiring yoki saytni oddiy brauzerda oching.", "Chrome’da ochish", "Yuqoridagi menyuni (⋯) bosib, “Brauzerda ochish”ni tanlang."]
    }[lang];
    var note = d.createElement("p");
    note.className = "acc-hint"; note.id = "acc-inapp";
    note.textContent = W[0] + " " + (android ? "" : W[2]);
    if (android) {
      var go = d.createElement("a");
      go.href = "intent://" + location.host + location.pathname + location.search + "#Intent;scheme=https;package=com.android.chrome;end";
      go.textContent = W[1]; note.appendChild(go);
    }
    $("acc-google").insertAdjacentElement("afterend", note);
  }
  $("acc-forgot").addEventListener("click", function () {
    var a = api(), email = $("acc-email").value.trim();
    if (!email) { msg(t("needEmail")); $("acc-email").focus(); return; }
    if (!a) return;
    a.reset(email).then(function () { msg(t("resetSent"), true); }, fail);
  });
  $("acc-out-btn").addEventListener("click", function () { var a = api(); if (a) a.signOut(); });

  /* progress */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function name(id) {
    var m;
    if ((m = id.match(/^sat-full-(\d+)$/))) return "SAT full test " + m[1];
    if ((m = id.match(/^sat-qb-(.+)-(easy|medium|hard)$/))) return "SAT bank: " + m[1].replace(/-/g, " ") + ", " + m[2];
    if ((m = id.match(/^sat-math-(\d+)$/))) return "SAT Math " + m[1];
    if ((m = id.match(/^sat-rw-(\d+)$/))) return "SAT Reading and Writing " + m[1];
    if ((m = id.match(/^ielts-full-(\d+)$/))) return "IELTS full test " + m[1];
    if ((m = id.match(/^ielts-reading-full-(\d+)$/))) return "IELTS Reading test " + m[1];
    if ((m = id.match(/^ielts-reading-(\d+)$/))) return "IELTS Reading " + m[1];
    if ((m = id.match(/^ielts-listening-(\d+)$/))) return "IELTS Listening test " + m[1];
    if ((m = id.match(/^csca-(physics|chemistry)-(\d+)(-zh)?$/))) return "CSCA " + (m[1] === "physics" ? "Physics " : "Chemistry ") + m[2] + (m[3] ? " (中文)" : "");
    if ((m = id.match(/^csca-stem-chinese-(\d+)$/))) return "CSCA STEM Chinese " + m[1];
    if ((m = id.match(/^csca-math-(\d+)-zh$/))) return "CSCA Math " + m[1] + " (中文)";
    if ((m = id.match(/^csca-math-(\d+)$/))) return "CSCA Math " + m[1];
    if ((m = id.match(/^hsk4-mock-(\d+)$/))) return "HSK 4 mock " + m[1];
    return id;
  }
  function link(id) {
    var q = id.match(/^sat-qb-(.+)-(easy|medium|hard)$/);
    if (q) return "/tests/sat-question-bank.html?topic=" + q[1] + "&level=" + q[2];
    return /^[a-z0-9-]+$/.test(id) ? "/tests/" + id + ".html" : "#";
  }
  function fmt(score, total, scaled) {
    if (score == null) return "-";
    if (scaled) return /^ielts/.test(String(scaled)) ? "Band " + score : String(score);
    return total ? score + " / " + total : String(score);
  }
  function scoreOf(id, v, total, scaled) {
    if (scaled && /^ielts/.test(id)) return "Band " + v;
    return fmt(v, total, scaled);
  }
  function tries(n) {
    if (lang === "ru") return n % 10 === 1 && n % 100 !== 11 ? "попытка" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "попытки" : "попыток";
    return lang === "en" && n === 1 ? "try" : t("tries");
  }
  function render() {
    var res = {}, hist = [];
    try { res = JSON.parse(localStorage.getItem("navoprep:results")) || {}; hist = JSON.parse(localStorage.getItem("navoprep:history")) || []; } catch (e) {}
    var ids = Object.keys(res).sort(function (a, b) { return (res[b].date || "").localeCompare(res[a].date || ""); });
    $("prog-best").innerHTML = ids.length ? ids.map(function (id) {
      var r = res[id];
      return '<a class="prog-card" href="' + link(id) + '"><span>' + esc(name(id)) + "</span><b>" + esc(scoreOf(id, r.best, r.total, r.scaled)) + "</b><span>" +
        t("best") + " &middot; " + (r.tries || 1) + " " + tries(r.tries || 1) + (r.date ? " &middot; " + esc(r.date) : "") + "</span></a>";
    }).join("") : '<p class="prog-empty">' + t("empty") + "</p>";
    $("prog-hist").innerHTML = hist.length ? '<table class="prog-table"><thead><tr><th>' + t("test") + "</th><th>" + t("score") + "</th><th>" + t("date") + "</th></tr></thead><tbody>" +
      hist.slice(0, 100).map(function (h) {
        var dt = new Date(h.t);
        return '<tr><td><a href="' + link(h.id) + '">' + esc(name(h.id)) + "</a></td><td>" + esc(scoreOf(h.id, h.score, h.total, h.scaled)) + "</td><td>" +
          dt.toLocaleDateString(lang === "en" ? "en-GB" : lang) + " " + dt.toLocaleTimeString(lang === "en" ? "en-GB" : lang, { hour: "2-digit", minute: "2-digit" }) + "</td></tr>";
      }).join("") + "</tbody></table>" : '<p class="prog-empty">' + t("empty") + "</p>";
  }
  window.addEventListener("navo-sync", function () { render(); $("sync-state").textContent = t("synced"); });

  var first = true;
  window.addEventListener("navo-auth", function (e) {
    var u = e.detail;
    $("acc-loading").hidden = true;
    $("acc-out").hidden = !!u;
    $("acc-in").hidden = !u;
    busy(false);
    if (u) {
      $("acc-hello").textContent = t("hello") + (u.displayName ? ", " + u.displayName.split(" ")[0] : "");
      $("acc-email-shown").textContent = u.email || "";
      render();
      if (next && !first) { location.href = next; return; }
      if (next && first) { location.replace(next); return; }
      if (location.hash === "#progress") setTimeout(function () { var p = $("progress"); if (p) p.scrollIntoView(); }, 50);
    }
    first = false;
  });
  var y = $("year"); if (y) y.textContent = new Date().getFullYear();
})();
