/* Chica Video Animation — ONLY this sequence
   Transparent background. Solid dog. Plays the provided video frames.
*/
(function () {
  if (window.__chicaAnimLoaded) return;
  window.__chicaAnimLoaded = true;

  const SHEET = "/images/chica-best-sprite.png";
  const FRAME_W = 180;
  const FRAME_H = 320;
  const TOTAL_FRAMES = 32;

  const canvas = document.createElement("canvas");
  canvas.id = "chica-anim";
  canvas.width = FRAME_W;
  canvas.height = FRAME_H;
  canvas.style.cssText = `
    position:fixed; z-index:2; pointer-events:none;
    width:112px; height:auto; opacity:0;
    filter:drop-shadow(0 8px 14px rgba(0,0,0,.35));
    transition:opacity .4s ease;
  `;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const sheet = new Image();
  sheet.crossOrigin = "anonymous";
  let ready = false;
  sheet.onload = () => { ready = true; };
  sheet.src = SHEET;

  function draw(frame) {
    if (!ready) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.drawImage(sheet, frame * FRAME_W, 0, FRAME_W, FRAME_H, 0, 0, FRAME_W, FRAME_H);
  }

  function place() {
    // Keep Chica fully inside the mini-map so she never covers the action cards.
    const frame = document.querySelector("#chica-home-mini-map .frame");
    if (!frame) return null;
    const r = frame.getBoundingClientRect();
    const mobile = window.matchMedia("(max-width: 640px)").matches;
    const maxWidth = mobile ? 96 : 112;
    const fitWidth = Math.max(56, (r.height - 12) * FRAME_W / FRAME_H);
    const width = Math.min(maxWidth, fitWidth);
    canvas.style.width = width + "px";
    const height = width * FRAME_H / FRAME_W;
    return {
      x: Math.max(r.left + 4, r.right - width - 8),
      y: Math.max(r.top + 4, r.bottom - height - 6)
    };
  }

  function positionCanvas() {
    if (canvas.style.opacity === "0") return;
    const pos = place();
    if (!pos) return;
    canvas.style.left = pos.x + "px";
    canvas.style.top = pos.y + "px";
  }
  window.addEventListener("scroll", positionCanvas, { passive: true });
  window.addEventListener("resize", positionCanvas);

  let busy = false;
  function play() {
    if (busy || !ready) { setTimeout(play, 200); return; }
    busy = true;
    const pos = place();
    if (!pos) { busy = false; return; }
    canvas.style.left = pos.x + "px";
    canvas.style.top = pos.y + "px";
    canvas.style.opacity = "1";

    let frame = 0;
    const fps = 8;
    const interval = setInterval(() => {
      draw(frame);
      frame++;
      if (frame >= TOTAL_FRAMES) {
        clearInterval(interval);
        setTimeout(() => {
          canvas.style.opacity = "0";
          setTimeout(() => {
            busy = false;
            schedule();
          }, 400);
        }, 200);
      }
    }, 1000 / fps);
  }

  function schedule() {
    setTimeout(play, 5000 + Math.random() * 8000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(play, 1000));
  } else {
    setTimeout(play, 1000);
  }
})();
