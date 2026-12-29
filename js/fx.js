/* Space scenery */
(function () {
  const rnd = (i) => Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1;
  function alien(c, x, y) {
    c.fillStyle = "#4ade80"; c.fillRect(x - 6, y - 8, 12, 10); c.fillRect(x - 4, y + 2, 8, 6);
    c.fillRect(x - 8, y - 13, 3, 5); c.fillRect(x + 5, y - 13, 3, 5);
    c.fillStyle = "#052e16"; c.fillRect(x - 4, y - 5, 3, 4); c.fillRect(x + 1, y - 5, 3, 4);
  }
  window.CloudSpace = function (c, W, H, alt, t) {
    const a = Math.min(1, (alt - 0.3) / 0.4);
    if (a <= 0) return;
    c.save();
    c.globalAlpha = a;
    for (let i = 0; i < 80; i++) {
      c.fillStyle = i % 9 ? "#fff" : "#fde047";
      const s = rnd(i + 7) < 0.15 ? 3 : 2;
      c.fillRect(rnd(i) * W, rnd(i + 99) * H * 0.65, s, s);
    }
    [[0.2, 0.22, "#c084fc"], [0.82, 0.4, "#38bdf8"]].forEach(([gx, gy, col], g) => {
      c.fillStyle = col;
      for (let i = 0; i < 160; i++) { // pixel spiral galaxy
        const r = (i % 80) * 0.8, q = r * 0.09 + (i < 80 ? 0 : Math.PI) + t * 0.08 + g;
        c.fillRect(gx * W + Math.cos(q) * r + rnd(i) * 6, gy * H + Math.sin(q) * r * 0.45 + rnd(i + 3) * 4, 3, 3);
      }
    });
    const x = ((t * 45) % (W + 200)) - 100, y = H * 0.18 + Math.sin(t * 2) * 12;
    c.fillStyle = "rgba(190,242,100,.22)";
    c.beginPath(); c.moveTo(x - 10, y + 8); c.lineTo(x + 10, y + 8); c.lineTo(x + 26, y + 60); c.lineTo(x - 26, y + 60); c.fill();
    c.fillStyle = "#67e8f9"; c.fillRect(x - 14, y - 18, 28, 16);
    alien(c, x, y - 5);
    c.fillStyle = "#94a3b8"; c.fillRect(x - 34, y - 2, 68, 8); c.fillRect(x - 22, y + 6, 44, 5);
    c.fillStyle = "#f43f5e"; for (let i = -28; i <= 24; i += 13) c.fillRect(x + i, y, 4, 4);
    alien(c, W * 0.1 + Math.sin(t * 0.7) * 20, H * 0.45 + Math.cos(t) * 14);
    alien(c, W * 0.9 + Math.cos(t * 0.6) * 18, H * 0.16 + Math.sin(t * 1.3) * 12);
    c.restore();
  };

})();
