/* NavoPrep: keeps test questions in the exam language while a test is running.
   Browser translation is switched off in the page head; this file handles what is left:
   selection, copying, the context menu and translators that ignore the setting. */
(function () {
  "use strict";
  var d = document, html = d.documentElement;
  var mini = /^\/(ru|uz)\//.test(location.pathname);
  var lang = "en";
  try { lang = mini ? html.lang : localStorage.getItem("navoprep:lang") || "en"; } catch (e) {}
  var T = {
    en: ["Translation is on", "The exam is taken without a translator. Switch the page back to the original language and the test will continue. Your answers are kept."],
    ru: ["Включён перевод", "На экзамене переводчика не будет. Верни страницу на исходный язык, и тест продолжится. Ответы сохранены."],
    uz: ["Tarjima yoqilgan", "Imtihonda tarjimon bo‘lmaydi. Sahifani asl tiliga qaytaring, test davom etadi. Javoblaringiz saqlanib turibdi."]
  }[lang] || null;
  if (!T) T = ["Translation is on", "Switch the page back to the original language to continue the test."];

  function done() { return mini ? !d.body.classList.contains("ng-on") : !!d.querySelector(".result.show, [data-finished]"); }
  function field(t) { return t && t.closest && t.closest("input,textarea,select,[contenteditable=true]"); }
  function stop(e) { if (!done() && !field(e.target)) e.preventDefault(); }
  ["copy", "cut", "contextmenu", "dragstart"].forEach(function (n) { d.addEventListener(n, stop); });

  var st = d.createElement("style");
  st.textContent = "html.nv-run main{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}html.nv-run main input,html.nv-run main textarea{-webkit-user-select:text;user-select:text}" +
    ".nv-tr{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--bg,#fff)}.nv-tr div{max-width:460px;text-align:center}.nv-tr h2{margin:0 0 12px}.nv-tr p{margin:0;font-size:18px;line-height:1.5}";
  d.head.appendChild(st);

  /* a line no reader sees: if a translator rewrites it, the page is being translated */
  var LINE = "The answers to this test are in the exam language";
  var mark = d.createElement("p");
  mark.textContent = LINE;
  mark.setAttribute("aria-hidden", "true");
  mark.style.cssText = "position:absolute;left:0;top:0;height:1px;overflow:hidden;opacity:0;pointer-events:none;margin:0;font-size:1px";
  var box = null;
  function translated() {
    return /\btranslated-(ltr|rtl)\b/.test(html.className) || !!d.querySelector("main font > font, main [_msttexthash]") || mark.textContent !== LINE;
  }
  function check() {
    var run = !done();
    html.classList.toggle("nv-run", run);
    var on = run && translated();
    if (on && !box) {
      box = d.createElement("div"); box.className = "nv-tr"; box.setAttribute("role", "alertdialog"); box.translate = false;
      box.innerHTML = "<div><h2></h2><p></p></div>";
      box.querySelector("h2").textContent = T[0]; box.querySelector("p").textContent = T[1];
      d.body.appendChild(box);
    } else if (!on && box) { box.remove(); box = null; }
  }
  function start() { d.body.appendChild(mark); check(); setInterval(check, 1000); }
  if (d.body) start(); else d.addEventListener("DOMContentLoaded", start);
})();
