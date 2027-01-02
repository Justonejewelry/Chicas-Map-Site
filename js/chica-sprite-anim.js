/* Chica Sprite Sheet Animation
   Smooth frame-based animation using a single transparent sprite sheet.
   Starts within 1.5s. Random sequences with clean exits.
*/
(function () {
  if (window.__chicaAnimLoaded) return;
  window.__chicaAnimLoaded = true;

  const SHEET = "/images/chica-sprite.png";
  const FRAME_H = 400;
  // Approximate frame widths from generation (total 4222)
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

  const style = document.createElement("style");
  style.textContent = `
    #chica-anim {
      position: fixed;
      z-index: 40;
      pointer-events: none;
      height: 200px;
      width: 200px;
      background: url("${SHEET}") no-repeat;
      background-size: auto 200px;
      opacity: 0;
      will-change: transform, opacity, background-position;
      filter: drop-shadow(0 8px 16px rgba(0,0,0,.35));
      transition: opacity .35s ease;
    }
    #chica-anim.visible { opacity: 1; }
    #chica-anim.exit-down {
      animation: chicaExitDown 1.1s cubic-bezier(.4,0,.2,1) forwards;
    }
    @keyframes chicaExitDown {
      0% { transform: translateY(0) scale(1); }
      40% { transform: translateY(40px) scale(1.05); }
      100% { transform: translateY(120vh) scale(.9); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  const el = document.createElement("div");
  el.id = "chica-anim";
  document.body.appendChild(el);

  function setFrame(i) {
    const f = FRAMES[i % FRAMES.length];
    const scale = 200 / FRAME_H;
    el.style.width = (f.w * scale) + "px";
    el.style.backgroundPosition = `-${f.x * scale}px 0`;
  }

  function placeBehind(selector, offsetX = 20, offsetY = -10) {
    const target = document.querySelector(selector);
    if (!target) return { x: window.innerWidth - 220, y: window.innerHeight - 280 };
    const r = target.getBoundingClientRect();
    return { x: r.right - 100 + offsetX, y: r.top + offsetY };
  }

  const sequences = [
    { name: "peek-list", frames: [0,0,0,2,0], timings: [700,500,400,300,400], place: () => placeBehind("#home-add-sale"), dur: 3200 },
    { name: "sniff-weekend", frames: [1,1,0,1], timings: [600,500,350,450], place: () => placeBehind("#home-weekend"), dur: 3100 },
    { name: "wink-bottom", frames: [2,2,0,2], timings: [500,400,300,500], place: () => ({ x: window.innerWidth * 0.35, y: window.innerHeight - 140 }), dur: 3000 },
    { name: "map-jump", frames: [3,8,3,0], timings: [280,320,280,400], place: () => {
      const m = document.querySelector("#chica-home-mini-map, .frame");
      if (!m) return { x: window.innerWidth * 0.45, y: 240 };
      const r = m.getBoundingClientRect();
      return { x: r.left + r.width * 0.55, y: r.top + 20 };
    }, dur: 2800 },
    { name: "run-across", frames: [4,4,4,4], timings: [180,160,180,160], place: () => ({ x: -180, y: window.innerHeight - 180 }), dur: 3600, move: true },
    { name: "crawl-tilt", frames: [5,5,2,5], timings: [220,200,280,220], place: () => ({ x: -180, y: window.innerHeight - 160 }), dur: 3800, move: true }
  ];

  let busy = false;
  function play() {
    if (busy) return;
    busy = true;
    const seq = sequences[Math.floor(Math.random() * sequences.length)];
    const pos = seq.place();
    el.style.left = pos.x + "px";
    el.style.top = pos.y + "px";
    el.className = "visible";
    setFrame(seq.frames[0]);

    let step = 0;
    function nextFrame() {
      step++;
      if (step < seq.frames.length) {
        setFrame(seq.frames[step]);
        const delay = (seq.timings && seq.timings[step]) || 400;
        setTimeout(nextFrame, delay);
      }
    }
    const firstDelay = (seq.timings && seq.timings[0]) || 400;
    setTimeout(nextFrame, firstDelay);

    if (seq.move) {
      el.style.transition = "left 4s linear";
      requestAnimationFrame(() => { el.style.left = (window.innerWidth + 100) + "px"; });
    }

    setTimeout(() => {
      el.classList.remove("visible");
      el.classList.add("exit-down");
      setTimeout(() => {
        el.className = "";
        el.style.opacity = "0";
        el.style.transition = "";
        busy = false;
        schedule();
      }, 1200);
    }, seq.dur);
  }

  function schedule() {
    setTimeout(play, 6000 + Math.random() * 12000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(play, 1500));
  } else {
    setTimeout(play, 1500);
  }
})();
