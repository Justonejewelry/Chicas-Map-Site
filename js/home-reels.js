/* Chica's Map homepage reels.
   Loads the published reel catalog and plays the self-hosted MP4 files.
   No Facebook iframe dependency.
*/
(function () {
  if (window.__chicaHomeReelsV7) return;
  window.__chicaHomeReelsV7 = true;

  var prefix = location.pathname.indexOf("/") === 0 ? "" : "";
  function path(p) { return prefix + p; }
  function isHome() {
    if (document.documentElement.hasAttribute("data-home-static")) return true;
    var p = (location.pathname || "/").replace(/\/+$/, "") || "/";
    return p === prefix || p === prefix + "/index.html" || p === "/";
  }
  function isSpanish() {
    return String(document.documentElement.lang || "").toLowerCase().indexOf("es") === 0;
  }
  function duration(seconds) {
    var n = Math.max(0, Math.round(Number(seconds) || 0));
    var m = Math.floor(n / 60);
    var s = n % 60;
    return m ? m + ":" + String(s).padStart(2, "0") : n + " sec";
  }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var modal;
  var returnFocus;
  function closePlayer() {
    if (!modal) return;
    var video = modal.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.querySelectorAll("source").forEach(function (s) { s.remove(); });
      video.load();
    }
    modal.hidden = true;
    document.body.style.overflow = "";
    if (returnFocus && returnFocus.focus) returnFocus.focus();
  }
  function ensureModal() {
    if (modal) return modal;
    modal = el("div", "chica-reel-modal");
    modal.id = "chica-reel-modal";
    modal.hidden = true;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", isSpanish() ? "Reproductor de reels de Chica" : "Chica reel player");
    var scrim = el("button", "chica-reel-scrim");
    scrim.type = "button";
    scrim.setAttribute("aria-label", isSpanish() ? "Cerrar video" : "Close video");
    scrim.addEventListener("click", closePlayer);
    var panel = el("div", "chica-reel-panel");
    var top = el("div", "chica-reel-modal-top");
    var title = el("h3", "chica-reel-modal-title");
    title.id = "chica-reel-modal-title";
    modal.setAttribute("aria-labelledby", title.id);
    var close = el("button", "chica-reel-close", isSpanish() ? "Cerrar ✕" : "Close ✕");
    close.type = "button";
    close.addEventListener("click", closePlayer);
    top.append(title, close);
    var stage = el("div", "chica-reel-stage");
    var hint = el("p", "chica-reel-hint", isSpanish() ? "Si el video no inicia, toca reproducir." : "If the video doesn't start, tap play.");
    panel.append(top, stage, hint);
    modal.append(scrim, panel);
    document.body.appendChild(modal);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal && !modal.hidden) closePlayer();
    });
    return modal;
  }
  function playReel(reel, button) {
    var d = ensureModal();
    returnFocus = button;
    d.querySelector(".chica-reel-modal-title").textContent = reel.title || "Chica reel";
    var stage = d.querySelector(".chica-reel-stage");
    stage.textContent = "";
    var video = el("video", "chica-reel-video");
    video.controls = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("preload", "auto");
    video.setAttribute("poster", path(reel.poster || ""));
    video.setAttribute("aria-label", reel.title || "Chica reel");
    var source = document.createElement("source");
    source.src = path(reel.content_url || "");
    source.type = "video/mp4";
    video.appendChild(source);
    video.addEventListener("error", function () {
      var hint = d.querySelector(".chica-reel-hint");
      hint.textContent = isSpanish() ? "No se pudo cargar el video. Ábrelo en la página del reel." : "The video couldn't load here. Open the reel page instead.";
      hint.appendChild(document.createTextNode(" "));
      var link = el("a", "", isSpanish() ? "Abrir reel" : "Open reel page");
      link.href = path("/reels/" + encodeURIComponent(reel.slug) + "/");
      hint.appendChild(link);
    }, { once: true });
    stage.appendChild(video);
    d.querySelector(".chica-reel-hint").textContent = isSpanish() ? "Toca el video para pausar o reproducir." : "Tap the video to pause or play.";
    d.hidden = false;
    document.body.style.overflow = "hidden";
    d.querySelector(".chica-reel-close").focus();
    var attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(function () {
        d.querySelector(".chica-reel-hint").textContent = isSpanish() ? "Toca reproducir para iniciar el video." : "Tap play to start the video.";
      });
    }
  }
  function addStyles() {
    if (document.getElementById("chica-home-reels-v7-css")) return;
    var style = el("style");
    style.id = "chica-home-reels-v7-css";
    style.textContent =
      "#chica-home-reels{max-width:1152px;margin:34px auto 12px;padding:28px 20px 34px;border-top:1px solid var(--line,rgba(255,255,255,.12))}" +
      "#chica-home-reels .chica-reels-head{display:flex;align-items:end;justify-content:space-between;gap:14px;margin:0 0 16px}" +
      "#chica-home-reels h2{margin:0;font:800 clamp(22px,3vw,28px)/1.15 Syne,Inter,system-ui,sans-serif}" +
      "#chica-home-reels .chica-reels-sub{margin:6px 0 0;color:var(--muted,#aaa);font-size:14px}" +
      "#chica-home-reels .chica-reels-all{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 15px;border:1px solid var(--line,#444);border-radius:999px;color:var(--ink,#fff);font-weight:750;text-decoration:none;white-space:nowrap}" +
      "#chica-home-reels .chica-reels-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}" +
      "#chica-home-reels .chica-reel-card{display:flex;flex-direction:column;min-width:0;padding:0;overflow:hidden;text-align:left;border:1px solid var(--line,#393939);border-radius:17px;background:var(--card,#1a1714);color:var(--ink,#fff);cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.16);transition:transform .18s ease,border-color .18s ease}" +
      "#chica-home-reels .chica-reel-card:hover{transform:translateY(-3px);border-color:#c513af}" +
      "#chica-home-reels .chica-reel-thumb{position:relative;display:block;aspect-ratio:9/16;overflow:hidden;background:#080808}" +
      "#chica-home-reels .chica-reel-thumb img{display:block;width:100%;height:100%;object-fit:cover}" +
      "#chica-home-reels .chica-reel-playmark{position:absolute;left:50%;top:50%;width:54px;height:54px;display:grid;place-items:center;transform:translate(-50%,-50%);border:1px solid #ffffffa8;border-radius:50%;background:#c513afed;color:white;font-size:24px;box-shadow:0 6px 22px #0008}" +
      "#chica-home-reels .chica-reel-info{display:block;padding:11px 12px 13px}" +
      "#chica-home-reels .chica-reel-title{display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;font:750 14px/1.3 Inter,system-ui,sans-serif;min-height:36px}" +
      "#chica-home-reels .chica-reel-date{display:block;margin-top:6px;color:var(--muted,#aaa);font-size:12px}" +
      "#chica-reel-modal{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px}" +
      "#chica-reel-modal[hidden]{display:none}" +
      "#chica-reel-modal .chica-reel-scrim{position:absolute;inset:0;width:100%;height:100%;border:0;background:rgba(0,0,0,.82);cursor:pointer}" +
      "#chica-reel-modal .chica-reel-panel{position:relative;z-index:1;width:min(100%,480px);max-height:94dvh;overflow:auto;padding:12px;border:1px solid #ffffff30;border-radius:20px;background:#141414;box-shadow:0 20px 70px #000b}" +
      "#chica-reel-modal .chica-reel-modal-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}" +
      "#chica-reel-modal .chica-reel-modal-title{margin:0;font:750 16px/1.25 Inter,system-ui,sans-serif;color:#fff}" +
      "#chica-reel-modal .chica-reel-close{min-height:42px;padding:0 14px;border:1px solid #ffffff40;border-radius:999px;background:#242424;color:#fff;font-weight:750;cursor:pointer}" +
      "#chica-reel-modal .chica-reel-stage{display:flex;justify-content:center;overflow:hidden;border-radius:14px;background:#000}" +
      "#chica-reel-modal .chica-reel-video{display:block;width:auto;max-width:100%;height:auto;max-height:76dvh;aspect-ratio:9/16;object-fit:contain;background:#000}" +
      "#chica-reel-modal .chica-reel-hint{margin:9px 2px 0;color:#c9c1b8;font-size:13px;text-align:center}" +
      "#chica-reel-modal .chica-reel-hint a{color:#f3b8eb;font-weight:750}" +
      "@media(max-width:760px){#chica-home-reels .chica-reels-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#chica-home-reels{padding-left:14px;padding-right:14px}}" +
      "@media(max-width:520px){#chica-home-reels .chica-reels-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#chica-home-reels .chica-reels-head{align-items:flex-start;flex-direction:column}#chica-home-reels .chica-reels-all{min-height:40px}}" +
      "@media(prefers-reduced-motion:reduce){#chica-home-reels .chica-reel-card{transition:none}}";
    document.head.appendChild(style);
  }
  function render(reels) {
    if (!isHome() || document.getElementById("chica-home-reels")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var section = el("section");
    section.id = "chica-home-reels";
    section.setAttribute("data-chica-keep", "1");
    section.setAttribute("aria-label", isSpanish() ? "Videos recientes de Chica" : "Latest Chica reels");
    var heading = el("div", "chica-reels-head");
    var textWrap = el("div");
    textWrap.append(
      el("h2", "", isSpanish() ? "Los reels más recientes de Chica" : "Chica's latest reels"),
      el("p", "chica-reels-sub", isSpanish() ? "Videos nuevos, reproducidos aquí mismo." : "Fresh videos, playing right here on Chica's Map.")
    );
    var all = el("a", "chica-reels-all", isSpanish() ? "Ver todos los reels →" : "See all reels →");
    all.href = path("/reels/");
    heading.append(textWrap, all);
    var grid = el("div", "chica-reels-grid");
    reels.slice(0, 8).forEach(function (reel) {
      var card = el("button", "chica-reel-card");
      card.type = "button";
      card.setAttribute("aria-label", (isSpanish() ? "Reproducir: " : "Play: ") + reel.title);
      var thumb = el("span", "chica-reel-thumb");
      var img = document.createElement("img");
      img.loading = "lazy";
      img.decoding = "async";
      img.src = path(reel.poster || "");
      img.alt = "";
      img.width = 360;
      img.height = 640;
      var play = el("span", "chica-reel-playmark", "▶");
      play.setAttribute("aria-hidden", "true");
      thumb.append(img, play);
      var info = el("span", "chica-reel-info");
      info.append(el("span", "chica-reel-title", reel.title || "Chica reel"));
      var when = reel.posted_at || reel.upload_date;
      var dateText = "";
      if (when) {
        var date = new Date(when);
        if (!isNaN(date.getTime())) dateText = date.toLocaleDateString(isSpanish() ? "es-US" : "en-US", { month: "short", day: "numeric", year: "numeric" });
      }
      info.append(el("span", "chica-reel-date", dateText + (dateText && reel.duration_s ? " · " : "") + (reel.duration_s ? duration(reel.duration_s) : "")));
      card.append(thumb, info);
      card.addEventListener("click", function () { playReel(reel, card); });
      grid.appendChild(card);
    });
    section.append(heading, grid);
    main.appendChild(section);
  }
  function showUnavailable() {
    if (!isHome() || document.getElementById("chica-home-reels")) return;
    var main = document.querySelector("main");
    if (!main) return;
    var section = el("section");
    section.id = "chica-home-reels";
    section.setAttribute("data-chica-keep", "1");
    section.append(
      el("h2", "", isSpanish() ? "Reels de Chica" : "Chica's reels"),
      el("p", "", isSpanish() ? "Mira todos los videos en nuestra página de reels." : "Browse all videos on the reels page.")
    );
    var link = el("a", "chica-reels-all", isSpanish() ? "Ver todos los reels →" : "See all reels →");
    link.href = path("/reels/");
    section.appendChild(link);
    main.appendChild(section);
  }
  function run() {
    if (!isHome() || document.getElementById("chica-home-reels")) return;
    addStyles();
    fetch(path("/data/reels.json") + "?v=20261212", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Reel catalog returned " + response.status);
        return response.json();
      })
      .then(function (data) {
        var reels = Array.isArray(data.reels) ? data.reels.filter(function (r) {
          return r && r.posted === true && r.content_url && r.poster && r.slug;
        }) : [];
        reels.sort(function (a, b) {
          return new Date(b.posted_at || b.upload_date || 0) - new Date(a.posted_at || a.upload_date || 0);
        });
        if (!reels.length) throw new Error("No published reels in catalog");
        render(reels);
      })
      .catch(function () { showUnavailable(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();