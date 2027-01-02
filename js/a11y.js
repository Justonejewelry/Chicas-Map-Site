/* Site-wide accessibility layer (WCAG 2.2 AA). Loaded on every page.
   - Visible keyboard focus on every interactive element (2.4.7 / 2.4.11).
   - Contrast fixes for map attribution, light-theme muted text and form-field borders (1.4.3 / 1.4.11).
   - Decorative Chica logos hidden from screen readers; muted, control-less videos marked decorative.
   - Accessible names that contain the visible label (2.5.3); unnamed form fields get a name. */
(function () {
  var d = document;
  if (window.__chicaA11y) return;
  window.__chicaA11y = 1;

  var CSS =
    /* Two-tone focus ring: magenta outline + light gap, visible on dark, light and magenta surfaces. */
    ":focus-visible{outline:3px solid #c513af!important;outline-offset:2px!important;box-shadow:0 0 0 2px #fffdf8}" +
    "[data-theme=light] :focus-visible{outline-color:#9a0e88!important}" +
    /* Controls inside scrolling/clipping rows (map filters, chip rows): draw the ring inside. */
    "#chica-filters button:focus-visible,#chica-hunt-bar :focus-visible,.chips :focus-visible{outline:3px solid #fffdf8!important;outline-offset:-3px!important;box-shadow:inset 0 0 0 5px #121212!important}" +
    /* Map pins: dark ring + white/magenta halo so it shows on light and dark tiles. */
    ".leaflet-marker-icon:focus-visible{outline:3px solid #121212!important;outline-offset:0!important;box-shadow:0 0 0 3px #fffdf8,0 0 0 6px #c513af!important;border-radius:50%}" +
    ".leaflet-container:focus-visible{outline:3px solid #c513af!important;outline-offset:-3px!important}" +
    /* Map attribution text: was #ddd on mid-grey (2.7:1) / #0078a8 on #d0d0d0 (3.2:1). */
    ".leaflet-control-attribution{background:rgba(18,18,18,.88)!important;color:#f4f4f4!important}" +
    ".leaflet-control-attribution a{color:#ffb8f2!important}" +
    /* Text links on dark pages with no link colour (browser #0000ee on #121212 = 2.0:1). Zero specificity so page link styles win. */
    ":where(html:not([data-theme=light]) body.chica-dark a:not([class]):not([style])){color:#ffb8f2}" +
    /* Form field boundaries on the React forms: ring #2e2e2e on #1c1c1c was 1.2:1. */
    "form :is(input,select,textarea).ring-line:not(:focus){--tw-ring-color:var(--chica-muted,#a3a3a3)}" +
    /* Light theme: zinc-400 (#a1a1aa) secondary text on cream was 2.3:1. */
    "[data-theme=light] .text-zinc-400,[data-theme=light] .chica-muted-fix{color:#5f5850!important}" +
    "footer a.mt-2.inline-flex{min-height:24px;align-items:center}" +
    ".chica-sr-only{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}";

  function injectCss() {
    if (d.getElementById("chica-a11y-css")) return;
    var s = d.createElement("style");
    s.id = "chica-a11y-css";
    s.textContent = CSS;
    (d.head || d.documentElement).appendChild(s);
  }

  function norm(s) {
    s = String(s || "").toLowerCase();
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    return s.replace(/[^a-z0-9]+/g, " ").trim();
  }
  function visibleText(el) {
    var out = "";
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) out += c.textContent;
        else if (c.nodeType === 1 && c.getAttribute("aria-hidden") !== "true" && !/^(SCRIPT|STYLE|SVG)$/i.test(c.tagName)) {
          if (c.tagName === "IMG") out += " " + (c.getAttribute("alt") || "") + " ";
          else walk(c);
        }
      }
    })(el);
    return out.replace(/\s+/g, " ").trim();
  }

  function hasName(el) {
    if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title")) return true;
    try { if (el.labels && el.labels.length && norm(el.labels[0].textContent)) return true; } catch (e) {}
    return false;
  }

  function fix(root) {
    root = root || d;
    // Decorative logos: alt="" plus aria-hidden; a logo with no alt at all gets one.
    root.querySelectorAll("img[src*='chica-logo'],img[src*='chica-mark'],img[src*='favicon']").forEach(function (img) {
      if (!img.hasAttribute("alt")) {
        var host = img.closest("a,button,summary,[role=button]");
        if (host && norm(visibleText(host))) img.setAttribute("alt", "");
        else img.setAttribute("alt", "Chicas Map");
      }
      if (img.getAttribute("alt") === "" && img.getAttribute("aria-hidden") !== "true") img.setAttribute("aria-hidden", "true");
    });
    // Videos with no controls that play muted are decoration (no essential audio).
    root.querySelectorAll("video:not([controls])").forEach(function (v) {
      if (v.muted || v.hasAttribute("muted")) { v.setAttribute("aria-hidden", "true"); v.setAttribute("tabindex", "-1"); }
    });
    // Label in name (2.5.3): the accessible name must contain the visible text.
    root.querySelectorAll("a[aria-label],button[aria-label],summary[aria-label],[role=button][aria-label],[role=link][aria-label]").forEach(function (el) {
      var vt = visibleText(el), label = el.getAttribute("aria-label") || "";
      var nv = norm(vt), nl = norm(label);
      if (!nv || (" " + nl + " ").indexOf(" " + nv + " ") !== -1) return; // whole words, as axe checks
      if (vt.length > 60) { el.removeAttribute("aria-label"); return; }
      el.setAttribute("aria-label", vt + " – " + label);
    });
    // Footers that link the legal notice also link the accessibility statement.
    root.querySelectorAll("footer a[href$='/legal/']").forEach(function (a) {
      var ul = a.closest("ul"), li = a.closest("li");
      if (!ul || !li || ul.querySelector("a[href*='/accessibility/']")) return;
      var c = li.cloneNode(true), ca = c.querySelector("a");
      if (!ca) return;
      ca.setAttribute("href", a.getAttribute("href").replace(/legal\/$/, "accessibility/"));
      ca.removeAttribute("data-home-i18n");
      ca.textContent = (d.documentElement.lang || "").slice(0, 2) === "es" ? "Accesibilidad" : "Accessibility";
      ul.appendChild(c);
    });
    // Any form field still without a programmatic name gets one from its placeholder or name.
    root.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea").forEach(function (el) {
      if (hasName(el)) return;
      var n = el.getAttribute("placeholder") || (el.name || el.id || "").replace(/[_-]+/g, " ");
      if (n) el.setAttribute("aria-label", n);
    });
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || setTimeout)(function () { queued = false; try { fix(d); } catch (e) {} }, 60);
  }
  function start() {
    injectCss();
    if (d.body && !d.body.classList.contains("chica-dark")) {
      // Body background, or the page background when the body is transparent.
      var rgb = function (el) {
        var m = (getComputedStyle(el).backgroundColor || "").match(/[\d.]+/g);
        return m && m.length >= 3 && !(m.length > 3 && Number(m[3]) === 0) ? m : null;
      };
      var m = rgb(d.body) || rgb(d.documentElement);
      if (m && (Number(m[0]) + Number(m[1]) + Number(m[2])) < 150) d.body.classList.add("chica-dark");
    }
    fix(d);
    try {
      new MutationObserver(schedule).observe(d.body || d.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-label", "alt"] });
    } catch (e) {}
  }
  // React (TanStack) shells hydrate after this deferred script may run: wait for load so no DOM
  // change lands before hydration. Static pages start right away.
  var reactShell = !!(window.$_TSR || d.getElementById("$tsr-stream-barrier") || d.querySelector("script.\\$tsr"));
  if (reactShell) {
    var go = function () { setTimeout(start, 800); };
    if (d.readyState === "complete") go(); else window.addEventListener("load", go);
  } else {
    injectCss();
    if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
  }
})();
