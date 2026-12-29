/* Cloud Crane Stack - 2D Canvas Renderer */
(function () {
  const POWERUP_META = {
    slow: { color: "#38bdf8", glow: "rgba(56, 189, 248, 0.65)", icon: "❄", label: "Slow Time" },
    wide: { color: "#34d399", glow: "rgba(52, 211, 153, 0.65)", icon: "↔", label: "Wide Load" },
    magnet: { color: "#c084fc", glow: "rgba(192, 132, 252, 0.7)", icon: "🧲", label: "Magnet" },
    safety: { color: "#2dd4bf", glow: "rgba(45, 212, 191, 0.65)", icon: "🛡", label: "Safety Net" },
    double: { color: "#fbbf24", glow: "rgba(251, 191, 36, 0.7)", icon: "2×", label: "Double Coins" }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerpColor(c1, c2, t) {
    const k = clamp(t, 0, 1);
    const r = Math.round(lerp(c1[0], c2[0], k));
    const g = Math.round(lerp(c1[1], c2[1], k));
    const b = Math.round(lerp(c1[2], c2[2], k));
    return `rgb(${r},${g},${b})`;
  }

  const cityImageCache = {};
  function getCityBgImage(src) {
    if (!src) return null;
    if (cityImageCache[src]) return cityImageCache[src];
    const img = new Image();
    img.src = src;
    cityImageCache[src] = img;
    return img;
  }

  function createBackgroundData() {
    const clouds = [];
    for (let i = 0; i < 10; i++) {
      clouds.push({
        x: Math.random(),
        y: Math.random() * 0.85,
        size: 0.65 + Math.random() * 0.9,
        speed: 0.004 + Math.random() * 0.008,
        layer: i % 2
      });
    }

    const stars = [];
    for (let i = 0; i < 90; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.95,
        r: 0.7 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.5
      });
    }

    const cityFar = [];
    const cityNear = [];
    let x = 0;
    while (x < 1.2) {
      const w = 0.04 + Math.random() * 0.05;
      cityFar.push({ x, w, h: 0.1 + Math.random() * 0.22 });
      x += w * 0.92;
    }
    x = 0;
    while (x < 1.2) {
      const w = 0.05 + Math.random() * 0.07;
      cityNear.push({
        x,
        w,
        h: 0.08 + Math.random() * 0.18,
        litSeed: Math.floor(Math.random() * 1000)
      });
      x += w * 0.94;
    }

    // Distant wind streaks
    const windStreaks = [];
    for (let i = 0; i < 14; i++) {
      windStreaks.push({
        x: Math.random(),
        y: 0.12 + Math.random() * 0.78,
        len: 28 + Math.random() * 44,
        speed: 0.55 + Math.random() * 0.65
      });
    }

    // Background pixel pedestrians strolling behind the tower base
    const pedestrians = [];
    const shirtColors = ["#38bdf8", "#f43f5e", "#a855f7", "#34d399", "#fb923c", "#facc15"];
    for (let i = 0; i < 8; i++) {
      pedestrians.push({
        x: Math.random(),
        speed: (0.018 + Math.random() * 0.022) * (i % 2 === 0 ? 1 : -1),
        shirt: shirtColors[i % shirtColors.length],
        phase: Math.random() * Math.PI * 2
      });
    }

    return { clouds, stars, cityFar, cityNear, windStreaks, pedestrians };
  }

  function drawBlockPattern(ctx, x, y, w, h, skin, p) {
    const own = skin.pattern === "house" || skin.pattern === "windows";
    if (!own || w < 18) drawMotif(ctx, x, y, w, h, skin, p);
    else drawFacade(ctx, x, y, w, h, p, Math.max(0, skin.palettes.indexOf(p)));
    // Shared depth: side light, cornice, ledge shadow
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, "rgba(255,255,255,.16)");
    g.addColorStop(0.55, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(15,23,42,.24)");
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = p.top; ctx.fillRect(x - 1, y, w + 2, 3);
    ctx.fillStyle = "rgba(15,23,42,.35)";
    ctx.fillRect(x, y + 3, w, 2); ctx.fillRect(x, y + h - 2, w, 2);
  }

  // style 0: residential, 1: office, 2: skyscraper
  function drawFacade(ctx, x, y, w, h, p, style) {
    ctx.fillStyle = p.main; ctx.fillRect(x, y, w, h);
    if (style === 0) {
      ctx.fillStyle = "rgba(15,23,42,.13)";
      for (let r = 7; r < h; r += 5) ctx.fillRect(x, y + r, w, 1);
    }
    const bay = [20, 15, 10][style];
    const n = Math.max(1, Math.floor((w - 6) / bay));
    const step = (w - 6) / n;
    const ww = step - (style === 2 ? 3 : 5);
    const wy = y + 7, wh = Math.max(4, h - (style === 2 ? 10 : 13));
    for (let i = 0; i < n; i++) {
      const wx = x + 3 + i * step + (step - ww) / 2;
      const lit = (i * 7 + style * 3) % 5 < 2;
      ctx.fillStyle = "#1e293b"; ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
      ctx.fillStyle = lit ? "#fde68a" : "#38638f"; ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = "rgba(255,255,255,.45)";
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + ww * 0.6, wy);
      ctx.lineTo(wx, wy + wh * 0.6); ctx.fill();
      ctx.fillStyle = "#1e293b";
      if (style !== 2) ctx.fillRect(wx + ww / 2 - 0.5, wy, 1, wh);
      if (style === 0) { ctx.fillStyle = "#f8fafc"; ctx.fillRect(wx - 2, wy + wh + 1, ww + 4, 2); }
    }
  }

  function drawMotif(ctx, x, y, w, h, skin, palette) {
    // Base fill
    ctx.fillStyle = palette.main;
    ctx.fillRect(x, y, w, h);

    // Top highlight bevel
    ctx.fillStyle = palette.top;
    ctx.fillRect(x, y, w, Math.max(4, h * 0.22));

    // Bottom shadow bevel
    ctx.fillStyle = palette.dark;
    ctx.fillRect(x, y + h - Math.max(4, h * 0.2), w, Math.max(4, h * 0.2));

    // Side subtle shading
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(x, y, 4, h);
    ctx.fillRect(x + w - 4, y, 4, h);

    if (w < 18) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 3, y + 3, Math.max(0, w - 6), Math.max(0, h - 6));
    ctx.clip();

    const pat = skin.pattern;
    if (pat === "house") {
      // Original pixel-art apartment facade: red wall, mortar lines, roof ledge & two arched windows
      // Subtle pixel brick mortar texture
      ctx.fillStyle = "rgba(69, 10, 10, 0.25)";
      for (let by = y + Math.floor(h * 0.3); by < y + h - 4; by += 8) {
        ctx.fillRect(x, by, w, 1.5);
        for (let bx = x + ((by % 16 === 0) ? 10 : 2); bx < x + w; bx += 18) {
          ctx.fillRect(bx, by, 1.5, 8);
        }
      }

      // Roof ledge overhang trim
      ctx.fillStyle = palette.ledge || "#7f1d1d";
      ctx.fillRect(x, y, w, Math.max(4, h * 0.16));
      ctx.fillStyle = palette.trim || "#f8fafc";
      ctx.fillRect(x, y + Math.max(4, h * 0.16), w, 2);

      // Anchor TWO arched windows around block center using FIXED pixel sizes (crops cleanly when sliced, NEVER stretches!)
      const winW = Math.min(24, Math.max(16, Math.round(h * 0.62)));
      const winH = Math.max(14, Math.round(h * 0.56));
      const winGap = Math.max(12, Math.round(winW * 0.65));
      const center = x + w / 2;
      const winY = y + h - winH - Math.max(3, Math.round(h * 0.12));
      const winPositions = [
        Math.round(center - winGap / 2 - winW),
        Math.round(center + winGap / 2)
      ];

      for (let wi = 0; wi < 2; wi++) {
        const wx = winPositions[wi];
        const archR = winW / 2;

        // Crisp dark window frame
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(wx + archR, winY + archR, archR + 2, Math.PI, 0);
        ctx.rect(wx - 2, winY + archR, winW + 4, Math.max(2, winH - archR + 2));
        ctx.fill();

        // Glass interior (dark cozy slate by default — lights up warm gold in Section 2!)
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(wx + archR, winY + archR, archR, Math.PI, 0);
        ctx.rect(wx, winY + archR, winW, Math.max(1, winH - archR));
        ctx.fill();

        // Sky reflection tint on unlit pane
        ctx.fillStyle = "rgba(186, 230, 253, 0.35)";
        ctx.fillRect(wx + 2, winY + archR - 2, Math.max(2, winW * 0.32), Math.max(2, winH - archR));

        // Inner pixel muntin crossbars
        ctx.fillStyle = palette.trim || "#f8fafc";
        ctx.fillRect(Math.round(wx + archR - 1), winY + 2, 2, winH - 2);
        ctx.fillRect(wx + 1, Math.round(winY + archR), winW - 2, 2);

        // Window sill ledge
        ctx.fillStyle = palette.trim || "#f8fafc";
        ctx.fillRect(wx - 3, winY + winH, winW + 6, 3);
      }
    } else if (pat === "windows") {
      const step = 18;
      ctx.fillStyle = palette.window;
      for (let wx = x + 9; wx < x + w - 9; wx += step) {
        ctx.fillRect(wx, y + h * 0.34, 9, h * 0.32);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(wx, y + h * 0.34, 3, h * 0.18);
        ctx.fillStyle = palette.window;
      }
    } else if (pat === "bricks") {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(x, y + h * 0.5, w, 2);
      for (let bx = x + 16; bx < x + w; bx += 22) {
        ctx.fillRect(bx, y + 2, 2, h * 0.5);
        ctx.fillRect(bx - 10, y + h * 0.5, 2, h * 0.5);
      }
    } else if (pat === "stripes") {
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      for (let sx = x - h; sx < x + w + h; sx += 16) {
        ctx.beginPath();
        ctx.moveTo(sx, y + h);
        ctx.lineTo(sx + 8, y + h);
        ctx.lineTo(sx + 8 + h * 0.6, y);
        ctx.lineTo(sx + h * 0.6, y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (pat === "arches") {
      ctx.fillStyle = palette.window;
      for (let ax = x + 14; ax < x + w - 8; ax += 20) {
        ctx.beginPath();
        ctx.arc(ax, y + h * 0.68, 5, Math.PI, 0);
        ctx.fillRect(ax - 5, y + h * 0.68, 10, h * 0.2);
        ctx.fill();
      }
    } else if (pat === "diamonds") {
      ctx.fillStyle = palette.window;
      ctx.globalAlpha = 0.72;
      for (let dx = x + 14; dx < x + w - 6; dx += 20) {
        ctx.beginPath();
        ctx.moveTo(dx, y + h * 0.26);
        ctx.lineTo(dx + 6, y + h * 0.5);
        ctx.lineTo(dx, y + h * 0.74);
        ctx.lineTo(dx - 6, y + h * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (pat === "stars") {
      ctx.fillStyle = palette.window;
      for (let stx = x + 14; stx < x + w - 8; stx += 22) {
        ctx.beginPath();
        ctx.arc(stx, y + h * 0.48, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(stx + 8, y + h * 0.64, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.window;
      }
    }
    ctx.restore();

    // Subtle crisp outline
    ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function drawBlock(ctx, b, screenY, skin, time) {
    const squash = b.squash || 0;
    const scaleX = 1 + squash * 0.14;
    const scaleY = 1 - squash * 0.22;
    const cx = b.x;
    const bottomY = screenY + b.h;
    const drawW = b.w * scaleX;
    const drawH = b.h * scaleY;
    const x = cx - drawW / 2;
    const y = bottomY - drawH;
    const depthX = Math.min(11, Math.max(6, drawH * 0.28));
    const depthY = Math.min(9, Math.max(5, drawH * 0.22));

    ctx.save();
    if (b.angle) {
      ctx.translate(cx, bottomY - drawH / 2);
      ctx.rotate(b.angle);
      ctx.translate(-cx, -(bottomY - drawH / 2));
    }

    const palette = skin.palettes[b.paletteIdx % skin.palettes.length];
    if (b.isBase) {
      // 3D extruded top face
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + depthX, y - depthY);
      ctx.lineTo(x + drawW + depthX, y - depthY);
      ctx.lineTo(x + drawW, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3D right side face
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(x + drawW, y);
      ctx.lineTo(x + drawW + depthX, y - depthY);
      ctx.lineTo(x + drawW + depthX, y + drawH - depthY);
      ctx.lineTo(x + drawW, y + drawH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#334155";
      ctx.fillRect(x, y, drawW, drawH);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(x, y, drawW, 7);
      ctx.fillStyle = "#f59e0b";
      for (let hx = x + 6; hx < x + drawW - 10; hx += 22) {
        ctx.fillRect(hx, y + 10, 10, 4);
      }
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, drawW, drawH);
    } else if (b.powerUp) {
      const meta = POWERUP_META[b.powerUp];
      const pulse = 0.5 + 0.5 * Math.sin(time * 7);

      // 3D extruded top face (bright metal cap)
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + depthX, y - depthY);
      ctx.lineTo(x + drawW + depthX, y - depthY);
      ctx.lineTo(x + drawW, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 3D right side face (deep shade)
      ctx.fillStyle = "rgba(15,23,42,0.42)";
      ctx.beginPath();
      ctx.moveTo(x + drawW, y);
      ctx.lineTo(x + drawW + depthX, y - depthY);
      ctx.lineTo(x + drawW + depthX, y + drawH - depthY);
      ctx.lineTo(x + drawW, y + drawH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Outer glowing crate body
      ctx.shadowColor = meta.color;
      ctx.shadowBlur = 10 + pulse * 14;
      ctx.fillStyle = meta.color;
      ctx.fillRect(x, y, drawW, drawH);
      ctx.shadowBlur = 0;

      // Inner recessed bevel panel
      ctx.fillStyle = "rgba(255,255,255,0.34)";
      ctx.fillRect(x + 2, y + 2, drawW - 4, 4);
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      ctx.fillRect(x + 2, y + drawH - 6, drawW - 4, 4);
      ctx.strokeStyle = "rgba(15,23,42,0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 5, y + 5, Math.max(2, drawW - 10), Math.max(2, drawH - 10));

      // Shimmering diagonal gloss sweep clipped inside block
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, Math.max(0, drawW - 4), Math.max(0, drawH - 4));
      ctx.clip();
      const sweep = ((time * 90) % (drawW + 80)) - 40;
      ctx.fillStyle = "rgba(255,255,255,0.32)";
      ctx.beginPath();
      ctx.moveTo(x + sweep, y);
      ctx.lineTo(x + sweep + 14, y);
      ctx.lineTo(x + sweep + 2, y + drawH);
      ctx.lineTo(x + sweep - 12, y + drawH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 4 crisp corner bolts / rivets
      ctx.fillStyle = "#0f172a";
      const rOff = 5;
      if (drawW >= 24) {
        ctx.fillRect(x + rOff, y + rOff, 3, 3);
        ctx.fillRect(x + drawW - rOff - 3, y + rOff, 3, 3);
        ctx.fillRect(x + rOff, y + drawH - rOff - 3, 3, 3);
        ctx.fillRect(x + drawW - rOff - 3, y + drawH - rOff - 3, 3, 3);
      }

      // Crisp dark-framed center emblem plate
      const badgeW = Math.min(34, Math.max(22, drawW * 0.45));
      const badgeH = Math.max(18, drawH - 10);
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(cx - badgeW / 2, y + (drawH - badgeH) / 2, badgeW, badgeH, 5);
      ctx.fill();
      ctx.stroke();

      // Center icon
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(meta.icon, cx, y + drawH / 2 + 0.5);

      // Tiny corner sparkle star pulsing on top-left & bottom-right
      if (pulse > 0.45) {
        ctx.fillStyle = "#fef9c3";
        ctx.fillRect(x - 2, y + 2, 4, 4);
        ctx.fillRect(x + drawW - 2, y + drawH - 6, 4, 4);
      }

      // Outer crisp arcade outline
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(x, y, drawW, drawH);
    } else {
      // 3D extruded top face (brighter)
      ctx.fillStyle = palette.top;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + depthX, y - depthY);
      ctx.lineTo(x + drawW + depthX, y - depthY);
      ctx.lineTo(x + drawW, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.24)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 3D extruded right side face (darker for depth)
      ctx.fillStyle = palette.dark;
      ctx.beginPath();
      ctx.moveTo(x + drawW, y);
      ctx.lineTo(x + drawW + depthX, y - depthY);
      ctx.lineTo(x + drawW + depthX, y + drawH - depthY);
      ctx.lineTo(x + drawW, y + drawH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crisp front face with skin pattern
      drawBlockPattern(ctx, x, y, drawW, drawH, skin, palette);
    }

    ctx.restore();
  }

  function drawSkyAndParallax(ctx, width, height, altProgress, bg, time, cityTheme) {
    const theme = cityTheme || window.CloudSkins.getCityTheme("usa");
    // Sky stops: City Morning (0) -> Afternoon/Sunset (0.38) -> Twilight (0.68) -> Space (1.0)
    let topC, midC, botC;
    if (altProgress < 0.38) {
      const t = altProgress / 0.38;
      topC = lerpColor(theme.skyTop, [124, 58, 237], t);
      midC = lerpColor(theme.skyMid, [249, 115, 22], t);
      botC = lerpColor(theme.skyBot, [254, 215, 170], t);
    } else if (altProgress < 0.68) {
      const t = (altProgress - 0.38) / 0.3;
      topC = lerpColor([124, 58, 237], [15, 23, 42], t);
      midC = lerpColor([249, 115, 22], [67, 56, 202], t);
      botC = lerpColor([254, 215, 170], [190, 24, 93], t);
    } else {
      const t = (altProgress - 0.68) / 0.32;
      topC = lerpColor([15, 23, 42], [2, 6, 23], t);
      midC = lerpColor([67, 56, 202], [15, 23, 42], t);
      botC = lerpColor([190, 24, 93], [30, 27, 75], t);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, topC);
    grad.addColorStop(0.55, midC);
    grad.addColorStop(1, botC);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Crisp pixel-art city backdrop image from d:\cloud-crane-stack assets!
    const bgImg = theme.bgImage ? getCityBgImage(theme.bgImage) : null;
    const cityImgAlpha = clamp(1 - (altProgress - 0.36) / 0.36, 0, 1);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0 && cityImgAlpha > 0.02) {
      const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
      const drawW = Math.max(width, height * imgAspect);
      const drawH = drawW / imgAspect;
      const drawX = (width - drawW) / 2;
      const parallaxDrop = altProgress * height * 0.95;
      const drawY = height - drawH + parallaxDrop;

      ctx.save();
      ctx.globalAlpha = cityImgAlpha;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgImg, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
      ctx.imageSmoothingEnabled = true;
      ctx.restore();
    }

    // Stars (fade in above 0.45)
    if (altProgress > 0.42) {
      const starAlpha = clamp((altProgress - 0.42) / 0.38, 0, 1);
      for (let i = 0; i < bg.stars.length; i++) {
        const s = bg.stars[i];
        const tw = 0.45 + 0.55 * Math.sin(time * s.speed + s.phase);
        ctx.fillStyle = `rgba(255,255,255,${(starAlpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sun (day/sunset) -> Cratered Moon (twilight/space)
    const sunX = width * 0.8;
    const sunY = lerp(height * 0.22, height * 0.88, clamp(altProgress * 1.4, 0, 1));
    if (altProgress < 0.72) {
      const sunAlpha = clamp(1 - (altProgress - 0.42) / 0.25, 0, 1);
      ctx.save();
      ctx.globalAlpha = sunAlpha;
      const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 72);
      sg.addColorStop(0, "rgba(254, 249, 195, 0.98)");
      sg.addColorStop(0.4, "rgba(253, 224, 71, 0.55)");
      sg.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (altProgress > 0.42) {
      const moonAlpha = clamp((altProgress - 0.42) / 0.3, 0, 1);
      const mx = width * 0.78;
      const my = lerp(height * 0.48, height * 0.22, moonAlpha);
      ctx.save();
      ctx.globalAlpha = moonAlpha;
      const mg = ctx.createRadialGradient(mx, my, 12, mx, my, 64);
      mg.addColorStop(0, "rgba(241, 245, 249, 0.95)");
      mg.addColorStop(0.45, "rgba(203, 213, 225, 0.38)");
      mg.addColorStop(1, "rgba(203, 213, 225, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 64, 0, Math.PI * 2);
      ctx.fill();
      // Crisp moon disc + craters
      ctx.fillStyle = "#f1f5f9";
      ctx.beginPath();
      ctx.arc(mx, my, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(mx - 8, my - 6, 6, 0, Math.PI * 2);
      ctx.arc(mx + 10, my + 5, 5, 0, Math.PI * 2);
      ctx.arc(mx + 2, my + 12, 3.5, 0, Math.PI * 2);
      ctx.arc(mx - 12, my + 8, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Clouds (parallax down as tower rises, tinted by city theme)
    const cloudFade = clamp(1 - (altProgress - 0.6) / 0.35, 0, 1);
    if (cloudFade > 0.02) {
      for (let i = 0; i < bg.clouds.length; i++) {
        const c = bg.clouds[i];
        const drift = (c.x + time * c.speed) % 1.3 - 0.15;
        const cx = drift * width;
        const cy = ((c.y * height + altProgress * height * (c.layer === 0 ? 0.5 : 0.9)) % (height * 1.15));
        const r = 24 * c.size * (c.layer === 0 ? 0.8 : 1.05);

        ctx.save();
        ctx.globalAlpha = cloudFade;
        ctx.fillStyle = altProgress > 0.3 ? "rgba(255, 237, 213, 0.48)" : theme.cloudColor;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.85, cy + r * 0.12, r * 0.72, 0, Math.PI * 2);
        ctx.arc(cx - r * 0.82, cy + r * 0.18, r * 0.66, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Distant City Skyline (drops below screen smoothly as we climb)
    const cityShift = altProgress * height * 1.45;
    if (cityShift < height * 0.58) {
      // Far silhouettes
      ctx.fillStyle = altProgress > 0.35 ? "rgba(30, 27, 75, 0.55)" : theme.farColor;
      for (let i = 0; i < bg.cityFar.length; i++) {
        const b = bg.cityFar[i];
        const bh = b.h * height;
        ctx.fillRect(b.x * width, height - bh + cityShift * 0.65, b.w * width + 1, bh + 40);
      }

      // Iconic city landmark silhouette behind tower
      const lx = width * 0.24;
      const lBase = height + cityShift * 0.7;
      ctx.save();
      ctx.fillStyle = altProgress > 0.35 ? "rgba(15, 23, 42, 0.7)" : theme.nearColor;
      if (theme.landmark === "tokyo_tower") {
        ctx.fillStyle = "rgba(220, 38, 38, 0.62)";
        ctx.beginPath();
        ctx.moveTo(lx - 26, lBase);
        ctx.lineTo(lx - 6, lBase - 140);
        ctx.lineTo(lx, lBase - 210);
        ctx.lineTo(lx + 6, lBase - 140);
        ctx.lineTo(lx + 26, lBase);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fillRect(lx - 14, lBase - 78, 28, 12);
        ctx.fillRect(lx - 10, lBase - 122, 20, 8);
      } else if (theme.landmark === "eiffel") {
        ctx.beginPath();
        ctx.moveTo(lx - 34, lBase);
        ctx.quadraticCurveTo(lx - 10, lBase - 80, lx - 3, lBase - 205);
        ctx.lineTo(lx + 3, lBase - 205);
        ctx.quadraticCurveTo(lx + 10, lBase - 80, lx + 34, lBase);
        ctx.closePath();
        ctx.fill();
      } else if (theme.landmark === "dome") {
        ctx.fillStyle = "rgba(194, 65, 12, 0.52)";
        ctx.fillRect(lx - 48, lBase - 96, 96, 96);
        ctx.beginPath();
        ctx.arc(lx, lBase - 96, 30, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(lx - 2, lBase - 142, 4, 20);
        ctx.beginPath();
        ctx.arc(lx - 38, lBase - 96, 12, Math.PI, 0);
        ctx.arc(lx + 38, lBase - 96, 12, Math.PI, 0);
        ctx.fill();
      } else {
        // Classic Empire-style stepped skyscraper
        ctx.fillRect(lx - 22, lBase - 160, 44, 160);
        ctx.fillRect(lx - 14, lBase - 188, 28, 28);
        ctx.fillRect(lx - 3, lBase - 222, 6, 34);
      }
      ctx.restore();

      // Near silhouettes with city-specific architectural details
      ctx.fillStyle = altProgress > 0.35 ? "rgba(15, 23, 42, 0.82)" : theme.nearColor;
      for (let i = 0; i < bg.cityNear.length; i++) {
        const b = bg.cityNear[i];
        const bh = b.h * height;
        const bx = b.x * width;
        const by = height - bh + cityShift;
        const bw = b.w * width + 1;
        ctx.fillRect(bx, by, bw, bh + 40);

        // City-specific roofline details
        if (theme.id === "usa" && i % 3 === 0) {
          // Rooftop setback & spire
          ctx.fillRect(bx + bw * 0.22, by - 14, bw * 0.56, 14);
          ctx.fillRect(bx + bw * 0.48, by - 28, 3, 14);
        } else if (theme.id === "tokyo" && i % 2 === 0) {
          // Glowing neon accent band
          ctx.fillStyle = i % 4 === 0 ? "rgba(56, 189, 248, 0.72)" : "rgba(244, 114, 182, 0.72)";
          ctx.fillRect(bx + 3, by + 12, bw - 6, 4);
          ctx.fillStyle = altProgress > 0.35 ? "rgba(15, 23, 42, 0.82)" : theme.nearColor;
        } else if (theme.id === "india" && i % 2 === 0) {
          // Sandstone rooftop dome & minaret cap
          ctx.beginPath();
          ctx.arc(bx + bw / 2, by, bw * 0.28, Math.PI, 0);
          ctx.fill();
        } else if (theme.id === "paris") {
          // Mansard sloped roof + chimney
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + 6, by - 10);
          ctx.lineTo(bx + bw - 6, by - 10);
          ctx.lineTo(bx + bw, by);
          ctx.closePath();
          ctx.fill();
        }

        // Warm little city lights
        ctx.fillStyle = altProgress > 0.25 ? "rgba(253, 224, 71, 0.48)" : "rgba(255, 255, 255, 0.28)";
        for (let wy = by + 10; wy < height; wy += 14) {
          for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
            if (((b.litSeed + Math.floor(wx + wy)) % 5) === 0) {
              ctx.fillRect(wx, wy, 4, 6);
            }
          }
        }
        ctx.fillStyle = altProgress > 0.35 ? "rgba(15, 23, 42, 0.82)" : theme.nearColor;
      }
    }
  }

  function drawPixelSprite(ctx, grid, palette, x, y, pixelSize, flipX) {
    const h = grid.length;
    const w = grid[0].length;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) {
      ctx.scale(-1, 1);
    }
    const ox = -Math.floor((w * pixelSize) / 2);
    const oy = -h * pixelSize;
    for (let row = 0; row < h; row++) {
      const line = grid[row];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        const color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(ox + col * pixelSize, oy + row * pixelSize, pixelSize, pixelSize);
      }
    }
    ctx.restore();
  }

  // Handcrafted retro pixel-art Cat frames (facing right)
  const CAT_PAL = {
    k: "#0f172a", // outline
    o: "#f97316", // fur orange
    d: "#c2410c", // tabby stripe
    w: "#fff7ed", // cream belly/paws
    p: "#fda4af", // ear/nose pink
    g: "#34d399", // emerald eye
    r: "#ef4444", // collar
    y: "#fbbf24"  // bell
  };
  const CAT_FRAME_A = [
    "........k..k....",
    ".......kokpok...",
    "......koodoook..",
    "......kooogook..",
    "......koooopk...",
    "k.....kwwrywk...",
    "wk...koodoook...",
    ".ok.kooooowok...",
    "..kkoooooowok...",
    "...kooooowwok...",
    "....kokk..kok...",
    "....wk.....wk..."
  ];
  const CAT_FRAME_B = [
    "........k..k....",
    ".......kokpok...",
    "......koodoook..",
    "......kooogook..",
    "......koooopk...",
    ".k....kwwrywk...",
    "wk...koodoook...",
    ".ok.kooooowok...",
    "..kkoooooowok...",
    "...kooooowwok...",
    ".....kok..kok...",
    ".....wk....wk..."
  ];

  const CAT_CHEER = [
    ".k......k..k..k.",
    ".wk....kokpok.wk",
    "..ok..koodoook..",
    "...ok.koogook...",
    "....kkoooopk....",
    "k....kwwrywk....",
    "wk..kooooowok...",
    ".ok.kooooowok...",
    "..kkoooooowok...",
    "...kooooowwok...",
    "....kokk..kok...",
    "....wk.....wk..."
  ];
  const CAT_COVER = [
    "........k..k....",
    ".......kokpok...",
    "......koodoook..",
    "......koowwook..",
    "......kwwowpwk..",
    "k.....kwwrywk...",
    "wk...koodoook...",
    ".ok.kooooowok...",
    "..kkoooooowok...",
    "...kooooowwok...",
    "....kokk..kok...",
    "....wk.....wk..."
  ];
  const CAT_NAP = [
    "................",
    "................",
    "................",
    "................",
    ".....kkk..k..k..",
    "...kkoookokpok..",
    "..koodoooooook..",
    ".koodoooookook..",
    "kkooooooowwopk..",
    "wkooooooowwwwk..",
    ".kkkkkkkkkkkk..."
  ];

  // Handcrafted retro pixel-art Crow frames (facing right)
  const CROW_PAL = {
    k: "#020617",
    b: "#1e1b4b",
    i: "#4338ca",
    w: "#f8fafc",
    y: "#fbbf24"
  };
  const CROW_IDLE = [
    ".......kkkk..",
    "......kbwik..",
    "......kbbbyyk",
    "..kkkkkbbbk..",
    "kkbbbiiibbk..",
    ".kbbbbbbbkk..",
    "...kk..kk....",
    "....y..y....."
  ];
  const CROW_FLY = [
    "...kkkk......",
    "..kbiibkk....",
    "..kbbbbbbkk..",
    "kkbbiiibwik..",
    ".kbbbbbbbyyk.",
    "..kk..kk..k.."
  ];

  function drawSpeechPill(ctx, text, x, y, bgColor, textColor, maxW) {
    ctx.save();
    ctx.font = "900 11px system-ui, sans-serif";
    const tw = ctx.measureText(text).width;
    const pw = tw + 14;
    const ph = 18;
    // Clamp strictly inside screen bounds so text NEVER clips!
    const cx = clamp(x, pw / 2 + 8, maxW - pw / 2 - 8);
    const cy = Math.max(ph / 2 + 52, y);

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  function drawParachuteCat(ctx, cat, time) {
    const px = cat.chuteX;
    const py = cat.chuteY;
    const sway = Math.sin(cat.chutePhase) * 0.14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(sway);

    // Chute canopy (striped retro arcade dome)
    ctx.fillStyle = "#f43f5e";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -42, 34, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center white stripe
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(0, -42, 34, Math.PI * 1.32, Math.PI * 1.68, false);
    ctx.lineTo(0, -42);
    ctx.closePath();
    ctx.fill();

    // Ropes to cat
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-28, -42);
    ctx.lineTo(-8, -14);
    ctx.moveTo(28, -42);
    ctx.lineTo(8, -14);
    ctx.moveTo(0, -42);
    ctx.lineTo(0, -14);
    ctx.stroke();

    drawPixelSprite(ctx, CAT_CHEER, CAT_PAL, 0, 14, 3.6, false);
    ctx.restore();
  }

  function drawCatAndCrow(ctx, beamX, beamY, beamW, game, time) {
    const cat = game.cat;
    const crow = game.crow;
    if (!cat || !crow) return;

    const canvasW = game.width || 800;
    const spriteScale = 3.75; // ~1.5x bigger & clearly visible!

    // --- Pixel-Art Tabby Crane Cat (sleek smaller size) ---
    if (cat.mood !== "parachute") {
      const catScale = 2.85;
      const catX = beamX + cat.pos * beamW;
      let catFrame = Math.floor(time * 9) % 2 === 0 ? CAT_FRAME_A : CAT_FRAME_B;
      if (cat.mood === "cheer") catFrame = CAT_CHEER;
      else if (cat.mood === "cover") catFrame = CAT_COVER;
      else if (cat.mood === "nap") catFrame = CAT_NAP;

      const catY = beamY + 1 - cat.hopY;
      const catFlip = cat.dir < 0;

      // Soft pixel shadow under cat
      ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
      ctx.fillRect(Math.round(catX - 15), Math.round(beamY - 1), 30, 3);

      drawPixelSprite(ctx, catFrame, CAT_PAL, catX, catY, catScale, catFlip);

      // Pixel space visor helmet at floor >= 28!
      if (game.score >= 28 && cat.mood !== "nap") {
        ctx.save();
        ctx.strokeStyle = "rgba(224, 242, 254, 0.95)";
        ctx.fillStyle = "rgba(125, 211, 252, 0.2)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(catX + (catFlip ? -7 : 7), catY - 25, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Cat reaction badge — drawn cleanly INSIDE screen (never clipped!)
      if (cat.mood === "cheer" || cat.mood === "cover" || cat.mood === "nap" || cat.mood === "surprised") {
        const label =
          cat.mood === "cheer" ? "♪ YAY!" :
          cat.mood === "cover" ? "PEEK!" :
          cat.mood === "nap" ? "Zzz..." : "WHOA!";
        const bg =
          cat.mood === "cheer" ? "#fde047" :
          cat.mood === "cover" ? "#fda4af" :
          cat.mood === "nap" ? "#bae6fd" : "#fb7185";
        drawSpeechPill(ctx, label, catX, beamY + 34, bg, "#0f172a", canvasW);
      }
    }

    // --- Pixel-Art Cheeky Crow ---
    let crowX = beamX + crow.pos * beamW;
    let crowY = beamY + 1 - crow.altY;
    let crowSprite = CROW_IDLE;
    let crowFlip = crow.dir < 0;

    if (crow.mode === "escape") {
      crowX = crow.escapeX;
      crowY = crow.escapeY;
      crowSprite = CROW_FLY;
      crowFlip = crow.escapeVx < 0;
      crow.screenX = -999;
      crow.screenY = -999;
      drawPixelSprite(ctx, crowSprite, CROW_PAL, crowX, crowY, spriteScale, crowFlip);
      drawSpeechPill(ctx, "CAW!", crowX, crowY + 18, "#f8fafc", "#0f172a", canvasW);
      return;
    }

    if (crow.mode === "block" && game.swingBlock && !game.fallingBlock) {
      const sb = game.swingBlock;
      const perchOffsetX = crow.blockSide * Math.max(18, sb.w * 0.34);
      const blockTopY = game.worldToScreenY(sb.y);
      crowX = sb.x + perchOffsetX;
      crowY = blockTopY + Math.sin(sb.angle) * perchOffsetX - 1;
      crowSprite = CROW_IDLE;
      crowFlip = crow.blockSide < 0;

      // Save center for generous touch/click hit-testing
      crow.screenX = crowX;
      crow.screenY = crowY - 16;

      drawPixelSprite(ctx, crowSprite, CROW_PAL, crowX, crowY, spriteScale, crowFlip);
      drawSpeechPill(ctx, "TAP / C", crowX, crowY + 26, "#fef08a", "#0f172a", canvasW);
      return;
    }

    // Beam mode
    const crowBob = crow.flyTimer > 0 ? 0 : (Math.floor(time * 6) % 2 === 0 ? 0 : 2);
    crowY = beamY + 1 - crow.altY - crowBob;
    crowSprite = crow.flyTimer > 0 ? CROW_FLY : CROW_IDLE;
    crow.screenX = crowX;
    crow.screenY = crowY - 15;

    drawPixelSprite(ctx, crowSprite, CROW_PAL, crowX, crowY, spriteScale, crowFlip);

    // Crow reaction badge — placed cleanly inside visible area!
    if (crow.flyTimer > 0.32) {
      drawSpeechPill(ctx, "CAW!", crowX, beamY + 34, "#f8fafc", "#0f172a", canvasW);
    }
  }

  function drawWindStreaks(ctx, width, height, wind, bg, time) {
    if (Math.abs(wind) < 6) return;
    const strength = clamp(Math.abs(wind) / 85, 0, 1);
    const dir = wind >= 0 ? 1 : -1;
    ctx.save();
    ctx.strokeStyle = `rgba(224, 242, 254, ${(0.18 + strength * 0.28).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < bg.windStreaks.length; i++) {
      const ws = bg.windStreaks[i];
      const raw = (ws.x + dir * time * ws.speed * (0.28 + strength * 0.55)) % 1;
      const sx = (raw < 0 ? raw + 1 : raw) * (width + 120) - 60;
      const sy = ws.y * height;
      const len = ws.len * (0.7 + strength * 0.7);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dir * len, sy + Math.sin(time * 4 + i) * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAmbientSkyExtras(ctx, width, height, altProgress, time, game) {
    // 1. Hot Air Balloon with tiny waving people (shouts on perfect drops!)
    if (altProgress < 0.72) {
      const bx = ((time * 18 + 140) % (width + 160)) - 80;
      const by = height * 0.28 + Math.sin(time * 1.1) * 14;
      ctx.save();
      ctx.translate(bx, by);
      // Ropes
      ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-7, 16);
      ctx.lineTo(-5, 27);
      ctx.moveTo(7, 16);
      ctx.lineTo(5, 27);
      ctx.stroke();
      // Basket
      ctx.fillStyle = "#92400e";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-7, 27, 14, 10);
      ctx.strokeRect(-7, 27, 14, 10);
      // Two tiny waving passengers
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(-5, 21, 4, 4);
      ctx.fillRect(1, 21, 4, 4);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-5, 25, 4, 3);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(1, 25, 4, 3);
      const shoutBoost = game && game.balloonShoutTimer > 0 ? 5 : 2;
      const wave = Math.sin(time * (shoutBoost > 2 ? 16 : 7)) * shoutBoost;
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(-7, 19 + wave, 2, 4);
      ctx.fillRect(5, 19 - wave, 2, 4);
      // Balloon envelope (colorful vertical stripes)
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(0, 0, 22, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(7, 18);
      ctx.lineTo(-7, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.ellipse(0, -1, 10, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(-3, -20, 6, 36);
      ctx.restore();

      if (game && game.balloonShoutTimer > 0 && game.balloonShout) {
        drawSpeechPill(ctx, game.balloonShout, bx, by + 50, "#fef08a", "#0f172a", width);
      }
    }

    // 2. Floating Blimp (dirigible) drifting across mid/upper sky
    if (altProgress < 0.78) {
      const lx = width + 110 - (((time * 24 + 340) % (width + 220)));
      const ly = height * 0.18 + Math.sin(time * 0.9 + 1.4) * 9;
      ctx.save();
      ctx.translate(lx, ly);
      // Tail fins
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.moveTo(32, -4);
      ctx.lineTo(44, -14);
      ctx.lineTo(42, 0);
      ctx.moveTo(32, 4);
      ctx.lineTo(44, 12);
      ctx.lineTo(42, 0);
      ctx.fill();
      // Gondola
      ctx.fillStyle = "#334155";
      ctx.fillRect(-10, 12, 18, 7);
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(-7, 14, 12, 3);
      // Hull
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Retro racing stripe
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-34, -3, 68, 6);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-30, -1, 60, 2);
      ctx.restore();
    }

    // 3. Cheerful passing paper plane in mid-sky (floors 4-24)
    if (altProgress > 0.08 && altProgress < 0.58) {
      const px = ((time * 38) % (width + 120)) - 60;
      const py = height * 0.34 + Math.sin(time * 2.1) * 18;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.cos(time * 2.1) * 0.12);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -7);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4. Pixelated White Rocket with randomized altitude/trajectory per pass (floor >= 22)
    if (altProgress > 0.45) {
      const passIdx = Math.floor(time * 0.13);
      const cycle = (time * 0.13) % 1;
      const pseudoSeed = Math.abs(Math.sin(passIdx * 12.9898) * 43758.5453) % 1;
      const startY = lerp(height * 0.28, height * 0.72, pseudoSeed);
      const endY = Math.max(height * 0.1, startY - lerp(120, 240, (pseudoSeed * 7) % 1));
      const rx = lerp(-80, width + 90, cycle);
      const ry = lerp(startY, endY, cycle);
      const flameOn = Math.floor(time * 24) % 2 === 0;
      const ROCKET_PAL = {
        k: "#0f172a",
        w: "#f8fafc",
        g: "#cbd5e1",
        r: "#ef4444",
        b: "#38bdf8",
        o: "#f97316",
        y: "#fef08a"
      };
      const ROCKET_GRID = [
        "........rr..",
        "..oo...kwwk.",
        ".oyyo.kwwbwk",
        "oyyyokwwwwrk",
        ".oyyo.kwwbwk",
        "..oo...kwwk.",
        "........rr.."
      ];
      const ROCKET_GRID_B = [
        "........rr..",
        "...o...kwwk.",
        ".oyyo.kwwbwk",
        "oyoyokwwwwrk",
        ".oyyo.kwwbwk",
        "...o...kwwk.",
        "........rr.."
      ];
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(-0.34);
      drawPixelSprite(ctx, flameOn ? ROCKET_GRID : ROCKET_GRID_B, ROCKET_PAL, 0, 12, 3.2, false);
      ctx.restore();
    }

    // 5. Pixelated Space Station at randomized location per cycle (floor >= 27)
    if (altProgress > 0.58) {
      const ssAlpha = clamp((altProgress - 0.58) / 0.2, 0, 1);
      const ssIdx = Math.floor(time * 0.08);
      const rxSeed = Math.abs(Math.sin(ssIdx * 78.233) * 19283.12) % 1;
      const rySeed = Math.abs(Math.sin(ssIdx * 31.771) * 9182.34) % 1;
      const sx = lerp(width * 0.16, width * 0.72, rxSeed) + Math.sin(time * 0.4) * 18;
      const sy = lerp(height * 0.18, height * 0.46, rySeed) + Math.cos(time * 0.5) * 6;
      const SS_PAL = {
        k: "#0f172a",
        b: "#1d4ed8",
        c: "#60a5fa",
        w: "#f8fafc",
        g: "#94a3b8",
        e: Math.sin(time * 6) > 0.2 ? "#34d399" : "#1e293b"
      };
      const SS_GRID = [
        ".kck....e....kck.",
        ".kbc...kwk...cbk.",
        ".kbc..kwwwk..cbk.",
        ".kckggkwwwkggkck.",
        ".kbc..kwwwk..cbk.",
        ".kbc...kwk...cbk.",
        ".kck...ggg...kck."
      ];
      ctx.save();
      ctx.globalAlpha = ssAlpha;
      drawPixelSprite(ctx, SS_GRID, SS_PAL, sx, sy + 14, 3.0, false);
      ctx.restore();
    }

    // 6. Occasional shooting star in space layer
    if (altProgress > 0.65) {
      const cycle = time % 6.5;
      if (cycle < 0.9) {
        const p = cycle / 0.9;
        const sx = lerp(width * 0.15, width * 0.85, p);
        const sy = lerp(height * 0.1, height * 0.42, p);
        ctx.save();
        ctx.globalAlpha = 1 - p;
        const grad = ctx.createLinearGradient(sx, sy, sx - 65, sy - 26);
        grad.addColorStop(0, "rgba(255,255,255,0.95)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 65, sy - 26);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawTrafficCone(ctx, x, groundY) {
    ctx.fillStyle = "#334155";
    ctx.fillRect(x - 9, groundY - 4, 18, 4);
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(x - 6, groundY - 4);
    ctx.lineTo(x - 2, groundY - 22);
    ctx.lineTo(x + 2, groundY - 22);
    ctx.lineTo(x + 6, groundY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x - 4, groundY - 14, 8, 4);
  }

  function drawCityTree(ctx, x, groundY, theme) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x - 4, groundY - 26, 8, 26);
    ctx.fillStyle = theme.treeColor;
    if (theme.treeStyle === "palm") {
      ctx.beginPath();
      ctx.ellipse(x - 10, groundY - 26, 12, 5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(x + 10, groundY - 26, 12, 5, 0.35, 0, Math.PI * 2);
      ctx.ellipse(x, groundY - 32, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.treeStyle === "cypress") {
      ctx.beginPath();
      ctx.ellipse(x, groundY - 40, 11, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, groundY - 36, 16, 0, Math.PI * 2);
      ctx.arc(x - 10, groundY - 28, 11, 0, Math.PI * 2);
      ctx.arc(x + 10, groundY - 28, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawConstructionGround(ctx, width, groundY, baseX, baseW, cityTheme) {
    const leftEdge = baseX - baseW / 2 - 4;
    const rightEdge = baseX + baseW / 2 + 4;
    const fenceH = 54;
    const fy = groundY - fenceH;

    // City-specific trees peeking behind the fences
    drawCityTree(ctx, 36, groundY - 24, cityTheme);
    drawCityTree(ctx, width - 38, groundY - 24, cityTheme);

    // LEFT: Metal Chain-Link Fence + Concrete Posts + KEEP OUT sign
    if (leftEdge > 0) {
      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
      ctx.fillRect(0, fy, leftEdge, fenceH);
      // Crosshatch wire mesh
      ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 1;
      for (let fx = -fenceH; fx < leftEdge + fenceH; fx += 10) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + fenceH, groundY);
        ctx.moveTo(fx + fenceH, fy);
        ctx.lineTo(fx, groundY);
        ctx.stroke();
      }
      // Top & bottom rail
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(0, fy, leftEdge, 4);
      ctx.fillRect(0, groundY - 5, leftEdge, 5);
      // Concrete posts
      ctx.fillStyle = "#94a3b8";
      for (let px = 42; px < leftEdge - 10; px += 68) {
        ctx.fillRect(px, fy - 4, 8, fenceH + 4);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(px, fy - 4, 3, fenceH + 4);
        ctx.fillStyle = "#94a3b8";
      }
      // Yellow diamond KEEP OUT sign
      if (leftEdge > 90) {
        const sx = leftEdge * 0.48;
        const sy = fy + 26;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.6;
        ctx.fillRect(-13, -13, 26, 26);
        ctx.strokeRect(-13, -13, 26, 26);
        ctx.restore();
        ctx.fillStyle = "#0f172a";
        ctx.font = "900 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", sx, sy + 4);
      }
    }

    // RIGHT: Yellow Wooden Construction Hoarding Fence + CAUTION sign + Flyers
    if (rightEdge < width) {
      const rw = width - rightEdge;
      ctx.fillStyle = "#eab308";
      ctx.fillRect(rightEdge, fy, rw, fenceH);
      // Vertical wooden planks
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 1.4;
      for (let wx = rightEdge + 10; wx < width; wx += 12) {
        ctx.beginPath();
        ctx.moveTo(wx, fy);
        ctx.lineTo(wx, groundY);
        ctx.stroke();
      }
      // Top & bottom wooden rails
      ctx.fillStyle = "#ca8a04";
      ctx.fillRect(rightEdge, fy, rw, 5);
      ctx.fillRect(rightEdge, groundY - 8, rw, 6);
      // Yellow CAUTION sign
      if (rw > 72) {
        ctx.fillStyle = "#fef08a";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.5;
        ctx.fillRect(rightEdge + 16, fy + 10, 44, 24);
        ctx.strokeRect(rightEdge + 16, fy + 10, 44, 24);
        ctx.fillStyle = "#0f172a";
        ctx.font = "900 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", rightEdge + 38, fy + 26);
      }
      // White posted flyers
      if (rw > 140) {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(rightEdge + 108, fy + 12, 16, 20);
        ctx.fillRect(rightEdge + 132, fy + 16, 14, 18);
      }
    }

    // Traffic cones flanking the tower foundation
    if (leftEdge > 36) drawTrafficCone(ctx, leftEdge - 22, groundY);
    if (rightEdge < width - 36) drawTrafficCone(ctx, rightEdge + 22, groundY);

    // Asphalt road strip along the bottom
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, groundY - 2, width, 64);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(0, groundY - 2, width, 4);
  }

  function drawCrane(ctx, width, game, craneSkin, blockSkin, time) {
    const pivotX = width / 2;
    const jibY = 76;
    const block = game.swingBlock;
    if (!block && game.phase === "gameover") return;

    const beamW = Math.min(width * 0.88, 720);
    const beamX = pivotX - beamW / 2 - 22;
    const jibH = 22;
    const mastW = 30;
    const mastX = beamX + beamW - 88;
    const counterW = Math.min(118, width - (mastX + mastW) - 10);
    const hasCounter = counterW >= 54;
    const beaconPulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    const mirror = !!game.mirrorCrane;

    // Mirror crane structure horizontally for opponent/bot (left-hand crane vs player right-hand crane)
    ctx.save();
    if (mirror) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    // 1. Vertical Lattice Tower Mast (3D back shadow + front X-truss)
    const mastH = Math.max(260, game.height + 40);
    ctx.save();
    // Back 3D depth plane
    ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
    ctx.fillRect(mastX + 7, jibY - 4, mastW, mastH);

    // Inner X-bracing
    ctx.strokeStyle = craneSkin.boomDark;
    ctx.lineWidth = 2.4;
    for (let my = jibY + 14; my < mastH; my += 28) {
      ctx.beginPath();
      ctx.moveTo(mastX, my);
      ctx.lineTo(mastX + mastW, my + 28);
      ctx.moveTo(mastX + mastW, my);
      ctx.lineTo(mastX, my + 28);
      ctx.moveTo(mastX, my);
      ctx.lineTo(mastX + mastW, my);
      ctx.stroke();
    }
    // Outer mast legs
    ctx.strokeStyle = craneSkin.boom;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(mastX, jibY - 4);
    ctx.lineTo(mastX, mastH);
    ctx.moveTo(mastX + mastW, jibY - 4);
    ctx.lineTo(mastX + mastW, mastH);
    ctx.stroke();

    // Cute Pixelated Sloth slowly climbing UP the crane's main pole — advances 1 step every 3 blocks!
    const slothY = lerp(Math.min(game.height - 65, 420), jibY + 62, clamp(game.slothProgress || 0, 0, 1));
    const slothSwing = Math.floor(game.score / 3) % 2 === 0;
    const SLOTH_PAL = { k: "#271c19", b: "#92400e", l: "#d6a374", w: "#fef3c7" };
    const SLOTH_A = [
      "..kk..kk..",
      ".kbbkkbbk.",
      "kblwbbwlbk",
      "kbkkbbkkbk",
      ".kbbbbbbk.",
      "kbkbbbbkbk",
      ".k..kk..k."
    ];
    const SLOTH_B = [
      ".kk...kk..",
      ".kbbkkbbk.",
      "kblwbbwlbk",
      "kbkkbbkkbk",
      ".kbbbbbbk.",
      ".k.bbbb.kk",
      ".kk.kk..k."
    ];
    drawPixelSprite(ctx, slothSwing ? SLOTH_A : SLOTH_B, SLOTH_PAL, mastX + mastW / 2, slothY, 2.8, false);
    ctx.restore();

    // 2. Apex / A-frame Peak + Tension Stay Cables
    const apexX = mastX + mastW / 2;
    const apexY = jibY - 56;
    ctx.save();
    // Tension cables to main jib and counterweight boom
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(beamX + 26, jibY - jibH);
    ctx.moveTo(apexX, apexY);
    ctx.lineTo(beamX + beamW * 0.42, jibY - jibH);
    if (hasCounter) {
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(mastX + mastW + counterW - 10, jibY - jibH + 2);
    }
    ctx.stroke();

    // A-frame legs
    ctx.strokeStyle = craneSkin.boom;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(mastX, jibY - jibH + 2);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(mastX + mastW, jibY - jibH + 2);
    ctx.stroke();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Blinking red aviation warning light on apex
    ctx.fillStyle = `rgba(239, 68, 68, ${(0.55 + beaconPulse * 0.45).toFixed(3)})`;
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = 6 + beaconPulse * 10;
    ctx.beginPath();
    ctx.arc(apexX, apexY - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // 3. Rear Counterweight Boom + Stacked Concrete Blocks
    if (hasCounter) {
      const cwX = mastX + mastW;
      const cwY = jibY - jibH + 4;
      // Frame
      ctx.fillStyle = craneSkin.boomDark;
      ctx.fillRect(cwX, cwY, counterW, 14);
      ctx.fillStyle = craneSkin.boom;
      ctx.fillRect(cwX, cwY, counterW, 6);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cwX, cwY, counterW, 14);

      // Stacked concrete ballast weights
      const bCount = 3;
      const bw = Math.min(20, (counterW - 14) / bCount);
      for (let i = 0; i < bCount; i++) {
        const bx = cwX + counterW - 10 - (i + 1) * (bw + 3);
        ctx.fillStyle = i % 2 === 0 ? "#64748b" : "#94a3b8";
        ctx.fillRect(bx, cwY - 12, bw, 22);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(bx, cwY - 12, bw, 4);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx, cwY - 12, bw, 22);
      }
    }

    // 4. Main Horizontal Truss Jib (full 3D lattice!)
    ctx.save();
    // 3D top walking deck for cat & crow
    ctx.fillStyle = craneSkin.boomDark;
    ctx.fillRect(beamX + 6, jibY - jibH - 5, beamW, 6);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(beamX + 6, jibY - jibH - 5, beamW, 2.5);

    // Subtle dark back lattice tint
    ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
    ctx.fillRect(beamX, jibY - jibH, beamW, jibH);

    // Diagonal truss X-bracing
    ctx.strokeStyle = craneSkin.boomDark;
    ctx.lineWidth = 2.4;
    const step = 26;
    for (let sx = beamX; sx < beamX + beamW - step; sx += step) {
      ctx.beginPath();
      ctx.moveTo(sx, jibY - jibH);
      ctx.lineTo(sx + step, jibY);
      ctx.moveTo(sx + step, jibY - jibH);
      ctx.lineTo(sx, jibY);
      ctx.moveTo(sx, jibY - jibH);
      ctx.lineTo(sx, jibY);
      ctx.stroke();
    }

    // Bottom rail chord + hazard stripe bar
    ctx.fillStyle = craneSkin.boom;
    ctx.fillRect(beamX, jibY - 6, beamW, 9);
    ctx.fillStyle = craneSkin.boomDark;
    ctx.fillRect(beamX, jibY + 1, beamW, 4);
    ctx.fillStyle = craneSkin.stripe;
    for (let sx = beamX + 8; sx < beamX + beamW - 14; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, jibY - 6);
      ctx.lineTo(sx + 9, jibY - 6);
      ctx.lineTo(sx + 4, jibY + 4);
      ctx.lineTo(sx - 5, jibY + 4);
      ctx.closePath();
      ctx.fill();
    }
    // Top rail chord
    ctx.fillStyle = craneSkin.boom;
    ctx.fillRect(beamX, jibY - jibH, beamW, 5.5);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(beamX, jibY - jibH, beamW, 5.5);
    ctx.strokeRect(beamX, jibY - 6, beamW, 10);

    // Tapered jib tip nose cap
    ctx.fillStyle = craneSkin.boom;
    ctx.beginPath();
    ctx.moveTo(beamX, jibY - jibH);
    ctx.lineTo(beamX - 16, jibY - 2);
    ctx.lineTo(beamX, jibY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Detailed Operator Cab beside the Mast
    const cabX = mastX - 28;
    const cabY = jibY + 4;
    ctx.save();
    ctx.fillStyle = craneSkin.cab;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cabX, cabY, 34, 30, 5);
    ctx.fill();
    ctx.stroke();
    // Glowing cab window
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(cabX + 4, cabY + 5, 19, 14);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.moveTo(cabX + 6, cabY + 5);
    ctx.lineTo(cabX + 12, cabY + 5);
    ctx.lineTo(cabX + 7, cabY + 19);
    ctx.lineTo(cabX + 4, cabY + 19);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cabX + 4, cabY + 5, 19, 14);
    // Cab roof stripe
    ctx.fillStyle = craneSkin.boomDark;
    ctx.fillRect(cabX - 2, cabY - 2, 38, 5);
    ctx.restore();

    // End horizontal mirror before trolley/cat/crow/block so physics & speech pills stay unflipped
    ctx.restore();

    // 6. 3D Motorized Trolley
    const trolleyX = block ? clamp(lerp(pivotX, block.x, 0.72), beamX + 26, mastX - 38) : pivotX;
    ctx.save();
    // Pulley wheels on top rail
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(trolleyX - 14, jibY + 3, 5, 0, Math.PI * 2);
    ctx.arc(trolleyX + 14, jibY + 3, 5, 0, Math.PI * 2);
    ctx.fill();
    // Trolley chassis
    ctx.fillStyle = craneSkin.cab;
    ctx.fillRect(trolleyX - 22, jibY + 4, 44, 14);
    ctx.fillStyle = craneSkin.boomDark;
    ctx.fillRect(trolleyX - 22, jibY + 14, 44, 4);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(trolleyX - 22, jibY + 4, 44, 14);
    ctx.restore();

    // 7. Cute Cat chasing Crow along the top of the crane jib deck!
    drawCatAndCrow(ctx, beamX, jibY - jibH - 2, beamW, game, time);

    // 8. Hanging Hoist Cables + Hook Block + Swinging Block
    if (block && game.phase === "playing" && !game.fallingBlock) {
      const ropeEndY = game.worldToScreenY(block.y);
      const hookY = ropeEndY - 12;

      // Cast contact shadow onto top block so 3D alignment reads clearly
      const top = game.stack[game.stack.length - 1];
      if (top) {
        const ty = game.worldToScreenY(top.y);
        const shadowLeft = Math.max(top.x - top.w / 2, block.x - block.w / 2);
        const shadowRight = Math.min(top.x + top.w / 2, block.x + block.w / 2);
        if (shadowRight > shadowLeft) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
          ctx.fillRect(shadowLeft, ty, shadowRight - shadowLeft, 6);
        }
      }

      // Magnet guide beam if Magnet active
      if (game.activePowerUp && game.activePowerUp.type === "magnet" && top) {
        const tx = top.x;
        const ty = game.worldToScreenY(top.y);
        ctx.save();
        const pulse = 0.25 + 0.15 * Math.sin(time * 10);
        ctx.fillStyle = `rgba(192, 132, 252, ${pulse.toFixed(3)})`;
        ctx.fillRect(tx - block.w / 2, ropeEndY + block.h, block.w, Math.max(0, ty - (ropeEndY + block.h)));
        ctx.strokeStyle = "rgba(216, 180, 254, 0.8)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(tx, ropeEndY + block.h);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.restore();
      }

      // Braided hoist ropes, pulleys and a 3D coil spring damper
      const topY = jibY + 18;
      const midX = lerp(trolleyX, block.x, 0.55);
      const midY = lerp(topY, hookY, 0.5);
      const line = (x1, y1, x2, y2, color, width, dash) => {
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      };
      ctx.lineCap = "round";
      [-1, 1].forEach((side) => {
        const x1 = trolleyX + side * 8, x2 = midX + side * 5;
        line(x1, topY, x2, midY, "#0f172a", 5);
        line(x1, topY, x2, midY, craneSkin.cable, 3);
        line(x1, topY, x2, midY, "rgba(15,23,42,0.55)", 3, [2, 4]);
        ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(x1, topY, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = craneSkin.hook; ctx.beginPath(); ctx.arc(x1, topY, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      const coils = 8, sy = midY + 6, ey = hookY - 11, pitch = (ey - sy) / coils;
      const halfCoil = (n, front) => {
        const cx = lerp(midX, block.x, (n + 0.5) / coils), y = sy + n * pitch + (front ? 0 : pitch / 2);
        const from = front ? -9 : 9;
        line(cx + from, y, cx - from, y + pitch / 2, "#0f172a", front ? 5.5 : 4.5);
        line(cx + from, y, cx - from, y + pitch / 2, front ? craneSkin.hook : craneSkin.boomDark, front ? 3 : 2.5);
        if (front) line(cx - 5, y + pitch * 0.11, cx - 1, y + pitch * 0.2, "#ffffff", 1.2);
      };
      for (let n = 0; n < coils; n++) halfCoil(n, false);
      line(midX, midY, block.x, hookY - 4, "rgba(15,23,42,0.45)", 2);
      for (let n = 0; n < coils; n++) halfCoil(n, true);
      [[midX, midY + 2], [block.x, hookY - 8]].forEach(([x, y]) => {
        ctx.fillStyle = craneSkin.boom; ctx.fillRect(x - 11, y - 4, 22, 8);
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.5; ctx.strokeRect(x - 11, y - 4, 22, 8);
        ctx.fillStyle = "#0f172a"; ctx.fillRect(x - 7, y - 1, 2, 2); ctx.fillRect(x + 5, y - 1, 2, 2);
      });
      ctx.lineCap = "butt";

      // Striped pulley spreader block + gold crane hook loop for House Block
      if (blockSkin.pattern === "house" && !block.powerUp) {
        // Gold crane hook loop on top of House Block
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(block.x, hookY + 2, 7.5, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.6;
        ctx.fillRect(block.x - 10, hookY + 2, 20, 8);
        ctx.strokeRect(block.x - 10, hookY + 2, 20, 8);
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(block.x, hookY - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = craneSkin.boom;
        ctx.fillRect(block.x - 18, hookY - 5, 36, 11);
        ctx.fillStyle = craneSkin.stripe;
        ctx.fillRect(block.x - 10, hookY - 5, 6, 11);
        ctx.fillRect(block.x + 4, hookY - 5, 6, 11);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(block.x - 18, hookY - 5, 36, 11);
      }

      // Swing block
      drawBlock(ctx, block, ropeEndY, blockSkin, time);
    } else {
      // Retracted pulley hook block
      ctx.strokeStyle = craneSkin.cable;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pivotX - 5, jibY + 18);
      ctx.lineTo(pivotX - 5, jibY + 46);
      ctx.moveTo(pivotX + 5, jibY + 18);
      ctx.lineTo(pivotX + 5, jibY + 46);
      ctx.stroke();
      ctx.fillStyle = craneSkin.boom;
      ctx.fillRect(pivotX - 12, jibY + 46, 24, 9);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pivotX - 12, jibY + 46, 24, 9);
    }
  }

  function drawTapHint(ctx, width, height, time) {
    const bob = Math.sin(time * 4.5) * 6;
    const pulse = 0.72 + 0.28 * Math.sin(time * 4.5);
    const cy = height * 0.62 + bob;
    const cx = width / 2;

    ctx.save();
    // Ripple ring
    const ringR = 22 + ((time * 28) % 24);
    const ringA = Math.max(0, 1 - ((time * 28) % 24) / 24) * 0.55;
    ctx.strokeStyle = `rgba(255, 255, 255, ${ringA.toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 16, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Pill badge
    const label = "TAP OR SPACE TO DROP";
    ctx.font = "800 13px system-ui, sans-serif";
    const tw = ctx.measureText(label).width;
    const pw = tw + 28;
    const ph = 32;

    ctx.globalAlpha = pulse;
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - pw / 2, cy - ph / 2 + 12, pw, ph, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 12);
    ctx.restore();
  }

  function render(ctx, width, height, game, bg, time) {
    ctx.clearRect(0, 0, width, height);

    const cityTheme = window.CloudSkins.getCityTheme(game.selectedCity);
    const altProgress = clamp(game.score / 45, 0, 1);
    drawSkyAndParallax(ctx, width, height, altProgress, bg, time, cityTheme);
    if (window.CloudSpace) window.CloudSpace(ctx, width, height, altProgress, time);
    drawAmbientSkyExtras(ctx, width, height, altProgress, time, game);
    drawWindStreaks(ctx, width, height, game.wind || 0, bg, time);

    // Subtle golden Fever Mode aura (respects Reduce Shake & Flashes)
    if (game.feverActive) {
      const feverAlpha = game.reducedMotion ? 0.1 : (0.14 + 0.05 * Math.sin(time * 8));
      ctx.fillStyle = `rgba(251, 191, 36, ${feverAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle slow-time blue tint overlay
    if (game.activePowerUp && game.activePowerUp.type === "slow" && !game.reducedMotion) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.fillRect(0, 0, width, height);
    }

    // Apply damped camera shake
    ctx.save();
    if (game.shakeTime > 0 && !game.reducedMotion) {
      const denom = game.shakeMaxTime || 0.25;
      const ratio = clamp(game.shakeTime / denom, 0, 1);
      const mag = game.shakeIntensity * ratio * ratio;
      ctx.translate(
        Math.sin(time * 95) * mag * 0.45 + (Math.random() * 2 - 1) * mag * 0.75,
        Math.cos(time * 112) * mag * 0.35 + (Math.random() * 2 - 1) * mag * 0.75
      );
    }

    const blockSkin = window.CloudSkins.getBlockSkin(game.selectedBlockSkin);
    const craneSkin = window.CloudSkins.getCraneSkin(game.selectedCraneSkin);

    // Safety net barrier below top of stack
    if (game.safetyNet && game.stack.length > 0) {
      const topY = game.worldToScreenY(game.stack[game.stack.length - 1].y) + game.blockHeight + 4;
      ctx.save();
      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(24, topY);
      ctx.lineTo(width - 24, topY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(45, 212, 191, 0.14)";
      ctx.fillRect(24, topY, width - 48, 10);
      ctx.restore();
    }

    // Draw construction-site ground (fences, cones, signs, city trees) + reacting pixel crowd
    const groundY = game.stack.length > 0
      ? game.worldToScreenY(game.stack[0].y) + game.blockHeight
      : height - 24;
    if (groundY < height + 60) {
      const baseB = game.stack[0] || { x: width / 2, w: game.baseWidth };
      drawConstructionGround(ctx, width, groundY, baseB.x, baseB.w, cityTheme);
    }
    if (groundY < height + 40 && bg.pedestrians) {
      const cheering = game.crowdMode !== "walk" && game.crowdTimer > 0;
      const isBest = game.crowdMode === "newbest";

      for (let i = 0; i < bg.pedestrians.length; i++) {
        const ped = bg.pedestrians[i];
        const raw = (ped.x + time * ped.speed) % 1.16;
        const px = Math.round((raw < 0 ? raw + 1.16 : raw) * width - width * 0.08);
        const hop = cheering
          ? Math.abs(Math.sin(time * (isBest ? 14 : 10) + ped.phase)) * (isBest ? 14 : 9)
          : (Math.floor(time * 6 + i) % 2 === 0 ? 0 : 1.5);
        const py = Math.round(groundY - 4 - hop);
        const step = Math.floor(time * 8 + i) % 2 === 0 ? 0 : 2;
        const hairColors = ["#0f172a", "#78350f", "#eab308", "#991b1b"];
        const hair = hairColors[i % hairColors.length];

        // Pixelated detailed person (hair/cap, face + eye, shirt + collar, arms, pants, shoes)
        ctx.fillStyle = "#0f172a"; // dark outer outline
        ctx.fillRect(px - 1, py - 24, 10, 24);
        // Hair / cap
        ctx.fillStyle = hair;
        ctx.fillRect(px, py - 23, 8, 3);
        // Head / face
        ctx.fillStyle = "#fed7aa";
        ctx.fillRect(px, py - 20, 8, 6);
        // Tiny eye pixel
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(ped.speed >= 0 ? px + 5 : px + 2, py - 18, 1.5, 1.5);
        // Shirt torso + bright collar dot
        ctx.fillStyle = ped.shirt;
        ctx.fillRect(px, py - 14, 8, 7);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(px + 3, py - 14, 2, 2);
        // Arms (raised when cheering, swinging slightly when walking!)
        if (cheering) {
          ctx.fillStyle = ped.shirt;
          ctx.fillRect(px - 3, py - 20, 3, 7);
          ctx.fillRect(px + 8, py - 20, 3, 7);
          ctx.fillStyle = "#fed7aa";
          ctx.fillRect(px - 3, py - 22, 3, 2);
          ctx.fillRect(px + 8, py - 22, 3, 2);
          if (i % 2 === 0) {
            ctx.fillStyle = isBest ? "#fde047" : "#38bdf8";
            ctx.font = "900 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(isBest ? "★" : "!", px + 4, py - 28);
          }
        } else {
          ctx.fillStyle = "#fed7aa";
          ctx.fillRect(px - 2, py - 13 + step, 2, 5);
          ctx.fillRect(px + 8, py - 11 - step, 2, 5);
        }
        // Pants legs (alternating walk stride)
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(px, py - 7, 3, 5);
        ctx.fillRect(px + 5, py - 7, 3, 5);
        // Shoes
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(px - (step > 0 ? 1 : 0), py - 2, 4, 2);
        ctx.fillRect(px + 4 + (step > 0 ? 1 : 0), py - 2, 4, 2);
      }
    }

    // Draw stacked tower blocks
    for (let i = 0; i < game.stack.length; i++) {
      const b = game.stack[i];
      const sy = game.worldToScreenY(b.y);
      if (sy > height + 80 || sy + b.h < -80) continue;
      drawBlock(ctx, b, sy, blockSkin, time);
    }

    // Falling dropped block
    if (game.fallingBlock) {
      const fb = game.fallingBlock;
      drawBlock(ctx, fb, game.worldToScreenY(fb.y), blockSkin, time);
    }

    // Sliced falling pieces (with subtle 3D side bevel so break feels solid)
    for (let i = 0; i < game.slices.length; i++) {
      const s = game.slices[i];
      ctx.save();
      const sy = game.worldToScreenY(s.y);
      ctx.translate(s.x, sy + s.h / 2);
      ctx.rotate(s.angle);
      ctx.globalAlpha = clamp(s.life / 0.8, 0, 1);
      const palette = blockSkin.palettes[s.paletteIdx % blockSkin.palettes.length];
      ctx.fillStyle = palette.dark;
      ctx.fillRect(-s.w / 2 + 4, -s.h / 2 - 4, s.w, s.h);
      drawBlockPattern(ctx, -s.w / 2, -s.h / 2, s.w, s.h, blockSkin, palette);
      ctx.restore();
    }

    // Perfect-drop expanding rings
    for (let i = 0; i < game.rings.length; i++) {
      const r = game.rings[i];
      const sy = game.worldToScreenY(r.y);
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = clamp(1 - p, 0, 1) * 0.9;
      ctx.lineWidth = Math.max(1, 5 * (1 - p));
      ctx.strokeRect(
        r.x - (r.w / 2 + p * 34),
        sy - p * 12,
        r.w + p * 68,
        r.h + p * 24
      );
      ctx.restore();
    }

    // Particles (dust, sparkles, rotating break shards, power-up bursts)
    for (let i = 0; i < game.particles.length; i++) {
      const p = game.particles[i];
      const sy = game.worldToScreenY(p.y);
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      if (p.shape === "shard") {
        ctx.translate(p.x, sy);
        ctx.rotate(p.angle || 0);
        const sw = p.w || p.r * 1.6;
        const sh = p.h || p.r * 1.2;
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
        ctx.lineWidth = 1;
        ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, sy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crane overhead & swinging block
    drawCrane(ctx, width, game, craneSkin, blockSkin, time);

    // Parachuting cat at game over / collapse
    if (game.cat && game.cat.mood === "parachute") {
      drawParachuteCat(ctx, game.cat, time);
    }

    // Floating feedback texts (Perfect!, Combo!, Power-up!, +Coin)
    for (let i = 0; i < game.popups.length; i++) {
      const pop = game.popups[i];
      const sy = game.worldToScreenY(pop.y);
      ctx.save();
      ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.font = `900 ${pop.size || 20}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeText(pop.text, pop.x, sy);
      ctx.fillStyle = pop.color || "#fef08a";
      ctx.fillText(pop.text, pop.x, sy);
      ctx.restore();
    }

    ctx.restore();

    // Subtle flash on perfect / power-up
    if (game.flashAlpha > 0 && !game.reducedMotion) {
      ctx.fillStyle = game.flashColor || `rgba(255,255,255,${game.flashAlpha.toFixed(3)})`;
      ctx.globalAlpha = clamp(game.flashAlpha, 0, 0.35);
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    // First-drop animated tap hint
    if (game.phase === "playing" && game.score === 0 && !game.fallingBlock && !game.paused) {
      drawTapHint(ctx, width, height, time);
    }
  }

  window.CloudRenderer = {
    POWERUP_META,
    createBackgroundData,
    drawBlockPattern,
    render
  };
})();
