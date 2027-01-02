/* Shared site menu: keyboard behaviour on every page, and the menu itself on React shells.
   Static pages carry the menu markup from the build (scripts/site_menu.mjs). React shells must not
   get server-side DOM edits, so the build embeds the markup below and this script mounts it after
   hydration (same approach as a11y.js). */
(function () {
  var d = document;
  if (window.__chicaMenu) return;
  window.__chicaMenu = 1;
  var MENU_EN = "<div class=\"site-nav-wrap\" data-site-menu=\"1\"><details id=\"home-menu\" data-site-menu=\"1\"><summary class=\"brand\" aria-label=\"Chicas Map menu\"><picture><source srcset=\"/images/chica-logo-72.webp\" type=\"image/webp\"/><img src=\"/images/chica-logo-72.png\" width=\"36\" height=\"36\" alt=\"\" aria-hidden=\"true\"/></picture><span>Chicas Map</span></summary><nav class=\"menu-panel\" aria-label=\"More from Chica\"><a href=\"/\" data-home-i18n=\"navHome\">Home</a><details class=\"menu-group\"><summary data-home-i18n=\"navFind\">Find sales</summary><a href=\"/map/\" data-home-i18n=\"mapShort\">Map</a><a href=\"/map/\" data-home-i18n=\"navPet\">Pet events</a><a href=\"/vendors/\" data-home-i18n=\"navVendors\">Vendors ⛺</a><a href=\"/list/\" data-home-i18n=\"list\">Sale list</a><a href=\"/calendar/\" data-home-i18n=\"calendar\">Sales calendar</a><a href=\"/#chica-hoods\" data-home-i18n=\"hoods\">Sales by neighborhood</a></details><details class=\"menu-group\"><summary data-home-i18n=\"navList\">List a sale</summary><a href=\"/submit/\" data-home-i18n=\"add\">Add my sale</a><a href=\"/claim/\" data-home-i18n=\"boost\">Boost My Sale</a><a href=\"/vendors/submit/\" data-home-i18n=\"navBooth\">List Your Booth — Free</a></details><details class=\"menu-group\"><summary data-home-i18n=\"navCommunity\">Community</summary><a href=\"/bulletin/\" data-home-i18n=\"navBoard\">Community board</a><a href=\"/resources/\" data-home-i18n=\"navGuides\">Guides</a><a href=\"/deals/\" data-home-i18n=\"deals\">Deal Finder 💸</a><a href=\"/food/\">Find Food</a><a href=\"/stats/\" data-home-i18n=\"stats\">Map stats</a></details><details class=\"menu-group\"><summary data-home-i18n=\"navAbout\">About</summary><a href=\"/backstory/\" data-home-i18n=\"story\">Our story</a><a href=\"/principle/\" data-home-i18n=\"principle\">Pack principle</a><a href=\"/press/\" data-home-i18n=\"press\">Press kit</a><a href=\"/business/\" data-home-i18n=\"business\">For businesses</a><a href=\"/bulletin/\" data-home-i18n=\"contact\">Contact</a><a href=\"/legal/\" data-home-i18n=\"legal\">Legal</a><p class=\"menu-subhead\" data-home-i18n=\"navInDev\">In Development</p><a href=\"/atlas/\">Alamo Atlas</a><a href=\"/chica-ching/\">Chica Ching</a></details></nav></details><nav class=\"primary-nav\" aria-label=\"Main\"><a href=\"/map/\" data-home-i18n=\"navFindSales\">Find Sales</a><a href=\"/this-weekend/\" data-home-i18n=\"navWeekend\">This Weekend</a><a href=\"/map/?near=1\" data-home-i18n=\"navNear\">Near Me</a><a class=\"primary-cta\" href=\"/submit/\" data-home-i18n=\"navListSale\">List a Sale</a></nav></div>";
  var MENU_ES = "<div class=\"site-nav-wrap\" data-site-menu=\"1\"><details id=\"home-menu\" data-site-menu=\"1\"><summary class=\"brand\" aria-label=\"Menú de Chicas Map\"><picture><source srcset=\"/images/chica-logo-72.webp\" type=\"image/webp\"/><img src=\"/images/chica-logo-72.png\" width=\"36\" height=\"36\" alt=\"\" aria-hidden=\"true\"/></picture><span>Chicas Map</span></summary><nav class=\"menu-panel\" aria-label=\"Más de Chica\"><a href=\"/es/\" data-home-i18n=\"navHome\">Inicio</a><details class=\"menu-group\"><summary data-home-i18n=\"navFind\">Encontrar ventas</summary><a href=\"/es/map/\" data-home-i18n=\"mapShort\">Mapa</a><a href=\"/es/map/\" data-home-i18n=\"navPet\">Eventos de mascotas</a><a href=\"/es/vendors/\" data-home-i18n=\"navVendors\">Vendedores ⛺</a><a href=\"/es/list/\" data-home-i18n=\"list\">Lista de ventas</a><a href=\"/es/calendar/\" data-home-i18n=\"calendar\">Calendario de ventas</a><a href=\"/es/#chica-hoods\" data-home-i18n=\"hoods\">Ventas por vecindario</a></details><details class=\"menu-group\"><summary data-home-i18n=\"navList\">Publicar una venta</summary><a href=\"/es/submit/\" data-home-i18n=\"add\">Agregar mi venta</a><a href=\"/es/claim/\" data-home-i18n=\"boost\">Destacar mi venta</a><a href=\"/es/vendors/submit/\" data-home-i18n=\"navBooth\">Publica tu puesto — gratis</a></details><details class=\"menu-group\"><summary data-home-i18n=\"navCommunity\">Comunidad</summary><a href=\"/es/bulletin/\" data-home-i18n=\"navBoard\">Tablero comunitario</a><a href=\"/resources/\" data-home-i18n=\"navGuides\">Guías</a><a href=\"/es/deals/\" data-home-i18n=\"deals\">Buscador de ofertas 💸</a><a href=\"/food/\">Find Food</a><a href=\"/es/stats/\" data-home-i18n=\"stats\">Números del mapa</a></details><details class=\"menu-group\"><summary data-home-i18n=\"navAbout\">Acerca de</summary><a href=\"/es/backstory/\" data-home-i18n=\"story\">Nuestra historia</a><a href=\"/es/principle/\" data-home-i18n=\"principle\">Principio de la manada</a><a href=\"/es/press/\" data-home-i18n=\"press\">Kit de prensa</a><a href=\"/es/business/\" data-home-i18n=\"business\">Publicidad para negocios</a><a href=\"/es/bulletin/\" data-home-i18n=\"contact\">Contacto</a><a href=\"/es/legal/\" data-home-i18n=\"legal\">Aviso legal</a><p class=\"menu-subhead\" data-home-i18n=\"navInDev\">En desarrollo</p><a href=\"/es/atlas/\">Alamo Atlas</a><a href=\"/es/chica-ching/\">Chica Ching</a></details></nav></details><nav class=\"primary-nav\" aria-label=\"Principal\"><a href=\"/es/map/\" data-home-i18n=\"navFindSales\">Encontrar ventas</a><a href=\"/es/this-weekend/\" data-home-i18n=\"navWeekend\">Este fin de semana</a><a href=\"/es/map/?near=1\" data-home-i18n=\"navNear\">Cerca de mí</a><a class=\"primary-cta\" href=\"/es/submit/\" data-home-i18n=\"navListSale\">Publicar una venta</a></nav></div>";
  var CSS_HREF = "/css/site-menu.css?v=3";

  function isEs() { return String(d.documentElement.lang || "").toLowerCase().indexOf("es") === 0; }

  function ensureCss() {
    if (!CSS_HREF || d.querySelector('link[href*="/css/site-menu.css"]')) return;
    var l = d.createElement("link");
    l.rel = "stylesheet";
    l.href = CSS_HREF;
    (d.head || d.documentElement).appendChild(l);
  }

  function topMenu() { return d.getElementById("home-menu"); }

  function syncExpanded(det) {
    var s = det.querySelector(":scope > summary");
    if (s) s.setAttribute("aria-expanded", det.open ? "true" : "false");
  }

  function wire(menu) {
    if (!menu || menu.getAttribute("data-wired") === "1") return;
    menu.setAttribute("data-wired", "1");
    var all = [menu].concat([].slice.call(menu.querySelectorAll("details")));
    all.forEach(function (det) {
      syncExpanded(det);
      det.addEventListener("toggle", function () { syncExpanded(det); });
    });
    var here = (location.pathname || "/").replace(/\/+$/, "") || "/";
    [].forEach.call((menu.parentNode && menu.parentNode.querySelectorAll ? menu.parentNode.querySelectorAll(".menu-panel a[href], .primary-nav a[href]") : menu.querySelectorAll(".menu-panel a[href]")), function (a) {
      var p = (a.getAttribute("href") || "").split("#")[0].replace(/\/+$/, "") || "/";
      if (a.getAttribute("href").indexOf("#") === -1 && p === here) a.setAttribute("aria-current", "page");
      a.addEventListener("click", function () { menu.open = false; });
    });
  }

  function closeMenu(focus) {
    var m = topMenu();
    if (!m || !m.open) return;
    m.open = false;
    var s = m.querySelector(":scope > summary");
    if (focus && s) s.focus();
  }

  d.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Esc") closeMenu(true);
  });
  d.addEventListener("click", function (e) {
    var m = topMenu();
    if (m && m.open && !m.contains(e.target)) closeMenu(false);
  });

  function mount() {
    ensureCss();
    var m = topMenu();
    if (m) { wire(m); return; }
    var html = isEs() ? MENU_ES : MENU_EN;
    if (!html || !d.body) return;
    var wrap = d.createElement("div");
    wrap.className = "chica-site-menu";
    wrap.innerHTML = html;
    var anchor = d.body.firstChild;
    // keep a leading skip link as the first tab stop
    while (anchor && ((anchor.nodeType === 3 && !anchor.textContent.trim()) || (anchor.nodeType === 1 && anchor.tagName === "A" && /\bskip/.test(anchor.className || "")))) anchor = anchor.nextSibling;
    d.body.insertBefore(wrap, anchor);
    wire(topMenu());
  }

  function start() {
    mount();
    // A hydrating framework can replace the body; put the menu back if it vanishes.
    try {
      var tries = 0;
      new MutationObserver(function () {
        if (!topMenu() && tries++ < 5) mount();
      }).observe(d.body, { childList: true });
    } catch (e) {}
  }

  var react = !!(window.$_TSR || d.getElementById("$tsr-stream-barrier") || d.querySelector("script.\\$tsr"));
  if (react) {
    // Hydrate first, then add the menu: no DOM change may land before React attaches.
    var go = function () { setTimeout(start, 800); };
    if (d.readyState === "complete") go(); else window.addEventListener("load", go);
  } else if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start);
  else start();
})();
