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
