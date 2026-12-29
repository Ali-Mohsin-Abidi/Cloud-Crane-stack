/* Tiny Heroes (CraftPix Pink, Owlet & Dude Monster sprites): climb blocks, jump, comment & glide */
(function () {
  const HERO_SETS = [
    { name: "Pink", idle: "assets/heroes/Pink_Monster_Idle_4.png", climb: "assets/heroes/Pink_Monster_Climb_4.png", jump: "assets/heroes/Pink_Monster_Jump_8.png", run: "assets/heroes/Pink_Monster_Run_6.png", parachute: "#f43f5e" },
    { name: "Owlet", idle: "assets/heroes/Owlet_Monster_Idle_4.png", climb: "assets/heroes/Owlet_Monster_Climb_4.png", jump: "assets/heroes/Owlet_Monster_Jump_8.png", run: "assets/heroes/Owlet_Monster_Run_6.png", parachute: "#38bdf8" },
    { name: "Dude", idle: "assets/heroes/Dude_Monster_Idle_4.png", climb: "assets/heroes/Dude_Monster_Climb_4.png", jump: "assets/heroes/Dude_Monster_Jump_8.png", run: "assets/heroes/Dude_Monster_Run_6.png", parachute: "#f59e0b" }
  ];

  const loaded = HERO_SETS.map((h) => {
    const out = { name: h.name, parachute: h.parachute };
    ["idle", "climb", "jump", "run"].forEach((k) => {
      const img = new Image();
      img.src = h[k];
      out[k] = img;
    });
    return out;
  });

  const FRAME_COUNTS = { idle: 4, climb: 4, jump: 8, run: 6 };
  const LINES = [
    "Nice tower!",
    "So high!!",
    "Don't drop it!",
    "Wheee!",
    "Stack master!",
    "Watch the wind!",
    "Go go go!",
    "Tiny hero here!"
  ];

  let act = null;
  let wait = 8; // First hero appears quickly after floor 2+
  let lastType = -1;
  let lastHero = -1;

  function drawHeroFrame(ctx, hero, animKey, frameFloat, x, y, size, flip) {
    const img = hero[animKey];
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const count = FRAME_COUNTS[animKey] || 4;
    const fw = Math.floor(img.naturalWidth / count);
    const fh = img.naturalHeight;
    const fi = Math.floor(frameFloat) % count;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, fi * fw, 0, fw, fh, Math.round(-size / 2), Math.round(-size), size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.restore();
    return true;
  }

  function drawSpeechBubble(ctx, text, x, y, W) {
    ctx.save();
    ctx.font = "900 11px system-ui, sans-serif";
    const tw = ctx.measureText(text).width;
    const pw = tw + 16;
    const ph = 22;
    const cx = Math.max(pw / 2 + 10, Math.min(W - pw / 2 - 10, Math.round(x)));
    // Keep strictly below HUD (y >= 66) so comments never clip behind top buttons
    const cy = Math.max(66, Math.round(y));
    const bx = Math.round(cx - pw / 2);
    const by = Math.round(cy - ph / 2);

    // Drop shadow + speech pill
    ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
    ctx.beginPath();
    ctx.roundRect(bx, by + 3, pw, ph, 8);
    ctx.fill();

    ctx.fillStyle = "#fef9c3";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, pw, ph, 8);
    ctx.fill();
    ctx.stroke();

    // Small downward speech tail
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.moveTo(cx - 4, by + ph - 1);
    ctx.lineTo(cx, by + ph + 5);
    ctx.lineTo(cx + 4, by + ph - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  function draw(ctx, game, dt) {
    if (game.paused || game.phase !== "playing") {
      act = null;
      return;
    }
    const W = game.width;
    const H = game.height;
    if (!act) {
      if (game.score < 2 || (wait -= dt) > 0) return;
      lastType = lastType === 0 ? 1 : 0;
      lastHero = (lastHero + 1) % loaded.length;
      act = {
        type: lastType, // 0 = glider fly-by, 1 = block climber & cheerer
        hero: loaded[lastHero],
        t: 0,
        text: LINES[Math.floor(Math.random() * LINES.length)],
        dir: Math.random() < 0.5 ? 1 : -1
      };
      wait = 18 + Math.random() * 18;
    }

    const a = act;
    const t = (a.t += dt);
    const size = 42;

    ctx.save();
    if (a.type === 0) {
      // Hero soaring past on a retro mini glider, shouting comments!
      const p = t / 8.5;
      const x = a.dir > 0 ? -70 + p * (W + 140) : W + 70 - p * (W + 140);
      const y = H * 0.34 + Math.sin(t * 2.2) * 16;

      // Glider wing canopy
      ctx.save();
      ctx.translate(x, y - 34);
      ctx.fillStyle = a.hero.parachute;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.lineTo(0, -14);
      ctx.lineTo(26, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-4, 14);
      ctx.moveTo(12, 2);
      ctx.lineTo(4, 14);
      ctx.stroke();
      ctx.restore();

      drawHeroFrame(ctx, a.hero, "jump", t * 6, x, y + 6, size, a.dir < 0);

      if (t > 1.8 && t < 4.2) {
        drawSpeechBubble(ctx, a.text, x, y - 58, W);
      } else if (t > 5.2 && t < 7.4) {
        drawSpeechBubble(ctx, LINES[(a.text.length + 2) % LINES.length], x, y - 58, W);
      }
      if (p >= 1) act = null;
    } else {
      // Hero climbs straight up the stacked tower, cheers on the ledge, then parachutes off!
      const top = game.stack[game.stack.length - 1];
      if (!top) {
        act = null;
        ctx.restore();
        return;
      }
      const topY = game.worldToScreenY(top.y);
      const startY = Math.min(H - 20, topY + 240);
      const sideX = top.x + a.dir * (top.w / 2 + 12);

      if (t < 3.6) {
        // Climbing upward along the block facade
        const p = t / 3.6;
        const y = startY + (topY - startY) * p;
        drawHeroFrame(ctx, a.hero, "climb", t * 7, sideX, y + 10, size, a.dir > 0);
      } else if (t < 6.4) {
        // Perched on top edge waving & commenting!
        const hop = Math.abs(Math.sin((t - 3.6) * 6)) * 10;
        const px = top.x + a.dir * Math.max(8, top.w / 2 - 14);
        drawHeroFrame(ctx, a.hero, t < 5.0 ? "jump" : "idle", t * 7, px, topY - hop + 2, size, a.dir > 0);
        const bubbleY = topY - size - hop - 14 < 76 ? topY + 28 : topY - size - hop - 14;
        drawSpeechBubble(ctx, a.text, px, bubbleY, W);
      } else {
        // Parachutes away into the breeze
        const e = t - 6.4;
        const px = top.x + a.dir * (top.w / 2 + e * 52);
        const py = topY - 12 - Math.sin(Math.min(1, e) * Math.PI * 0.5) * 26 + Math.max(0, e - 0.5) * 48;

        ctx.save();
        ctx.fillStyle = a.hero.parachute;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py - 46, 22, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px - 16, py - 46);
        ctx.lineTo(px - 6, py - 24);
        ctx.moveTo(px + 16, py - 46);
        ctx.lineTo(px + 6, py - 24);
        ctx.stroke();
        ctx.restore();

        drawHeroFrame(ctx, a.hero, "idle", t * 5, px, py + 4, size, a.dir < 0);
        if (py > H + 60 || e > 6.5) act = null;
      }
    }
    ctx.restore();
  }

  window.CloudGuests = { draw };
})();
