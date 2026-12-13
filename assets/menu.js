/* NavoPrep header controls and full-screen menu, shared by every page
   except the test screens. Text follows <html lang>: en, ru or uz. */
(function () {
  "use strict";
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  if (["en", "ru", "uz"].indexOf(lang) < 0) lang = "en";
  try { if (!/\/(tests|blog)\/|account\.html/.test(location.pathname)) localStorage.setItem("navoprep:lang", lang); } catch (e) {}
  var T = {
    en: { menu: "Menu", close: "Close", home: "Home", blog: "Blog", progress: "My progress", about: "About",
      account: "Account", signin: "Sign in or create an account", signout: "Sign out", hello: "Signed in as",
      language: "Language", made: "Free practice for SAT, IELTS, CSCA and HSK. Made in Navoiy, Uzbekistan.", start: "Start a test", acc: "Account" },
    ru: { menu: "Меню", close: "Закрыть", home: "Главная", blog: "Блог", progress: "Мой прогресс", about: "О проекте",
      account: "Аккаунт", signin: "Войти или создать аккаунт", signout: "Выйти", hello: "Вы вошли как",
      language: "Язык", made: "Бесплатная подготовка к SAT, IELTS, CSCA и HSK. Сделано в Навои.", start: "Начать тест", acc: "Аккаунт" },
    uz: { menu: "Menyu", close: "Yopish", home: "Bosh sahifa", blog: "Blog", progress: "Natijalarim", about: "Loyiha haqida",
      account: "Akkaunt", signin: "Kirish yoki akkaunt ochish", signout: "Chiqish", hello: "Siz kirdingiz:",
      language: "Til", made: "SAT, IELTS, CSCA va HSK uchun bepul tayyorgarlik. Navoiyda yaratilgan.", start: "Testni boshlash", acc: "Akkaunt" }
  }[lang];

  var TRANSLATED = ["index.html", "sat-practice-tests.html", "ielts-practice-tests.html", "ielts-writing-practice.html",
    "ielts-speaking-practice.html", "csca-practice-tests.html", "hsk-practice-tests.html", "about.html"];
  var pre = lang === "en" ? "/" : "/" + lang + "/";
  var path = location.pathname.replace(/^\/(ru|uz)\//, "/");
  var file = path.split("/").pop() || "index.html";
  if (path.split("/").length > 2) file = null; /* tests/, blog/ */

  function langHref(l) {
    var p = l === "en" ? "/" : "/" + l + "/";
    return file && TRANSLATED.indexOf(file) >= 0 ? p + (file === "index.html" ? "" : file) : p;
  }

  var items = [
    [T.home, pre], ["SAT", pre + "sat-practice-tests.html"], ["IELTS", pre + "ielts-practice-tests.html"],
    ["Writing", pre + "ielts-writing-practice.html"], ["Speaking", pre + "ielts-speaking-practice.html"],
    ["CSCA", pre + "csca-practice-tests.html"], ["HSK", pre + "hsk-practice-tests.html"],
    [T.blog, "/blog/"], [T.progress, "/account.html#progress"], [T.about, pre + "about.html"]
  ];

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  var userIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"></path></svg>';

  /* header controls */
  var header = document.querySelector("header");
  if (!header) return;
  var ctrl = el("div", { "class": "nv-ctrl" });
  var acc = el("a", { "class": "nv-acc", href: "/account.html", "aria-label": T.acc, title: T.acc }, userIcon + '<span class="nv-ini"></span>');
  var btn = el("button", { "class": "nv-btn", type: "button", "aria-expanded": "false", "aria-controls": "nv-menu" },
    '<span class="nv-word">' + T.menu + '</span><span class="nv-burger" aria-hidden="true"></span>');
  btn.setAttribute("aria-label", T.menu);
  ctrl.appendChild(acc); ctrl.appendChild(btn);

  var homeRight = header.querySelector("nav > div:last-child");
  var homeLinks = header.querySelector("nav > div:nth-child(2)");
  var siteWrap = header.querySelector(".wrap");
  if (homeRight && homeLinks) {
    homeLinks.classList.add("nv-hide-sm");
    Array.prototype.forEach.call(homeRight.children, function (c) { c.classList.add("nv-hide-sm"); });
    homeRight.appendChild(ctrl);
  } else if (siteWrap) {
    var nav = siteWrap.querySelector(".nav");
    if (nav) nav.classList.add("nv-hide-sm");
    siteWrap.appendChild(ctrl);
  } else {
    header.appendChild(ctrl);
  }

  /* full-screen menu */
  var here = location.pathname.replace(/index\.html$/, "");
  var list = items.map(function (it, i) {
    var cur = (it[1].replace(/index\.html$/, "") === here) ? ' aria-current="page"' : "";
    return '<li><a href="' + it[1] + '" style="--i:' + i + '"' + cur + ">" + it[0] + "</a></li>";
  }).join("");
  var langs = ["en", "ru", "uz"].map(function (l) {
    return '<a href="' + langHref(l) + '" hreflang="' + l + '"' + (l === lang ? ' aria-current="true"' : "") + ">" + { en: "English", ru: "Русский", uz: "O‘zbekcha" }[l] + "</a>";
  }).join("");
  var menu = el("div", { id: "nv-menu", "class": "nv-menu", role: "dialog", "aria-modal": "true", "aria-label": T.menu },
    "<nav><ol>" + list + "</ol></nav>" +
    '<div class="nv-side">' +
      '<div><h4>' + T.account + '</h4><p class="nv-who"><a href="/account.html">' + T.signin + "</a></p></div>" +
      "<div><h4>" + T.language + '</h4><div class="nv-langs">' + langs + "</div></div>" +
      "<div><p>" + T.made + "</p></div>" +
      '<a class="nv-cta" href="/tests/sat-full-1.html">' + T.start + "</a>" +
    "</div>");
  var close = el("button", { "class": "nv-btn nv-close", type: "button", "aria-label": T.close },
    '<span class="nv-word">' + T.close + '</span><span class="nv-burger" aria-hidden="true"></span>');
  close.style.color = "#fff";
  menu.appendChild(close);
  document.body.appendChild(menu);

  function setOpen(open) {
    document.documentElement.classList.toggle("nv-open", open);
    document.body.classList.toggle("nv-lock", open);
    btn.setAttribute("aria-expanded", String(open));
    if (window.__lenis) { open ? window.__lenis.stop() : window.__lenis.start(); }
    if (open) setTimeout(function () { var f = menu.querySelector("ol a"); if (f) f.focus({ preventScroll: true }); }, 400);
    else btn.focus({ preventScroll: true });
  }
  btn.addEventListener("click", function () { setOpen(true); });
  close.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.documentElement.classList.contains("nv-open")) setOpen(false); });
  menu.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a && a.getAttribute("href").indexOf("#") < 0) setOpen(false); });

  /* signed-in state (auth.js fires this event) */
  function show(user) {
    var who = menu.querySelector(".nv-who");
    if (user) {
      var name = user.displayName || user.email || "";
      acc.classList.add("in");
      acc.querySelector(".nv-ini").textContent = (name.trim()[0] || "N").toUpperCase();
      who.innerHTML = T.hello + ' <a href="/account.html">' + name.replace(/[<>&"]/g, "") + '</a><br><a href="#" data-signout>' + T.signout + "</a>";
    } else {
      acc.classList.remove("in");
      who.innerHTML = '<a href="/account.html">' + T.signin + "</a>";
    }
  }
  window.addEventListener("navo-auth", function (e) { show(e.detail); });
  if (window.NavoAuth && window.NavoAuth.user !== undefined) show(window.NavoAuth.user);
  menu.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-signout")) { e.preventDefault(); if (window.NavoAuth) window.NavoAuth.signOut(); }
  });
})();
