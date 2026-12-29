/* Branching cracks, flying chips and a physical shatter for the PLAY button */
(function () {
  const rand = (a) => (Math.random() - 0.5) * a;
  function crack(svg, x, y, angle, steps, width) {
    let d = "M" + x + " " + y;
    for (let i = 0; i < steps; i++) {
      angle += rand(1.1);
      x += Math.cos(angle) * (7 + rand(5)); y += Math.sin(angle) * (7 + rand(5));
      d += " L" + x.toFixed(1) + " " + y.toFixed(1);
      if (i === 2 && width > 1.5) crack(svg, x, y, angle + (Math.random() < 0.5 ? 1 : -1), 4, width * 0.55);
    }
    [["rgba(255,255,255,.8)", 1], ["#2b1205", 0]].forEach(([color, off]) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      p.setAttribute("transform", "translate(" + off + " " + off + ")");
      p.style.cssText = "fill:none;stroke:" + color + ";stroke-width:" + width;
      svg.appendChild(p);
      const len = p.getTotalLength();
      p.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], 120);
    });
  }
  function piece(el, x, y, delay) {
    document.body.appendChild(el);
    el.animate([
      { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
      { transform: `translate(${x * 0.5}px,${y - 30}px) rotate(${x}deg)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${x}px,${y + 260}px) rotate(${x * 3}deg)`, opacity: 0 }
    ], { duration: 800 + delay, easing: "cubic-bezier(.3,.1,.7,1)", fill: "forwards" }).onfinish = () => el.remove();
  }
  window.CloudBreak = function (btn, hit) {
    if (!btn) return;
    const svg = btn.querySelector("svg"), r = btn.getBoundingClientRect();
    svg.setAttribute("preserveAspectRatio", "none");
    const cx = hit === 1 ? 55 : 125;
    for (let i = 0; i < 5; i++) crack(svg, cx, 28, i * 1.26 + rand(0.6), 8, 2.4);
    for (let i = 0; i < 10; i++) {
      const c = document.createElement("i");
      c.style.cssText = `position:fixed;z-index:9999;pointer-events:none;width:${4 + Math.random() * 6}px;height:${4 + Math.random() * 5}px;background:#f59e0b;left:${r.left + r.width * cx / 180}px;top:${r.top + r.height / 2}px`;
      piece(c, rand(180), rand(60), 0);
    }
    if (hit < 3) return;
    const xs = [0, 27, 49, 73, 100], mid = xs.map(() => 50 + rand(36));
    for (let i = 0; i < 4; i++) {
      for (let row = 0; row < 2; row++) {
        const s = btn.cloneNode(true);
        s.removeAttribute("id");
        s.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        const a = xs[i], b = xs[i + 1], top = row ? [mid[i], mid[i + 1]] : [0, 0], bot = row ? [100, 100] : [mid[i], mid[i + 1]];
        s.style.cssText = `position:fixed;margin:0;z-index:9998;pointer-events:none;animation:none;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;clip-path:polygon(${a}% ${top[0]}%,${b}% ${top[1]}%,${b}% ${bot[1]}%,${a}% ${bot[0]}%)`;
        piece(s, (i - 1.5) * 70 + rand(40), row ? 20 : -40, Math.random() * 200);
      }
    }
    btn.style.visibility = "hidden";
  };
})();
