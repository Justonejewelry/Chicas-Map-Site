/* Persistent "List a sale" control for the homepage, map and list pages.
   Map: a compact pill centered above the bottom controls, so it never covers zoom, KEY, share or Boost.
   Home/list: a bottom-right pill that hides while the page's own List a Sale button is on screen. */
(function () {
  var BASE = "";
  var COPY = {
    en: { label: "List a sale", aria: "List a sale – free" },
    es: { label: "Publicar venta", aria: "Publicar venta – gratis" }
  };
  var path = location.pathname || "/";
  var isMap = /\/map\/?$/.test(path) || path.indexOf("/map/") !== -1 || /map\.html$/.test(path);
  if (/\/submit\/?/.test(path) || /\/claim\/?/.test(path)) return;
  function lang() {
    if (isMap) { try { var l = localStorage.getItem("chicas-map-locale"); if (l) return l.indexOf("es") === 0 ? "es" : "en"; } catch (e) {} }
    if (/(^|\/)es(\/|$)/.test(path.replace(BASE, ""))) return "es";
    return String(document.documentElement.lang || "").toLowerCase().indexOf("es") === 0 ? "es" : "en";
  }
  function css() {
    if (document.getElementById("chica-list-fab-css")) return;
    var s = document.createElement("style");
    s.id = "chica-list-fab-css";
    s.textContent =
      "#chica-list-fab{position:fixed;z-index:80;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px 0 14px;border-radius:999px;border:2px solid #fffdf8;background:#c513af;color:#fff;font:800 15px/1 Inter,system-ui,sans-serif;text-decoration:none;box-shadow:0 10px 26px rgba(197,19,175,.45),0 2px 6px rgba(0,0,0,.35);transition:transform .18s ease,opacity .18s ease}" +
      "#chica-list-fab:hover{background:#a50f93}#chica-list-fab:focus-visible{outline:3px solid #ffd400;outline-offset:3px}" +
      "#chica-list-fab .plus{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:999px;background:#fff;color:#c513af;font:900 18px/1 Inter,system-ui,sans-serif}" +
      "#chica-list-fab.is-hidden{opacity:0;transform:translateY(12px);pointer-events:none}" +
      "#chica-list-fab[data-place=map]{z-index:2147480000;right:auto;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));min-height:44px;font-size:14px}" +
      "@media (max-width:720px){#chica-list-fab[data-place=map]{bottom:calc(66px + env(safe-area-inset-bottom,0px))}#chica-list-fab:not([data-place=map]){right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px))}}" +
      "@media (prefers-reduced-motion:reduce){#chica-list-fab{transition:none}}" +
      "@media print{#chica-list-fab{display:none}}";
    (document.head || document.documentElement).appendChild(s);
  }
  function paint() {
    css();
    var l = lang(), c = COPY[l];
    var a = document.getElementById("chica-list-fab");
    if (!a) {
      a = document.createElement("a");
      a.id = "chica-list-fab";
      a.setAttribute("data-goatcounter-click", "evt-fab-list-sale");
      (isMap ? document.documentElement : document.body || document.documentElement).appendChild(a);
    }
    if (isMap) a.setAttribute("data-place", "map");
    if (a.getAttribute("data-lang") !== l) {
      a.setAttribute("data-lang", l);
      a.href = BASE + (l === "es" ? "/es" : "") + "/submit/";
      a.setAttribute("aria-label", c.aria);
      a.innerHTML = '<span class="plus" aria-hidden="true">+</span><span class="lbl"></span>';
      a.querySelector(".lbl").textContent = c.label;
    }
    return a;
  }
  function watchInline(a) {
    // Don't show two List a Sale buttons at once on the homepage.
    var inline = document.getElementById("home-add-sale");
    if (!inline || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { a.classList.toggle("is-hidden", e.isIntersecting); });
    }).observe(inline);
  }
  function boot() {
    var a = paint();
    if (!isMap) watchInline(a);
    else {
      setInterval(paint, 1500);
      window.addEventListener("chica-locale", paint);
      window.addEventListener("storage", function (ev) { if (!ev || ev.key === "chicas-map-locale") paint(); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
