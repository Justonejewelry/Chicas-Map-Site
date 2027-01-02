/* /submit/: optional photo link field + city permit question + friendlier "what happens next" note.
   Delivery: capture handler below POSTs to our chicas-submit Worker (KV store; no FormSubmit).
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


  /* ---- Printable yard-sign QR topper + photo optimization (2026-12-15) ----
     Flow truth: a submitted sale goes through review (usually within a day)
     before its pin/page goes live, so the confirmation never claims "live".
     The QR points at the sale's deterministic page URL; qr_slug is injected
     into the submission payload so approval can preserve it (build generates
     an alias page for any feed sale carrying qr_slug). */
  var UTM = "utm_source=yard_sign&utm_medium=qr&utm_campaign=host_sign";
  function slugifyTopper(text, max) {
    var s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max || 48).replace(/-+$/g, "");
    return s || "garage-sale";
  }
  function qrSlug(title, dateFrom) {
    var base = slugifyTopper(title, 48);
    return /^\d{4}-\d{2}-\d{2}$/.test(String(dateFrom || "")) ? base + "-" + dateFrom : base;
  }
  function saleUrl(slug) {
    return "https://www.chicasmap.com" + (isEs() ? "/es" : "") + "/sales/" + slug + "/?" + UTM;
  }
  function fitDims(w, h, max) {
    max = max || 1200;
    if (!w || !h) return { width: 0, height: 0 };
    var scale = Math.min(1, max / Math.max(w, h));
    return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
  }
  var lastSale = null, optimizedPhoto = null;
  function snapshotForm(form) {
    function v(name) { var el = form.querySelector('[name="' + name + '"]'); return el ? String(el.value || "").trim() : ""; }
    lastSale = {
      title: v("title"), date_from: v("date_from") || v("start"), date_to: v("date_to") || v("end"),
      hours: v("hours"), city: v("city"), zip: v("zip"), street_name: v("street_name"),
      email: v("email")
    };
    lastSale.qr_slug = qrSlug(lastSale.title, lastSale.date_from);
    try { sessionStorage.setItem("chica_last_sale", JSON.stringify(lastSale)); } catch (e) {}
    return lastSale;
  }
  function readSnapshot() {
    if (lastSale) return lastSale;
    try { lastSale = JSON.parse(sessionStorage.getItem("chica_last_sale") || "null"); } catch (e) {}
    return lastSale;
  }
  // Inject qr_slug (+ email/photo the React payload omits) into the Worker POST.
  if (!window.__chicaFetchWrapped && window.fetch) {
    window.__chicaFetchWrapped = 1;
    var origFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        if (/chicas-submit\..*workers\.dev\/submit/.test(url) && init && typeof init.body === "string") {
          var body = JSON.parse(init.body);
          if (body && body.title) {
            var snap = readSnapshot() || {};
            body.qr_slug = snap.qr_slug || qrSlug(body.title, body.date_from);
            body.sale_url = saleUrl(body.qr_slug);
            if (!body.email && snap.email) body.email = snap.email;
            if (optimizedPhoto && optimizedPhoto.dataUrl && optimizedPhoto.dataUrl.length <= 20000) {
              body.photo_data = optimizedPhoto.dataUrl;
              body.photo_data_meta = optimizedPhoto.width + "x" + optimizedPhoto.height + " " + optimizedPhoto.type;
            }
            init = Object.assign({}, init, { body: JSON.stringify(body) });
          }
        }
      } catch (e) { /* never block the submission */ }
      return origFetch.call(this, input, init);
    };
  }
  function addPhotoFile(form) {
    if (form.querySelector('[name="photo_file"]')) return;
    var wrap = document.createElement("div");
    wrap.className = "block";
    wrap.style.cssText = "display:block;margin-top:16px";
    wrap.innerHTML =
      '<label for="chica-f-photo_file" style="display:block;font-weight:600;margin-bottom:6px">' +
        (isEs() ? "Foto desde tu teléfono (opcional)" : "Photo from your phone (optional)") + '</label>' +
      '<input id="chica-f-photo_file" name="photo_file" type="file" accept="image/*" aria-describedby="chica-f-photo_file-help" style="width:100%;min-height:44px;font:inherit">' +
      '<span id="chica-f-photo_file-help" style="display:block;font-size:13px;margin-top:4px">' +
        (isEs() ? "Chica la reduce a máx. 1200px (WebP/JPEG) en tu teléfono antes de enviarla, para que cargue rápido."
                : "Chica shrinks it to max 1200px (WebP/JPEG) right on your phone before sending, so it loads fast on mobile data.") + '</span>' +
      '<p id="chica-photo-status" role="status" aria-live="polite" style="margin:6px 0 0;font-size:13px"></p>';
    var anchor = form.querySelector('[name="photo_url"]');
    var anchorWrap = anchor ? (anchor.closest("div") || anchor.parentNode) : null;
    if (anchorWrap && anchorWrap.parentNode) anchorWrap.parentNode.insertBefore(wrap, anchorWrap.nextSibling);
    else form.appendChild(wrap);
    var input = wrap.querySelector("input"), status = wrap.querySelector("#chica-photo-status");
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      optimizePhoto(file).then(function (out) {
        optimizedPhoto = out;
        var kb = Math.round(out.blob.size / 1024);
        status.textContent = (isEs() ? "Foto lista: " : "Photo ready: ") + out.width + "×" + out.height + ", " + kb + " KB (" + out.type.replace("image/", "").toUpperCase() + ")" +
          (out.dataUrl.length > 20000 ? (isEs() ? " — demasiado grande para adjuntar; pega un enlace arriba." : " — too large to attach; paste a photo link above instead.") : "");
      }).catch(function () {
        status.textContent = isEs() ? "No pudimos leer esa foto; pega un enlace arriba." : "We couldn't read that photo; paste a photo link above instead.";
      });
    });
  }
  function optimizePhoto(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var dims = fitDims(img.naturalWidth, img.naturalHeight, 1200);
          var canvas = document.createElement("canvas");
          canvas.width = dims.width; canvas.height = dims.height;
          canvas.getContext("2d").drawImage(img, 0, 0, dims.width, dims.height);
          URL.revokeObjectURL(url);
          var done = function (blob, type) {
            if (!blob) return reject(new Error("encode"));
            var reader = new FileReader();
            reader.onload = function () { resolve({ blob: blob, type: type, width: dims.width, height: dims.height, dataUrl: String(reader.result || "") }); };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          };
          if (canvas.toBlob) {
            canvas.toBlob(function (blob) {
              if (blob && blob.type === "image/webp") done(blob, "image/webp");
              else canvas.toBlob(function (jpg) { done(jpg, "image/jpeg"); }, "image/jpeg", 0.82);
            }, "image/webp", 0.82);
          } else reject(new Error("canvas"));
        } catch (e) { reject(e); }
      };
      img.onerror = reject;
      img.src = url;
    });
  }
  function loadQrLib() {
    return new Promise(function (resolve, reject) {
      if (window.qrcode) return resolve(window.qrcode);
      var base = location.pathname.indexOf("") === 0 ? "" : "";
      var s = document.createElement("script");
      s.src = base + "/js/vendor/qrcode.js?v=1";
      s.onload = function () { window.qrcode ? resolve(window.qrcode) : reject(new Error("qr")); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  /* Yard-sign topper design: Jay's template (2026-12-15) — cream ground,
     pink border w/ gold corners, navy title bar, tan date bar, circular
     Chica badge left, framed QR right with SCAN ME pills. */
  function fitFont(ctx, text, weight, maxSize, maxWidth) {
    var size = maxSize;
    while (size > 18) {
      ctx.font = weight + " " + size + "px Inter, system-ui, sans-serif";
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 4;
    }
    return size;
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fmtSaleDates(sale) {
    function parse(s) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
      return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    }
    var a = parse(sale.date_from), b = parse(sale.date_to);
    if (!a) return [sale.date_from, sale.date_to].filter(Boolean).join(" – ");
    var days = isEs() ? ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"] : ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    var mons = isEs() ? ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"]
                      : ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    if (b && b > a) {
      var sameMon = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
      return days[a.getDay()] + "–" + days[b.getDay()] + ", " + mons[a.getMonth()] + " " + a.getDate() +
        "–" + (sameMon ? "" : mons[b.getMonth()] + " ") + b.getDate();
    }
    return days[a.getDay()] + ", " + mons[a.getMonth()] + " " + a.getDate();
  }
  function drawTopper(sale) {
    return loadQrLib().then(function (qrcode) {
      var url = saleUrl(sale.qr_slug);
      var qr = qrcode(0, "M"); qr.addData(url); qr.make();
      var W = 1700, H = 1100; // half-letter landscape topper at 200dpi
      var PINK = "#d81b60", NAVY = "#14213d", CREAM = "#fdf6e0", TAN = "#ecd9a8", GOLD = "#c9a227";
      var canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);
      // Pink border + gold corner accents
      ctx.strokeStyle = PINK; ctx.lineWidth = 10; ctx.strokeRect(26, 26, W - 52, H - 52);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      [[26, 26, 1, 1], [W - 26, 26, -1, 1], [26, H - 26, 1, -1], [W - 26, H - 26, -1, -1]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0] + c[2] * 74, c[1] + c[3] * 16);
        ctx.lineTo(c[0] + c[2] * 16, c[1] + c[3] * 16);
        ctx.lineTo(c[0] + c[2] * 16, c[1] + c[3] * 74);
        ctx.stroke();
        ctx.fillStyle = GOLD;
        ctx.fillRect(c[0] + c[2] * 16 - (c[2] > 0 ? 0 : 22), c[1] + c[3] * 16 - (c[3] > 0 ? 0 : 22), 22, 22);
      });
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      // GARAGE SALE — huge pink, navy outline + offset shadow
      var head = "GARAGE SALE";
      var hs = fitFont(ctx, head, "900", 190, W - 190);
      ctx.font = "900 " + hs + "px Inter, system-ui, sans-serif";
      ctx.fillStyle = NAVY; ctx.fillText(head, W / 2 + 7, 128 + 7);
      ctx.lineWidth = 10; ctx.strokeStyle = NAVY; ctx.lineJoin = "round";
      ctx.strokeText(head, W / 2, 128);
      ctx.fillStyle = PINK; ctx.fillText(head, W / 2, 128);
      // Navy title bar — white uppercase sale title, shrinks to fit
      ctx.fillStyle = NAVY; ctx.fillRect(70, 222, W - 140, 82);
      var title = String(sale.title || "Garage sale").toUpperCase();
      fitFont(ctx, title, "800", 58, W - 220);
      ctx.fillStyle = "#fff"; ctx.fillText(title, W / 2, 265);
      // Tan date / hours / area bar
      ctx.fillStyle = TAN; ctx.fillRect(70, 312, W - 140, 56);
      var area = [sale.city, sale.zip ? "TX " + sale.zip : ""].filter(Boolean).join(", ");
      var meta = [fmtSaleDates(sale), sale.hours ? String(sale.hours).toUpperCase() : "", area.toUpperCase()]
        .filter(Boolean).join("  •  ");
      fitFont(ctx, meta, "700", 40, W - 220);
      ctx.fillStyle = NAVY; ctx.fillText(meta, W / 2, 341);
      // QR right — navy rounded frame, SCAN ME pills top + bottom
      var fx = 1020, fy = 420, fw = 600, fh = 560;
      ctx.fillStyle = "#fff"; roundRectPath(ctx, fx, fy, fw, fh, 42); ctx.fill();
      ctx.strokeStyle = NAVY; ctx.lineWidth = 9; roundRectPath(ctx, fx, fy, fw, fh, 42); ctx.stroke();
      var n = qr.getModuleCount(), qrSize = 470, cell = qrSize / n;
      var qx = fx + (fw - qrSize) / 2, qy = fy + (fh - qrSize) / 2;
      ctx.fillStyle = "#111";
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++)
        if (qr.isDark(r, c)) ctx.fillRect(qx + c * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
      var pill = isEs() ? "📱 ESCANÉAME" : "📱 SCAN ME";
      [fy, fy + fh].forEach(function (py) {
        ctx.font = "800 36px Inter, system-ui, sans-serif";
        var pw = ctx.measureText(pill).width + 56;
        ctx.fillStyle = NAVY; roundRectPath(ctx, fx + fw / 2 - pw / 2, py - 30, pw, 60, 16); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(pill, fx + fw / 2, py + 2);
      });
      // Left column: badge (drawn after image load) + scan copy
      var lx = 500;
      // Exact sign copy, set on two lines per template:
      // "SCAN FOR PHOTOS, HOURS & NEARBY SALES — CHICASMAP.COM"
      ctx.fillStyle = PINK;
      ctx.font = "900 64px Inter, system-ui, sans-serif";
      ctx.fillText("SCAN FOR PHOTOS,", lx, 838);
      ctx.fillText("HOURS & NEARBY SALES", lx, 910);
      ctx.fillStyle = NAVY; ctx.font = "900 54px Inter, system-ui, sans-serif";
      ctx.fillText("CHICASMAP.COM", lx, 978);
      var printed = url.replace("https://www.", "").split("?")[0];
      fitFont(ctx, printed, "500", 30, 840);
      ctx.fillStyle = "#444"; ctx.fillText(printed, lx, 1026);
      // Cut guidance
      ctx.fillStyle = "#8a7d5a"; ctx.font = "600 20px Inter, system-ui, sans-serif";
      ctx.fillText(isEs() ? "✂ Recorta por el borde rosa · pega sobre tu letrero" : "✂ Cut along pink border · tape to sign top", 560, H - 48);
      return new Promise(function (resolve) {
        // Circular Chica badge from /og.jpg (same-origin; topper still
        // downloads with a plain ring if the image fails)
        var bx = lx, by = 590, br = 185;
        function ring() {
          ctx.beginPath(); ctx.arc(bx, by, br, 0, 7);
          ctx.lineWidth = 34; ctx.strokeStyle = NAVY; ctx.stroke();
          // CHICASMAP.COM curved along the bottom of the ring
          var word = "CHICASMAP.COM", span = 1.7;
          ctx.fillStyle = "#fff"; ctx.font = "800 29px Inter, system-ui, sans-serif";
          for (var i = 0; i < word.length; i++) {
            var ang = Math.PI / 2 + span / 2 - (span * i) / (word.length - 1);
            ctx.save();
            ctx.translate(bx + Math.cos(ang) * (br - 2), by + Math.sin(ang) * (br - 2));
            ctx.rotate(ang - Math.PI / 2);
            ctx.fillText(word[i], 0, 0);
            ctx.restore();
          }
        }
        var img = new Image();
        img.onload = function () {
          try {
            ctx.save();
            ctx.beginPath(); ctx.arc(bx, by, br - 14, 0, 7); ctx.clip();
            ctx.fillStyle = "#fff"; ctx.fillRect(bx - br, by - br, br * 2, br * 2);
            // og.jpg: logo circle centered on black — crop tight to it
            var side = img.naturalHeight * 0.98;
            ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side,
              bx - (br - 14), by - (br - 14), (br - 14) * 2, (br - 14) * 2);
            ctx.restore();
          } catch (e) {}
          ring(); resolve(canvas);
        };
        img.onerror = function () { ring(); resolve(canvas); };
        img.src = (location.pathname.indexOf("") === 0 ? "" : "") + "/og.jpg";
      });
    });
  }
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var words = String(text).split(/\s+/), line = "", lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y); y += lineHeight; line = words[i];
        if (++lines >= maxLines - 1) break;
      } else line = test;
    }
    if (line && lines < maxLines) ctx.fillText(line, x, y);
    return y;
  }
  function addTopper(root) {
    if (document.getElementById("chica-qr-topper")) return;
    var sale = readSnapshot();
    if (!sale || !sale.title) return;
    var box = document.createElement("div");
    box.id = "chica-qr-topper";
    box.style.cssText = "margin-top:16px;padding:16px;border-radius:14px;background:#fff3fb;color:#4a0b41;border:2px dashed #c513af";
    box.innerHTML =
      '<div style="font-weight:800;font-size:16px;margin-bottom:8px">' +
        (isEs() ? "Imprime tu letrero con QR 🐾" : "Print your yard-sign QR topper 🐾") + '</div>' +
      '<p style="margin:0 0 12px;font-size:14px;line-height:1.45">' +
        (isEs() ? "Tu venta está en revisión. Este QR apunta a la página de tu venta y funcionará en cuanto se apruebe y salga en el mapa. Imprímelo y pégalo sobre tu letrero."
                : "Your sale is in review. This QR points to your sale's page and will work as soon as it's approved and on the map. Print it and tape it to the top of your yard sign.") + '</p>' +
      '<button type="button" data-track="action/qr-topper-download" style="display:inline-flex;align-items:center;min-height:48px;padding:10px 18px;border:0;border-radius:10px;background:#c513af;color:#fff;font-weight:800;font-size:15px;cursor:pointer">' +
        (isEs() ? "Descargar letrero QR imprimible" : "Download Printable Yard-Sign QR Topper") + '</button>' +
      '<p id="chica-topper-status" role="status" aria-live="polite" style="margin:8px 0 0;font-size:13px"></p>';
    root.appendChild(box);
    box.querySelector("button").addEventListener("click", function () {
      var status = box.querySelector("#chica-topper-status");
      status.textContent = isEs() ? "Generando…" : "Generating…";
      drawTopper(sale).then(function (canvas) {
        canvas.toBlob(function (blob) {
          if (!blob) { status.textContent = isEs() ? "Algo salió mal; inténtalo otra vez." : "Something went wrong; please try again."; return; }
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "chicasmap-yard-sign-qr-topper.png";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
          status.textContent = isEs() ? "¡Descargado! Imprímelo en media hoja y recorta por la línea." : "Downloaded! Print it on a half sheet and cut along the dashed line.";
        }, "image/png");
      }).catch(function () {
        status.textContent = isEs() ? "No pudimos generar el QR; inténtalo otra vez." : "We couldn't generate the QR; please try again.";
      });
    });
  }

  /* ---- Worker delivery (2026-12-17 fix) ----
     The shipped React chunk only saved to localStorage and showed success;
     form-intake.js was never loaded on this page, so sellers' listings were
     lost. This capture-phase handler owns delivery: it stops the React
     handler, POSTs to the chicas-submit Worker, and only shows success
     after the Worker confirms. localStorage is a backup written after
     Worker success, never the delivery path. */
  var INTAKE = "https://chicas-submit.mr-jsciaraffa.workers.dev/submit";
  var sending = false;
  function showFormError(form, msg) {
    var box = form.querySelector("#chica-submit-error");
    if (!box) {
      box = document.createElement("p");
      box.id = "chica-submit-error";
      box.setAttribute("role", "alert");
      box.style.cssText = "margin:16px 0;padding:12px 14px;border-radius:12px;background:#fdecec;color:#7a1010;font-weight:600";
      var btn = form.querySelector('button[type="submit"], input[type="submit"]');
      if (btn && btn.parentNode) btn.parentNode.insertBefore(box, btn);
      else form.appendChild(box);
    }
    box.textContent = msg;
    box.scrollIntoView({ block: "center" });
  }
  if (document.addEventListener) document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (!form.querySelector('[name="title"]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (sending) return;
    var fd = new FormData(form);
    function val(n) { return String(fd.get(n) || "").trim(); }
    var es = isEs();
    var title = val("title");
    var house = val("house_number"), street = val("street_name"), city = val("city"), zip = val("zip");
    var address = val("address") || [house, street, city, "TX", zip].filter(Boolean).join(", ");
    var dateFrom = val("date_from") || val("start");
    var dateTo = val("date_to") || val("end") || dateFrom;
    var email = val("email");
    var photoUrl = val("photo_url");
    var permit = val("permit_status");
    function fail(msg) { showFormError(form, msg); }
    if (!title) return fail(es ? "Ponle un título a tu venta." : "Please give your sale a title.");
    if (form.querySelector('[name="house_number"]') && (!house || !street || !city || !/^\d{5}$/.test(zip)))
      return fail(es ? "Escribe la dirección completa: número, calle, ciudad y ZIP de 5 dígitos." : "Enter the complete sale address: house number, street name, city, and 5-digit ZIP code.");
    if (!address) return fail(es ? "Escribe la dirección de la venta." : "Please enter the sale address.");
    if (!dateFrom) return fail(es ? "Elige la fecha de inicio de tu venta." : "Please add the date your sale starts.");
    if (dateTo < dateFrom) return fail(es ? "La fecha final no puede ser antes de la inicial." : "The end date cannot be before the start date.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      return fail(es ? "Escribe un correo válido para tu confirmación." : "Please enter a valid contact email for your confirmation.");
    if (form.querySelector('[name="permit_status"]') && !permit)
      return fail(es ? "Responde la pregunta del permiso antes de enviar." : "Please answer the permit question before submitting.");
    if (photoUrl && !/^https?:\/\//i.test(photoUrl))
      return fail(es ? "El enlace de foto debe empezar con https:// o http://." : "Enter a valid public photo link beginning with https:// or http://.");
    var cats = [];
    fd.forEach(function (v, k) { if (k.indexOf("cat-") === 0) cats.push(k.slice(4)); });
    var snap = snapshotForm(form);
    var payload = {
      _subject: "[Chicas Map] New sale tip: " + title,
      _honey: val("_honey"),
      title: title, address: address,
      house_number: house, street_name: street, city: city, zip: zip,
      type: val("type") || "garage",
      date_from: dateFrom, date_to: dateTo, start: dateFrom, end: dateTo,
      hours: val("hours"), details: val("details"), email: email,
      categories: cats, photo_url: photoUrl, permit_status: permit,
      qr_slug: snap.qr_slug, sale_url: saleUrl(snap.qr_slug),
      source_url: location.href, captured_at: new Date().toISOString()
    };
    var btn = form.querySelector('button[type="submit"], input[type="submit"]');
    var btnText = btn ? btn.textContent : "";
    sending = true;
    if (btn) { btn.disabled = true; btn.textContent = es ? "Enviando…" : "Sending…"; }
    var oldErr = form.querySelector("#chica-submit-error");
    if (oldErr) oldErr.remove();
    fetch(INTAKE, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        if (res.ok && body && body.ok) {
          try {
            var backup = JSON.parse(localStorage.getItem("chicas-map-submissions") || "[]");
            backup.push(Object.assign({}, payload, { worker_id: body.id || null, at: new Date().toISOString() }));
            localStorage.setItem("chicas-map-submissions", JSON.stringify(backup));
          } catch (err) {}
          document.dispatchEvent(new CustomEvent("chicas-submit-ok", { detail: { id: body.id || null } }));
          var panel = document.createElement("div");
          panel.setAttribute("role", "status");
          panel.style.cssText = "margin-top:24px;padding:24px;border-radius:16px;background:#fff3fb;color:#4a0b41";
          panel.innerHTML = "<h2 style=\"margin:0 0 8px;font-size:24px\">" + (es ? "Ya la tengo. 🐾" : "I've got it. 🐾") + "</h2>" +
            "<p style=\"margin:0;line-height:1.5\">" + (es
              ? "Chica recibió tu venta y está en revisión. Todavía no está en el mapa; te avisaremos por correo cuando se apruebe y salga tu pin."
              : "Chica received your sale and it's in review. It's not on the map yet; we'll email you when it's approved and your pin goes live.") + "</p>";
          form.replaceWith(panel);
          addNext(panel);
        } else {
          document.dispatchEvent(new CustomEvent("chicas-submit-failed", { detail: { error: (body && body.error) || res.status, status: res.status } }));
          fail((body && body.error) || (es
            ? "No pudimos enviar tu venta. No se envió nada; revisa tus datos e inténtalo otra vez."
            : "We couldn't send your sale. Nothing was submitted; please check your entries and try again."));
        }
      });
    }).catch(function () {
      document.dispatchEvent(new CustomEvent("chicas-submit-failed", { detail: { error: "network", status: 0 } }));
      fail(es
        ? "Hubo un problema de conexión y tu venta no se envió. Revisa tu conexión e inténtalo otra vez."
        : "There was a connection problem and your sale was not sent. Please check your connection and try again.");
    }).finally(function () {
      sending = false;
      if (btn && document.contains(btn)) { btn.disabled = false; btn.textContent = btnText; }
    });
  }, true);
  window.__chicaTopper = { slugify: slugifyTopper, qrSlug: qrSlug, saleUrl: saleUrl, fitDims: fitDims, UTM: UTM };

  function addNext(root) {
    if (document.getElementById("chica-next-steps")) return;
    var p = document.createElement("p");
    p.id = "chica-next-steps";
    p.style.cssText = "margin-top:12px;padding:12px 14px;border-radius:12px;background:#fff3fb;color:#4a0b41;font-weight:500";
    p.textContent = isEs() ? "Lo que sigue: Chica revisa cada venta, casi siempre en un día. Cuando se aprueba, tu pin sale en chicasmap.com/map y en la lista del fin. ¡Comparte el mapa con tus vecinos para que lleguen! 🐾" : "What happens next: Chica sniffs out every sale, usually within a day. Once it's approved, your pin shows up on chicasmap.com/map and in the weekend list. Share the map with your neighbors so they come by! 🐾";
    root.appendChild(p);
    addTopper(root);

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
        '<a data-track="action/spotlight-boost-engage" data-track-detail="boost" href="' + PAY + '" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;min-height:40px;padding:8px 16px;border-radius:10px;background:#c513af;color:#fff;font-weight:800;text-decoration:none">' + payLabel + '</a>' +
        '<a data-track="action/spotlight-boost-engage" data-track-detail="boost" href="' + CLAIM + '" style="display:inline-flex;align-items:center;min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid #5a534c;color:#f3eee4;text-decoration:none">' + moreLabel + '</a>' +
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
      addPhotoFile(form);
      if (!form.__chicaSnap) { form.__chicaSnap = 1; form.addEventListener("submit", function () { snapshotForm(form); }, true); }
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
