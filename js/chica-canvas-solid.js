/* Chica Canvas Animation — solid opaque dog, clean motion
   Background fully transparent. Chica drawn at full opacity.
   Starts in 1.5s. Longer holds. No see-through blending.
*/
(function () {
  if (window.__chicaAnimLoaded) return;
  window.__chicaAnimLoaded = true;

  const SHEET_URL = "/images/chica-sprite-clean.png";
  const FRAME_H = 400;
  const FRAMES = [
    { x: 0, w: 400, name: "peek" },
    { x: 400, w: 400, name: "sniff" },
    { x: 800, w: 400, name: "wink" },
    { x: 1200, w: 400, name: "jump" },
    { x: 1600, w: 711, name: "run" },
    { x: 2311, w: 711, name: "crawl" },
    { x: 3022, w: 400, name: "between" },
    { x: 3422, w: 400, name: "cape" },
    { x: 3822, w: 400, name: "mapjump" }
  ];

  const canvas = document.createElement("canvas");
  canvas.id = "chica-anim";
  canvas.width = 240;
  canvas.height = 220;
  canvas.style.cssText = `
    position:fixed; z-index:45; pointer-events:none;
    width:240px; height:220px; opacity:0;
    filter:drop-shadow(0 10px 18px rgba(0,0,0,.4));
    transition:opacity .45s ease, left .6s ease, top .6s ease;
  `;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const sheet = new Image();
  sheet.crossOrigin = "anonymous";
  let ready = false;
  sheet.onload = () => { ready = true; };
  sheet.src = SHEET_URL;

  function drawFrame(i) {
    if (!ready) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const f = FRAMES[i % FRAMES.length];
    const scale = 200 / FRAME_H;
    const dw = f.w * scale;
    const dh = 200;
    const dx = (canvas.width - dw) / 2;
    const dy = 10;
    ctx.globalAlpha = 1;
    ctx.drawImage(sheet, f.x, 0, f.w, FRAME_H, dx, dy, dw, dh);
  }

  function placeBehind(sel, ox = 10, oy = -20) {
    const el = document.querySelector(sel);
    if (!el) return { x: window.innerWidth - 260, y: window.innerHeight - 280 };
    const r = el.getBoundingClientRect();
    return { x: r.right - 120 + ox, y: r.top + oy };
  }

  const sequences = [
    { frames: [0, 0, 2, 0], timings: [1600, 1200, 900, 1000], place: () => placeBehind("#home-add-sale") },
    { frames: [1, 1, 0, 1], timings: [1400, 1100, 800, 1000], place: () => placeBehind("#home-weekend") },
    { frames: [2, 2, 0, 2], timings: [1200, 900, 700, 1100], place: () => ({ x: window.innerWidth * 0.32, y: window.innerHeight - 180 }) },
    { frames: [3, 8, 3], timings: [700, 800, 700], place: () => {
      const m = document.querySelector("#chica-home-mini-map, .frame");
      if (!m) return { x: window.innerWidth * 0.42, y: 200 };
      const r = m.getBoundingClientRect();
      return { x: r.left + r.width * 0.52, y: r.top + 5 };
    }},
    { frames: [4, 4, 4], timings: [500, 450, 500], place: () => ({ x: -220, y: window.innerHeight - 200 }), move: true },
    { frames: [5, 5, 2, 5], timings: [600, 550, 700, 600], place: () => ({ x: -220, y: window.innerHeight - 170 }), move: true }
  ];

  let busy = false;
  function play() {
    if (busy || !ready) { setTimeout(play, 300); return; }
    busy = true;
    const seq = sequences[Math.floor(Math.random() * sequences.length)];
    const pos = seq.place();
    canvas.style.left = pos.x + "px";
    canvas.style.top = pos.y + "px";
    canvas.style.opacity = "1";

    let step = 0;
    function show() {
      drawFrame(seq.frames[step]);
      step++;
      if (step < seq.frames.length) {
        setTimeout(show, seq.timings[step - 1] || 800);
      }
    }
    show();

    if (seq.move) {
      setTimeout(() => {
        canvas.style.transition = "left 5.5s linear";
        canvas.style.left = (window.innerWidth + 60) + "px";
      }, 200);
    }

    const total = seq.timings.reduce((a, b) => a + b, 0) + 600;
    setTimeout(() => {
      canvas.style.opacity = "0";
      setTimeout(() => {
        canvas.style.transition = "opacity .45s ease, left .6s ease, top .6s ease";
        busy = false;
        schedule();
      }, 500);
    }, total);
  }

  function schedule() {
    setTimeout(play, 7000 + Math.random() * 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(play, 1200));
  } else {
    setTimeout(play, 1200);
  }
})();
