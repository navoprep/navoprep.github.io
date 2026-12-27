/* SAT question bank: section switch and progress on the topic map. */
(function () {
  "use strict";
  var map = document.getElementById("qmap");
  if (!map) return;
  var tabs = map.querySelectorAll("[role=tab]");
  function open(id) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-sec") === id;
      t.setAttribute("aria-selected", String(on));
      document.getElementById("qm-" + t.getAttribute("data-sec")).hidden = !on;
    });
    try { localStorage.setItem("navoprep:qbsec", id); } catch (e) {}
  }
  tabs.forEach(function (t) { t.addEventListener("click", function () { open(t.getAttribute("data-sec")); }); });
  var first = null;
  try { first = localStorage.getItem("navoprep:qbsec"); } catch (e) {}
  if (/^#(math|english)$/.test(location.hash)) { first = location.hash.slice(1); setTimeout(function () { document.getElementById("bank").scrollIntoView(); }, 60); }
  if (first === "english") open("english");
  function paint() {
    var done = {};
    try { done = JSON.parse(localStorage.getItem("navoprep:qb")) || {}; } catch (e) {}
    map.querySelectorAll("[data-set]").forEach(function (a) {
      var total = Number(a.getAttribute("data-n")), s = done[a.getAttribute("data-set")] || "", n = s.replace(/[^01]/g, "").length;
      a.style.setProperty("--p", Math.round(n / total * 100) + "%");
      a.classList.toggle("full", n >= total);
      a.querySelector("span").textContent = n ? n + "/" + total : total;
    });
  }
  paint();
  window.addEventListener("pageshow", paint);
})();
