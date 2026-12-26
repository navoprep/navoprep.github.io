/* NavoPrep header: account icon next to the normal links.
   Shows the first letter of the name after sign-in. */
(function () {
  "use strict";
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  if (["en", "ru", "uz"].indexOf(lang) < 0) lang = "en";
  try { if (!/\/(tests|blog)\/|account\.html/.test(location.pathname)) localStorage.setItem("navoprep:lang", lang); } catch (e) {}
  var label = { en: "Account", ru: "Аккаунт", uz: "Akkaunt" }[lang];

  var header = document.querySelector("header");
  if (!header) return;
  var acc = document.createElement("a");
  acc.className = "nv-acc";
  acc.href = "/account.html";
  acc.setAttribute("aria-label", label);
  acc.title = label;
  acc.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"></path></svg><span class="nv-ini"></span>';

  var homeRight = header.querySelector("nav > div:last-child");
  var siteWrap = header.querySelector(".wrap");
  if (homeRight && header.querySelector("nav > div:nth-child(2)")) homeRight.appendChild(acc);
  else if (siteWrap) siteWrap.appendChild(acc);
  else header.appendChild(acc);

  /* Telegram channel: a button next to the account icon on every page */
  var tgText = { en: "Join our Telegram channel", ru: "Наш канал в Telegram", uz: "Telegram kanalimiz" }[lang];
  var tg = document.createElement("a");
  tg.className = "nv-tg";
  tg.href = "https://t.me/navoprep";
  tg.target = "_blank";
  tg.rel = "noopener";
  tg.title = tgText;
  tg.setAttribute("aria-label", tgText);
  tg.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.5 3.6 2.9 10.8c-1 .4-1 1.7.1 2l4.6 1.4 1.8 5.6c.3.9 1.4 1.1 2 .4l2.5-2.6 4.7 3.5c.7.5 1.7.1 1.9-.8L23 5c.2-1-.7-1.8-1.5-1.4zM9.6 14.9l-.3 3.2-1.3-4.3 9.7-6.5z"/></svg><span>Telegram</span>';
  acc.parentNode.insertBefore(tg, acc);

  function show(user) {
    if (user) {
      var name = user.displayName || user.email || "";
      acc.classList.add("in");
      acc.querySelector(".nv-ini").textContent = (name.trim()[0] || "N").toUpperCase();
      acc.title = name;
    } else {
      acc.classList.remove("in");
      acc.title = label;
    }
  }
  window.addEventListener("navo-auth", function (e) { show(e.detail); });
  if (window.NavoAuth && window.NavoAuth.user !== undefined) show(window.NavoAuth.user);
})();

/* Theme switch: light (default) or dark, remembered on this device */
(function () {
  "use strict";
  var KEY = "navoprep:theme", root = document.documentElement;
  var names = { en: ["Dark theme", "Light theme"], ru: ["Тёмная тема", "Светлая тема"], uz: ["Qorong‘i mavzu", "Yorug‘ mavzu"] }[(root.lang || "en").slice(0, 2)] || ["Dark theme", "Light theme"];
  function get() { try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch (e) { return "light"; } }
  function apply(t) { root.classList.toggle("dark", t === "dark"); root.classList.remove("light"); var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "dark" ? "#081315" : "#ffffff"); }
  apply(get());
  var header = document.querySelector("header");
  if (!header) return;
  var moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"></path></svg>';
  var sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>';
  var box = document.createElement("div");
  box.className = "nv-theme";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", names[0] + " / " + names[1]);
  box.innerHTML = '<button type="button" data-t="light" title="' + names[1] + '" aria-label="' + names[1] + '">' + sun + '</button>' +
    '<button type="button" data-t="dark" title="' + names[0] + '" aria-label="' + names[0] + '">' + moon + "</button>";
  function mark() { var t = get(); box.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-t") === t)); }); }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var t = b.getAttribute("data-t");
    try { localStorage.setItem(KEY, t); } catch (err) {}
    apply(t); mark();
  });
  mark();
  var acc = header.querySelector(".nv-acc");
  if (acc) acc.parentNode.insertBefore(box, acc); else header.appendChild(box);
})();
