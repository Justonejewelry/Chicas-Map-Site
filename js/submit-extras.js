/* /submit/: optional photo link field + city permit question + friendlier "what happens next" note.
   Delivery is handled by chica-menu.js -> our chicas-submit Worker (KV store; no FormSubmit).
   Boost offer is shown only after successful submission. */
(function () {
  function isEs() { if ((document.documentElement.lang || "").slice(0, 2) === "es") return true; try { return localStorage.getItem("chicas-map-locale") === "es"; } catch (e) { return false; } }
  if (!/\/submit\/?$|submit\.html$/.test(location.pathname || "")) return;

  var PERMIT_APPLY = "https://aca-prod.accela.com/COSA/cap/CapApplyDisclaimer.aspx?Module=Building&agencyCode=COSA&HideHeader=true&CAPType=Building/Permits/Garage%20Sale/Application";
  var PERMIT_INFO = "https://www.sa.gov/Directory/Departments/DSD/CES/Permits-Licenses/Garage-Sales";
  var PAY = "https://square.link/u/qjunxHoo";
  var CLAIM = "/claim/";

  function addAddressFields(form) {
    if (form.querySelector('[name="house_number"]') || form.querySelector('[name="street_name"]')) return;
    var old = form.querySelector('[name="address"]');
    if (!old) return;
    var oldWrap = old.closest("label") || old.parentNode;
    // WCAG 1.3.1 / 3.3.2: grouped address fields with a legend; each input has an explicit <label for>.
    var wrap = document.createElement("fieldset");
    wrap.className = oldWrap.className || "block";
    wrap.style.cssText = "display:grid;gap:12px;margin:12px 0;border:0;padding:0;min-width:0";
    var legend = document.createElement("legend");
    legend.style.cssText = "font-weight:700;font-size:15px;margin-bottom:4px;padding:0";
    legend.textContent = isEs() ? "Dirección de la venta (obligatoria)" : "Sale address (required)";
    wrap.appendChild(legend);
    function field(label, name, placeholder, autocomplete, max) {
      var lab = document.createElement("label");
      lab.style.cssText = "display:block;font-weight:600;font-size:14px";
      lab.htmlFor = "chica-f-" + name;
      lab.textContent = label;
      var input = document.createElement("input");
      input.id = "chica-f-" + name;
      input.setAttribute("aria-describedby", "chica-addr-note");
      input.name = name; input.type = "text"; input.required = true;
      input.placeholder = placeholder; input.autocomplete = autocomplete;
      input.style.cssText = "display:block;width:100%;min-height:46px;margin-top:6px;padding:10px 12px;border:1px solid rgba(0,0,0,.2);border-radius:10px;font:inherit;background:#fff;color:#222";
      if (max) { input.maxLength = max; input.inputMode = "numeric"; input.pattern = "[0-9]{5}"; }
      lab.appendChild(input); wrap.appendChild(lab); return input;
    }
    var house = field(isEs() ? "Número de casa" : "House number", "house_number", "1234", "address-line1");
    var street = field(isEs() ? "Nombre de la calle" : "Street name", "street_name", "Oak Street", "address-line2");
    var city = field(isEs() ? "Ciudad" : "City", "city", "San Antonio", "address-level2");
    var zip = field(isEs() ? "Código ZIP (5 dígitos)" : "ZIP code (5 digits)", "zip", "78201", "postal-code", 5);
    var note = document.createElement("p");
    note.id = "chica-addr-note";
    note.style.cssText = "margin:0;font-size:13px";
    note.textContent = isEs()
      ? "Necesitamos la dirección completa de la casa: número, calle, ciudad y ZIP. No uses una intersección ni solo el vecindario."
      : "We need the complete house address: house number, street name, city, and ZIP code. Do not enter an intersection or neighborhood only.";
    wrap.appendChild(note);
    var address = document.createElement("input");
    address.type = "hidden"; address.name = "address";
    function sync() { address.value = [house.value.trim(), street.value.trim(), city.value.trim(), "TX", zip.value.trim()].filter(Boolean).join(", "); }
    [house, street, city, zip].forEach(function (input) { input.addEventListener("input", sync); });
    sync();
    oldWrap.parentNode.insertBefore(wrap, oldWrap);
    if (oldWrap && oldWrap.parentNode) oldWrap.parentNode.removeChild(oldWrap);
    old.required = false;
    old.value = "";
    form.appendChild(address);
    form.addEventListener("submit", function () { sync(); }, true);
  }

  function addEmail(form) {
    if (form.querySelector('[name="email"]')) return;
    var wrap = document.createElement("div");
    wrap.className = "block";
    wrap.style.cssText = "display:block;margin-top:16px";
    wrap.innerHTML =
      '<label for="chica-f-email" style="display:block;font-weight:600;margin-bottom:6px">' + (isEs() ? "Correo para tu confirmación (opcional)" : "Email for your confirmation (optional)") + '</label>' +
      '<input id="chica-f-email" name="email" type="email" autocomplete="email" aria-describedby="chica-f-email-help" placeholder="' + (isEs() ? "tu@correo.com" : "you@email.com") + '" ' +
      'style="width:100%;min-height:44px;padding:10px 12px;border:1px solid #6b645c;border-radius:10px;font:inherit;background:#fff;color:#222">' +
      '<span id="chica-f-email-help" style="display:block;font-size:13px;margin-top:4px">' + (isEs() ? "Chica te escribe solo sobre tu venta: confirmación cuando llega y aviso cuando tu pin sale en el mapa." : "Chica only emails you about your sale: a confirmation when it arrives, and a heads-up when your pin goes live.") + '</span>';
    var submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
    if (submitButton && submitButton.parentNode) submitButton.parentNode.insertBefore(wrap, submitButton);
    else form.appendChild(wrap);
  }

  function addPhoto(form) {
    if (form.querySelector('[name="photo_url"]')) return;
    var email = form.querySelector('[name="email"]');
    var anchor = email ? (email.closest("label") || email.parentNode) : null;
    var wrap = document.createElement("div");
    wrap.className = "block";
    wrap.style.cssText = "display:block;margin-top:16px";
    wrap.innerHTML =
      '<label for="chica-f-photo_url" style="display:block;font-weight:600;margin-bottom:6px">' + (isEs() ? "Enlace de foto (opcional)" : "Photo link (optional)") + '</label>' +
      '<input id="chica-f-photo_url" name="photo_url" type="url" inputmode="url" aria-describedby="chica-f-photo-help" placeholder="' + (isEs() ? "Pega un enlace de Facebook, Marketplace, Google Photos o Imgur" : "Paste a Facebook, Marketplace, Google Photos or Imgur link") + '" ' +
      'style="width:100%;min-height:44px;padding:10px 12px;border:1px solid #6b645c;border-radius:10px;font:inherit;background:#fff;color:#222">' +
      '<span id="chica-f-photo-help" style="display:block;font-size:13px;margin-top:4px">' + (isEs() ? "¿Tienes foto de tus cositas? Pega un enlace público y Chica la agrega a tu pin." : "Got a photo of your goodies? Drop a public link and Chica will add it to your pin.") + '</span>';
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    else form.appendChild(wrap);
  }

  function addPermitQuestion(form) {
    if (form.querySelector('[name="permit_status"]')) return;
    // Radio group: fieldset + legend so the question is announced with each option (WCAG 1.3.1).
    var wrap = document.createElement("fieldset");
    wrap.className = "block";
    wrap.style.cssText = "display:block;margin-top:16px;border:0;padding:0;min-width:0";
    var label = isEs()
      ? "¿Ya obtuviste el permiso requerido de la ciudad?"
      : "Have you obtained your required city permit?";
    var yes = isEs() ? "Sí" : "Yes";
    var no = isEs() ? "No, todavía no" : "No, not yet";
    wrap.innerHTML =
      '<legend style="display:block;font-weight:600;margin-bottom:8px;padding:0">' + label + '</legend>' +
      '<label for="chica-f-permit-yes" style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:500;min-height:44px">' +
        '<input id="chica-f-permit-yes" type="radio" name="permit_status" value="yes" required style="width:20px;height:20px"> ' + yes +
      '</label>' +
      '<label for="chica-f-permit-no" style="display:flex;align-items:center;gap:8px;font-weight:500;min-height:44px">' +
        '<input id="chica-f-permit-no" type="radio" name="permit_status" value="no" style="width:20px;height:20px"> ' + no +
      '</label>' +
      '<div id="chica-permit-help" aria-live="polite" style="display:none;margin-top:12px;padding:12px 14px;border-radius:12px;background:#fff3fb;color:#4a0b41">' +
        '<p style="margin:0 0 8px;font-weight:600">' + (isEs() ? "Se requiere permiso para ventas de más de 5 artículos." : "A permit is required for sales of more than 5 items.") + '</p>' +
        '<p style="margin:0 0 10px;font-size:14px">' + (isEs() ? "La tarifa es $20. Puedes solicitarlo en línea en unos minutos." : "Fee is $20. You can apply online in a few minutes.") + '</p>' +
        '<a href="' + PERMIT_APPLY + '" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:999px;background:#c513af;color:#fff;font-weight:600;text-decoration:none">' +
          (isEs() ? "Obtener permiso" : "Get your permit") +
        '</a>' +
        '<p style="margin:10px 0 0;font-size:12px;opacity:.8">' +
          (isEs()
            ? "Vender 5 artículos o menos no requiere permiso. Horario 9 a.m.–6 p.m., máximo dos días consecutivos, una venta por trimestre."
            : "Selling 5 items or fewer does not require a permit. Hours are 9 a.m.–6 p.m., max two consecutive days, one sale per quarter.") +
        '</p>' +
        '<p style="margin:6px 0 0;font-size:12px"><a href="' + PERMIT_INFO + '" target="_blank" rel="noreferrer" style="color:#c513af">' +
          (isEs() ? "Más información oficial" : "Official rules") +
        '</a></p>' +
      '</div>';
    var submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
    if (submitButton && submitButton.parentNode) submitButton.parentNode.insertBefore(wrap, submitButton);
    else form.appendChild(wrap);

    var radios = wrap.querySelectorAll('input[name="permit_status"]');
    var help = wrap.querySelector("#chica-permit-help");
    function toggle() {
      var checked = wrap.querySelector('input[name="permit_status"]:checked');
      if (help) help.style.display = (checked && checked.value === "no") ? "block" : "none";
    }
    radios.forEach(function (r) { r.addEventListener("change", toggle); });
  }

  function addNext(root) {
    if (document.getElementById("chica-next-steps")) return;
    var p = document.createElement("p");
    p.id = "chica-next-steps";
    p.style.cssText = "margin-top:12px;padding:12px 14px;border-radius:12px;background:#fff3fb;color:#4a0b41;font-weight:500";
    p.textContent = isEs() ? "Lo que sigue: Chica revisa cada venta, casi siempre en un día. Cuando se aprueba, tu pin sale en chicasmap.com/map y en la lista del fin. ¡Comparte el mapa con tus vecinos para que lleguen! 🐾" : "What happens next: Chica sniffs out every sale, usually within a day. Once it's approved, your pin shows up on chicasmap.com/map and in the weekend list. Share the map with your neighbors so they come by! 🐾";
    root.appendChild(p);

    if (document.getElementById("chica-boost-offer")) return;
    var boost = document.createElement("div");
    boost.id = "chica-boost-offer";
    boost.style.cssText = "margin-top:16px;padding:16px;border-radius:14px;background:#1a1714;color:#f3eee4;border:1px solid #3a342e";
    var title = isEs() ? "¿Quieres un pin de oro?" : "Want a gold pin?";
    var body = isEs()
      ? "Impulsa tu venta por $5 (una vez, este fin). El pin de oro destaca en el mapa para que la manada te encuentre más fácil. Tu listado sigue siendo gratis y pasa por revisión."
      : "Boost My Sale for $5 (one-time, this weekend). The gold pin stands out on the map so the pack can spot your driveway. Your listing stays free and still goes through review.";
    var benefits = isEs()
      ? ["Pin de oro que destaca", "Más fácil de encontrar con Near Me y rutas", "Solo este fin de semana", "El listado sigue gratis"]
      : ["Standout gold map pin", "Easier to spot with Near Me and routes", "This weekend only", "Listing stays free"];
    var payLabel = isEs() ? "Impulsa mi venta · $5" : "Boost My Sale · $5";
    var moreLabel = isEs() ? "Cómo funciona" : "How it works";
    boost.innerHTML =
      '<div style="font-weight:800;font-size:16px;margin-bottom:8px">' + title + '</div>' +
      '<p style="margin:0 0 12px;font-size:14px;line-height:1.4">' + body + '</p>' +
      '<ul style="margin:0 0 14px;padding-left:18px;font-size:13px;line-height:1.5">' +
        benefits.map(function(b){ return '<li>' + b + '</li>'; }).join('') +
      '</ul>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<a href="' + PAY + '" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;min-height:40px;padding:8px 16px;border-radius:10px;background:#c513af;color:#fff;font-weight:800;text-decoration:none">' + payLabel + '</a>' +
        '<a href="' + CLAIM + '" style="display:inline-flex;align-items:center;min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid #5a534c;color:#f3eee4;text-decoration:none">' + moreLabel + '</a>' +
      '</div>';
    root.appendChild(boost);
  }
  // Head for /submit/ and /es/submit/. The TanStack shell ships the home page's description and
  // hreflang pair and no canonical; patch them after hydration (editing the static head trips React #418).
  // The URL that was requested, not the one after the locale script trimmed /es/ off the address bar
  // (and not the stored language, which is sticky across pages).
  var navUrl = "";
  try { navUrl = (performance.getEntriesByType("navigation")[0] || {}).name || ""; } catch (e) {}
  var esPage = /^\/(Chicas-Map\/)?es\//.test(navUrl ? new URL(navUrl).pathname : (location.pathname || ""));
  function fixHead() {
    var O = "https://www.chicasmap.com";
    var url = O + (esPage ? "/es/submit/" : "/submit/");
    var d = document, h = d.head;
    if (!h) return;
    // Title and lang follow the language the form is shown in; canonical follows the URL.
    var ui = isEs();
    d.documentElement.lang = ui ? "es" : "en";
    d.title = ui ? "Publica tu venta de garaje gratis en San Antonio · Chicas Map" : "List Your Garage Sale Free in San Antonio · Chicas Map";
    var desc = h.querySelector('meta[name="description"]');
    if (!desc) { desc = d.createElement("meta"); desc.name = "description"; h.appendChild(desc); }
    desc.content = ui
      ? "Publica gratis tu venta de garaje, patio o bienes en San Antonio. Chica la revisa y la pone en el mapa en un día."
      : "Add your San Antonio garage, yard or estate sale to Chicas Map for free. Chica reviews it and pins it on the live map, usually within a day.";
    var c = h.querySelector('link[rel="canonical"]');
    if (!c) { c = d.createElement("link"); c.rel = "canonical"; h.appendChild(c); }
    c.href = url;
    var pairs = { en: O + "/submit/", es: O + "/es/submit/", "x-default": O + "/submit/" };
    Object.keys(pairs).forEach(function (k) {
      var l = h.querySelector('link[rel="alternate"][hreflang="' + k + '"]');
      if (!l) { l = d.createElement("link"); l.rel = "alternate"; l.hreflang = k; h.appendChild(l); }
      l.href = pairs[k];
    });
  }
  (function waitHydrated(n) {
    if (window.$_TSR && n < 80) return setTimeout(function () { waitHydrated(n + 1); }, 50);
    fixHead();
    setTimeout(fixHead, 1500);
  })(0);
  var tries = 0;
  var id = setInterval(function () {
    tries += 1;
    var form = document.querySelector("main form");
    if (form) {
      addAddressFields(form);
      addEmail(form);
      addPhoto(form);
      addPermitQuestion(form);
      // Shared intake handler owns delivery and keeps errors visible without duplicate React submissions.
      form.removeAttribute("data-chica-own");
    }
    var main = document.querySelector("main");
    if (main) {
      var t = main.textContent || "";
      // Trigger on actual success copy (EN: "I’ve got it." / ES: "Ya la tengo.") even if form node lingers
      if (/i.?ve got it|ya la tengo|got it|lo tengo|recib/i.test(t)) {
        addNext(main.querySelector("section,div") || main);
      }
    }
    if (tries > 600) clearInterval(id);
  }, 500);
})();
