/* Cloud Crane Stack - Core Gameplay State & Simulation */
(function () {
  const POWERUP_TYPES = ["slow", "wide", "magnet", "safety", "double"];
  const PERFECT_TOLERANCE = 9; // px tolerance for a perfect drop
  const BASE_BLOCK_HEIGHT = 34;
  const CONTINUE_COIN_COST = 40;

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function createGame(callbacks) {
    const cb = callbacks || {};
    const game = {
      width: 800,
      height: 450,
      blockHeight: BASE_BLOCK_HEIGHT,
      baseWidth: 200,
      phase: "playing", // "playing" | "collapsing" | "gameover"
      paused: false,
      locked: false, // Multiplayer countdown / finished-state input lock
      time: 0,

      // Progression & persistence
      score: 0,
      bestScore: 0,
      coins: 0,
      runCoins: 0,
      combo: 0,
      bestCombo: 0,
      comboMeter: 0, // 0..100 star combo meter
      comboMultiplier: 1, // 1, 2, or 3
      feverActive: false,
      feverTimer: 0, // 8.0s countdown
      newBestTriggered: false,
      continueUsed: false,
      unlockedBlockSkins: ["house_block"],
      unlockedCraneSkins: ["harbor_yellow"],
      selectedBlockSkin: "house_block",
      selectedCraneSkin: "harbor_yellow",
      selectedCity: "usa",
      reducedMotion: false,

      // Entities
      stack: [],
      swingBlock: null,
      fallingBlock: null,
      slices: [],
      particles: [],
      rings: [],
      popups: [],

      // Swing & spring rope state
      swingPhase: 0,
      swingAmp: 180,
      swingSpeed: 1.55,
      springPhase: 0,
      springOffsetY: 0,
      dropBuffered: false,
      dropCooldown: 0,

      // Camera
      cameraY: 0,
      targetCameraY: 0,
      shakeTime: 0,
      shakeMaxTime: 0.25,
      shakeIntensity: 0,
      flashAlpha: 0,
      flashColor: "#ffffff",

      // Power-ups
      nextPowerUpFloor: randomInt(8, 12),
      activePowerUp: null, // { type, remaining } (only one timed power-up at a time)
      safetyNet: false,
      collapseTimer: 0,

      // Wind difficulty (activates from floor 8+)
      wind: 0, // px/s horizontal push (-95..95)
      windTarget: 0,
      windDir: 1,
      windTimer: 6,

      // Background pixel crowd cheering timer
      crowdTimer: 0,
      crowdMode: "walk", // "walk" | "powerup" | "newbest"

      // Hot air balloon shout state (on perfect drops)
      balloonShout: "",
      balloonShoutTimer: 0,

      // Sloth climbing progress (advances every 3 blocks placed!)
      slothProgress: 0,
      crowHoverCooldown: 0,

      // Crane Cat & Crow fun companions
      idleTime: 0,
      cat: {
        pos: 0.25, // normalized 0.08..0.88 along crane jib
        dir: 1,
        hopY: 0,
        mood: "chase", // "chase" | "cheer" | "cover" | "nap" | "parachute" | "surprised"
        moodTimer: 0,
        speed: 0.13,
        chuteX: 0,
        chuteY: 0,
        chutePhase: 0
      },
      crow: {
        mode: "beam", // "beam" | "block" | "escape"
        pos: 0.72,
        altY: 0,
        flyTimer: 0,
        startPos: 0.72,
        targetPos: 0.72,
        dir: -1,
        tauntPhase: 0,
        blockSide: 1, // -1 left | 1 right on swinging block
        nextBlockVisit: 11, // seconds until crow tries landing on swinging block
        escapeX: 0,
        escapeY: 0,
        escapeVx: 0,
        escapeVy: 0,
        screenX: -999,
        screenY: -999
      }
    };

    function loadProgress() {
      const saved = window.CloudSDK.loadData();
      if (!saved) return;
      game.bestScore = Number(saved.bestScore) || 0;
      game.coins = Number(saved.coins) || 0;
      if (Array.isArray(saved.unlockedBlockSkins) && saved.unlockedBlockSkins.length) {
        game.unlockedBlockSkins = saved.unlockedBlockSkins.includes("house_block")
          ? saved.unlockedBlockSkins
          : ["house_block", ...saved.unlockedBlockSkins];
      }
      if (Array.isArray(saved.unlockedCraneSkins) && saved.unlockedCraneSkins.length) {
        game.unlockedCraneSkins = saved.unlockedCraneSkins;
      }
      if (saved.selectedBlockSkin && game.unlockedBlockSkins.includes(saved.selectedBlockSkin)) {
        game.selectedBlockSkin = saved.selectedBlockSkin;
      }
      if (saved.selectedCraneSkin) game.selectedCraneSkin = saved.selectedCraneSkin;
      if (saved.selectedCity) game.selectedCity = saved.selectedCity;
      window.CloudAudio.setCityThemeAudio(window.CloudSkins.getCityTheme(game.selectedCity));
      if (typeof saved.reducedMotion === "boolean") game.reducedMotion = saved.reducedMotion;
      if (typeof saved.musicEnabled === "boolean") window.CloudAudio.setMusicEnabled(saved.musicEnabled);
      if (typeof saved.sfxEnabled === "boolean") window.CloudAudio.setSfxEnabled(saved.sfxEnabled);
    }

    function saveProgress() {
      window.CloudSDK.saveData({
        bestScore: game.bestScore,
        coins: game.coins,
        unlockedBlockSkins: game.unlockedBlockSkins,
        unlockedCraneSkins: game.unlockedCraneSkins,
        selectedBlockSkin: game.selectedBlockSkin,
        selectedCraneSkin: game.selectedCraneSkin,
        selectedCity: game.selectedCity,
        reducedMotion: game.reducedMotion,
        musicEnabled: window.CloudAudio.isMusicEnabled(),
        sfxEnabled: window.CloudAudio.isSfxEnabled()
      });
    }

    function computeBaseMetrics() {
      const minSide = Math.min(game.width, game.height);
      game.blockHeight = Math.round(Math.max(26, Math.min(38, game.height * 0.068)));
      game.baseWidth = Math.round(Math.max(130, Math.min(220, game.width * 0.25)));
      game.swingAmp = Math.max(110, Math.min(game.width * 0.34, 270));
      // Keep base platform visually anchored near bottom-center
      if (minSide < 420) {
        game.baseWidth = Math.round(Math.max(135, Math.min(200, game.width * 0.42)));
      }
    }

    function worldToScreenY(worldY) {
      return worldY + game.cameraY;
    }

    function getBaseY() {
      return game.height - 62;
    }

    function getCurrentSpeed() {
      // Gradual ramp up to a fair max speed
      const base = 1.48;
      const ramp = Math.min(1.55, game.score * 0.036);
      const speed = base + ramp;
      if (game.activePowerUp && game.activePowerUp.type === "slow") {
        return speed * 0.54;
      }
      return speed;
    }

    function updateCameraTarget() {
      const top = game.stack[game.stack.length - 1];
      if (!top) return;
      const desiredTopScreenY = game.height * 0.62;
      game.targetCameraY = Math.max(0, desiredTopScreenY - top.y);
    }

    function spawnSwingBlock() {
      const top = game.stack[game.stack.length - 1];
      const nextFloor = game.score + 1;
      let powerUp = null;
      if (nextFloor >= game.nextPowerUpFloor) {
        powerUp = POWERUP_TYPES[randomInt(0, POWERUP_TYPES.length - 1)];
        game.nextPowerUpFloor = nextFloor + randomInt(8, 12);
      }

      const w = top ? top.w : game.baseWidth;
      const y = (top ? top.y : getBaseY()) - Math.max(125, game.height * 0.28);
      game.swingBlock = {
        x: game.width / 2,
        y,
        w,
        h: game.blockHeight,
        paletteIdx: nextFloor % 3,
        powerUp,
        squash: 0,
        angle: 0
      };
      // Start near edge smoothly
      game.swingPhase = Math.random() < 0.5 ? -Math.PI * 0.42 : Math.PI * 0.42;
      game.swingSpeed = getCurrentSpeed();
    }

    function addShake(intensity, duration) {
      if (game.reducedMotion) return;
      const dur = Math.max(0.08, duration || 0.22);
      if (intensity >= game.shakeIntensity || game.shakeTime <= 0) {
        game.shakeIntensity = intensity;
        game.shakeMaxTime = dur;
        game.shakeTime = dur;
      } else {
        game.shakeIntensity = Math.max(game.shakeIntensity, intensity * 0.85);
        game.shakeTime = Math.max(game.shakeTime, dur * 0.8);
      }
    }

    function addFlash(color, alpha) {
      if (game.reducedMotion) return;
      game.flashColor = color;
      game.flashAlpha = Math.max(game.flashAlpha, alpha);
    }

    function spawnBurst(x, y, color, count, speed) {
      const maxParticles = game.reducedMotion ? Math.ceil(count * 0.45) : count;
      for (let i = 0; i < maxParticles; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 0.85) * speed;
        game.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          r: 2 + Math.random() * 3.5,
          color,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75
        });
      }
    }

    function spawnBreakScatter(x, y, w, h, paletteIdx, dir, intensity) {
      const skin = window.CloudSkins.getBlockSkin(game.selectedBlockSkin);
      const pal = skin.palettes[paletteIdx % skin.palettes.length];
      const colors = [pal.main, pal.top, pal.dark, pal.window, "#fef3c7"];
      const baseCount = Math.round(14 + intensity * 12);
      const count = game.reducedMotion ? Math.max(6, Math.ceil(baseCount * 0.45)) : baseCount;

      for (let i = 0; i < count; i++) {
        const isShard = i % 3 !== 0;
        const spreadX = (Math.random() - 0.5) * Math.max(12, w * 0.9);
        const spreadY = (Math.random() - 0.5) * Math.max(10, h * 0.7);
        const pushDir = dir !== 0 ? dir : (Math.random() < 0.5 ? -1 : 1);
        const vx = pushDir * (70 + Math.random() * 210 * intensity) + (Math.random() - 0.5) * 95;
        const vy = -(110 + Math.random() * 240 * intensity);
        const life = 0.5 + Math.random() * 0.55;
        game.particles.push({
          x: x + spreadX,
          y: y + spreadY,
          vx,
          vy,
          r: isShard ? (3.5 + Math.random() * 5.5) : (2 + Math.random() * 3),
          w: isShard ? (5 + Math.random() * 7) : 0,
          h: isShard ? (4 + Math.random() * 6) : 0,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 8),
          shape: isShard ? "shard" : "dot",
          color: colors[i % colors.length],
          gravity: isShard ? 760 : 420,
          life,
          maxLife: life
        });
      }

      // Fine white dust puffs along break seam
      const dustCount = game.reducedMotion ? 3 : 7;
      for (let i = 0; i < dustCount; i++) {
        const life = 0.32 + Math.random() * 0.28;
        game.particles.push({
          x: x + (Math.random() - 0.5) * Math.max(10, w * 0.5),
          y: y + (Math.random() - 0.5) * h * 0.4,
          vx: (dir || 0) * (35 + Math.random() * 70) + (Math.random() - 0.5) * 65,
          vy: -30 - Math.random() * 65,
          r: 3 + Math.random() * 4.5,
          shape: "dot",
          color: "rgba(241, 245, 249, 0.85)",
          gravity: 110,
          life,
          maxLife: life
        });
      }

      // Bright high-velocity sparks shooting off the cut boundary
      const sparkCount = game.reducedMotion ? 3 : Math.round(7 + intensity * 6);
      for (let i = 0; i < sparkCount; i++) {
        const life = 0.18 + Math.random() * 0.22;
        game.particles.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * h * 0.8,
          vx: (dir || 1) * (150 + Math.random() * 260) + (Math.random() - 0.5) * 70,
          vy: -(90 + Math.random() * 220),
          r: 1.8 + Math.random() * 1.8,
          shape: "dot",
          color: i % 2 === 0 ? "#fef08a" : "#ffffff",
          gravity: 520,
          life,
          maxLife: life
        });
      }
    }

    function spawnDust(x, y, w) {
      const count = game.reducedMotion ? 5 : 10;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        game.particles.push({
          x: x + side * (w * 0.42 + Math.random() * 6),
          y: y + Math.random() * 6,
          vx: side * (30 + Math.random() * 60),
          vy: -15 - Math.random() * 35,
          r: 2.5 + Math.random() * 3.5,
          color: "rgba(241, 245, 249, 0.85)",
          life: 0.3 + Math.random() * 0.25,
          maxLife: 0.55
        });
      }
    }

    function spawnPopup(x, y, text, color, size) {
      game.popups.push({
        x,
        y,
        vy: -56,
        text,
        color: color || "#fef08a",
        size: size || 20,
        life: 0.95,
        maxLife: 0.95
      });
    }

    function setCatMood(mood, duration) {
      game.cat.mood = mood;
      game.cat.moodTimer = Math.max(game.cat.moodTimer, duration || 1.2);
      if (mood === "cheer" || mood === "surprised" || mood === "cover") {
        game.cat.hopY = 12;
      }
    }

    function sendCrowToBlock() {
      const crow = game.crow;
      if (!game.swingBlock || game.phase !== "playing" || game.fallingBlock) return false;
      crow.mode = "block";
      crow.blockSide = Math.random() < 0.5 ? -1 : 1;
      crow.tauntPhase = 0;
      crow.flyTimer = 0;
      return true;
    }

    function shooCrow(fromHit) {
      const crow = game.crow;
      if (!crow) return false;
      if (crow.mode === "escape") return false;
      if (!fromHit && crow.mode !== "block") return false;

      // Launch crow away in a dramatic arc
      crow.escapeX = crow.screenX > -100 ? crow.screenX : game.width / 2;
      crow.escapeY = crow.screenY > -100 ? crow.screenY : 70;
      const escapeDir = crow.escapeX < game.width / 2 ? -1 : 1;
      crow.escapeVx = escapeDir * (220 + Math.random() * 80);
      crow.escapeVy = -190 - Math.random() * 50;
      crow.dir = escapeDir;
      const wasOnBlock = crow.mode === "block";
      crow.mode = "escape";
      crow.flyTimer = 1.6;

      // Bonus coins for shooing the crow!
      let bonus = wasOnBlock ? 5 : 2;
      if (game.activePowerUp && game.activePowerUp.type === "double") {
        bonus *= 2;
      }
      game.coins += bonus;
      game.runCoins += bonus;
      saveProgress();

      // Feather burst + sound + cat cheers!
      spawnBurst(crow.escapeX, crow.escapeY - game.cameraY, "#312e81", 12, 130);
      spawnPopup(crow.escapeX, crow.escapeY - game.cameraY - 18, `SHOO! +${bonus}`, "#fde047", 18);
      window.CloudAudio.playSFX("coin");
      setCatMood("cheer", 1.1);
      if (cb.onHUDUpdate) cb.onHUDUpdate();
      return true;
    }

    function hoverScareCrow() {
      const crow = game.crow;
      if (!crow || crow.mode !== "beam" || crow.flyTimer > 0 || game.crowHoverCooldown > 0) return false;
      crow.startPos = crow.pos;
      crow.targetPos = crow.pos < 0.5
        ? 0.68 + Math.random() * 0.2
        : 0.1 + Math.random() * 0.22;
      crow.flyTimer = 0.78;
      game.crowHoverCooldown = 0.55;
      return true;
    }

    function hitTestCrow(x, y) {
      const crow = game.crow;
      if (!crow || crow.mode === "escape" || game.phase !== "playing" || game.paused) return false;
      const dx = x - crow.screenX;
      const dy = y - crow.screenY;
      // Generous 48px radius for effortless mobile & desktop tapping
      return (dx * dx + dy * dy) <= (48 * 48);
    }

    function updateWind(dt) {
      if (game.score < 8) {
        game.windTarget = 0;
      } else {
        game.windTimer -= dt;
        if (game.windTimer <= 0) {
          game.windTimer = 5.5 + Math.random() * 5.0;
          const level = Math.min(1, (game.score - 8) / 28);
          const strength = 26 + level * 62; // Gentle breeze -> moderate upper-sky wind
          game.windDir = Math.random() < 0.5 ? -1 : 1;
          game.windTarget = game.windDir * strength;
          if (Math.abs(game.windTarget) > 55 && game.cat.mood === "chase") {
            setCatMood("surprised", 0.9);
          }
        } else if (game.windTarget === 0) {
          game.windDir = Math.random() < 0.5 ? -1 : 1;
          game.windTarget = game.windDir * 28;
        }
      }
      game.wind += (game.windTarget - game.wind) * Math.min(1, dt * 1.8);
    }

    function updateCatAndCrow(dt) {
      const cat = game.cat;
      const crow = game.crow;

      // Track idle time for napping cat
      if (game.phase === "playing" && !game.fallingBlock) {
        game.idleTime += dt;
      } else {
        game.idleTime = 0;
      }

      // Parachute descent during collapse & game over
      if (cat.mood === "parachute") {
        cat.chutePhase += dt * 2.6;
        cat.chuteY = Math.min(game.height - 54, cat.chuteY + 72 * dt);
        cat.chuteX += Math.sin(cat.chutePhase) * 28 * dt;
        return;
      }

      // Update cat mood timer
      if (cat.moodTimer > 0) {
        cat.moodTimer -= dt;
        if (cat.moodTimer <= 0) {
          cat.mood = "chase";
        }
      }

      // Nap if player waits too long (>= 6.5s) and cat isn't reacting
      if (game.idleTime >= 6.5 && cat.mood === "chase") {
        cat.mood = "nap";
      } else if (game.idleTime < 6.5 && cat.mood === "nap") {
        cat.mood = "chase";
      }

      // Decay hop bounce
      if (cat.hopY > 0) {
        cat.hopY = Math.max(0, cat.hopY - 42 * dt);
      }

      // Cat gets slightly more energetic at higher floors
      const energy = 1 + Math.min(0.65, game.score * 0.02);
      cat.speed = 0.115 * energy;

      // Chase crow along crane beam when awake
      if (cat.mood === "chase") {
        const targetPos = crow.mode === "block" ? 0.5 : crow.pos;
        const diff = targetPos - cat.pos;
        if (Math.abs(diff) > 0.04) {
          cat.dir = diff > 0 ? 1 : -1;
          cat.pos += cat.dir * cat.speed * dt;
        }
        cat.pos = Math.max(0.08, Math.min(0.88, cat.pos));
      }

      // Crow logic: escape arc / perched on swinging block / teasing on beam
      if (crow.mode === "escape") {
        crow.flyTimer -= dt;
        crow.escapeX += crow.escapeVx * dt;
        crow.escapeY += crow.escapeVy * dt;
        crow.escapeVy += 120 * dt;
        if (crow.flyTimer <= 0) {
          crow.mode = "beam";
          crow.pos = crow.escapeVx > 0 ? 0.84 : 0.16;
          crow.altY = 0;
          crow.flyTimer = 0;
          crow.nextBlockVisit = 10 + Math.random() * 6;
        }
        return;
      }

      if (crow.mode === "block") {
        crow.tauntPhase += dt * 5.2;
        if (!game.swingBlock || game.fallingBlock) {
          crow.mode = "beam";
          crow.flyTimer = 0.7;
          crow.startPos = 0.5;
          crow.targetPos = Math.random() < 0.5 ? 0.18 : 0.8;
          crow.nextBlockVisit = 10 + Math.random() * 6;
        }
        return;
      }

      // Beam mode: sometimes fly down to land on swinging block!
      if (game.score >= 1 && game.swingBlock && !game.fallingBlock) {
        crow.nextBlockVisit -= dt;
        if (crow.nextBlockVisit <= 0) {
          sendCrowToBlock();
          return;
        }
      }

      if (crow.flyTimer > 0) {
        crow.flyTimer = Math.max(0, crow.flyTimer - dt);
        const p = 1 - crow.flyTimer / 0.85;
        crow.pos = crow.startPos + (crow.targetPos - crow.startPos) * p;
        crow.altY = Math.sin(p * Math.PI) * 34;
        crow.dir = crow.targetPos >= crow.startPos ? 1 : -1;
      } else {
        crow.altY = 0;
        crow.tauntPhase += dt * 4.2;
        crow.dir = cat.pos > crow.pos ? 1 : -1;
        if (Math.abs(crow.pos - cat.pos) < 0.14 && cat.mood !== "nap") {
          // Flap away to opposite side!
          crow.startPos = crow.pos;
          crow.targetPos = crow.pos < 0.5
            ? 0.62 + Math.random() * 0.24
            : 0.12 + Math.random() * 0.26;
          crow.flyTimer = 0.85;
          cat.hopY = 9;
        }
      }
    }

    function activatePowerUp(type, block) {
      const meta = window.CloudRenderer.POWERUP_META[type];
      setCatMood("cheer", 1.8);
      game.crowdMode = "powerup";
      game.crowdTimer = 2.6;
      spawnPopup(block.x, block.y - 34, `${meta.icon} ${meta.label}!`, meta.color, 21);
      spawnBurst(block.x, block.y + block.h / 2, meta.color, 20, 175);
      addFlash(meta.color, 0.22);
      addShake(6, 0.2);

      if (type === "slow") {
        game.activePowerUp = { type: "slow", remaining: 5 };
        window.CloudAudio.playSFX("power_slow");
      } else if (type === "wide") {
        const top = game.stack[game.stack.length - 1];
        if (top) {
          top.w = Math.min(game.baseWidth, top.w + Math.max(26, game.baseWidth * 0.22));
        }
        window.CloudAudio.playSFX("power_wide");
      } else if (type === "magnet") {
        game.activePowerUp = { type: "magnet", remaining: 2 };
        window.CloudAudio.playSFX("power_magnet");
      } else if (type === "safety") {
        game.safetyNet = true;
        window.CloudAudio.playSFX("power_safety");
      } else if (type === "double") {
        game.activePowerUp = { type: "double", remaining: 10 };
        window.CloudAudio.playSFX("power_double");
      }
    }

    function consumeTimedPowerUp(typeFilter) {
      if (!game.activePowerUp) return;
      if (typeFilter && game.activePowerUp.type !== typeFilter) return;
      game.activePowerUp.remaining -= 1;
      if (game.activePowerUp.remaining <= 0) {
        game.activePowerUp = null;
      }
    }

    function updateComboMultiplier() {
      if (game.comboMeter >= 75) game.comboMultiplier = 3;
      else if (game.comboMeter >= 35) game.comboMultiplier = 2;
      else game.comboMultiplier = 1;
    }

    function activateFever() {
      if (game.feverActive) return; // Prevent duplicate activation / overlapping timers
      game.feverActive = true;
      game.feverTimer = 8.0;
      game.comboMeter = 100;
      game.comboMultiplier = 3;
      window.CloudAudio.setFeverMode(true);
      window.CloudAudio.playSFX("newbest");
      setCatMood("cheer", 2.4);
      game.crowdMode = "newbest";
      game.crowdTimer = 3.0;
      spawnPopup(game.width / 2, (game.stack[game.stack.length - 1]?.y || getBaseY()) - 86, "★ FEVER MODE! 8s ★", "#fde047", 24);
      addFlash("#fde047", 0.24);
      addShake(7, 0.24);
      if (cb.onHUDUpdate) cb.onHUDUpdate();
    }

    function endFever(showPopup) {
      if (!game.feverActive) return;
      game.feverActive = false;
      game.feverTimer = 0;
      window.CloudAudio.setFeverMode(false);
      if (showPopup && game.stack.length > 0) {
        spawnPopup(game.width / 2, game.stack[game.stack.length - 1].y - 60, "FEVER OVER", "#e2e8f0", 18);
      }
      if (cb.onHUDUpdate) cb.onHUDUpdate();
    }

    function dropPerfectTest() {
      if (game.phase !== "playing" || game.paused || game.fallingBlock || !game.swingBlock) return false;
      const top = game.stack[game.stack.length - 1];
      if (!top) return false;
      game.swingBlock.x = top.x;
      dropBlock();
      return true;
    }

    function startNewRun() {
      computeBaseMetrics();
      game.phase = "playing";
      game.paused = false;
      game.locked = false;
      game.score = 0;
      game.runCoins = 0;
      game.combo = 0;
      game.bestCombo = 0;
      game.comboMeter = 0;
      game.comboMultiplier = 1;
      game.feverActive = false;
      game.feverTimer = 0;
      window.CloudAudio.setFeverMode(false);
      game.newBestTriggered = false;
      game.continueUsed = false;
      game.activePowerUp = null;
      game.safetyNet = false;
      game.nextPowerUpFloor = randomInt(8, 12);
      game.slices = [];
      game.particles = [];
      game.rings = [];
      game.popups = [];
      game.fallingBlock = null;
      game.shakeTime = 0;
      game.flashAlpha = 0;
      game.cameraY = 0;
      game.targetCameraY = 0;
      game.collapseTimer = 0;
      game.wind = 0;
      game.windTarget = 0;
      game.windTimer = 5;
      game.idleTime = 0;
      game.cat.mood = "chase";
      game.cat.moodTimer = 0;
      game.cat.hopY = 0;
      game.crow.mode = "beam";
      game.crow.nextBlockVisit = 10 + Math.random() * 5;
      game.crow.flyTimer = 0;

      game.stack = [
        {
          x: game.width / 2,
          y: getBaseY(),
          w: game.baseWidth,
          h: game.blockHeight,
          paletteIdx: 0,
          isBase: true,
          squash: 0,
          angle: 0
        }
      ];

      window.CloudAudio.setPaused(false);
      window.CloudAudio.resetTrack();
      window.CloudAudio.setTowerHeight(0);
      spawnSwingBlock();
      window.CloudSDK.gameplayStart();
      if (cb.onHUDUpdate) cb.onHUDUpdate();
    }

    function continueRun() {
      if (game.continueUsed) return;
      game.continueUsed = true;
      game.phase = "playing";
      game.paused = false;
      game.collapseTimer = 0;
      game.fallingBlock = null;

      // Restore collapsed blocks upright & gently widen top if very thin
      const baseY = getBaseY();
      for (let i = 0; i < game.stack.length; i++) {
        const b = game.stack[i];
        b.y = baseY - i * game.blockHeight;
        b.vx = 0;
        b.vy = 0;
        b.vAngle = 0;
        b.angle = 0;
        b.squash = 0;
      }
      const top = game.stack[game.stack.length - 1];
      if (top) {
        top.w = Math.max(top.w, Math.round(game.baseWidth * 0.55));
        top.x = game.width / 2;
      }
      updateCameraTarget();
      game.cameraY = game.targetCameraY;
      spawnSwingBlock();
      window.CloudAudio.setPaused(false);
      window.CloudSDK.gameplayStart();
      if (cb.onHUDUpdate) cb.onHUDUpdate();
    }

    function dropBlock() {
      if (game.phase !== "playing" || game.paused || game.locked) return;
      if (window.CloudSDK.isAdBusy()) return;

      // Input buffering: if previous block is still falling, queue the next drop briefly
      if (game.fallingBlock || !game.swingBlock) {
        if (game.fallingBlock) {
          game.dropBuffered = true;
        }
        return;
      }

      game.dropBuffered = false;
      game.dropCooldown = 0.06;
      game.idleTime = 0;
      if (game.cat.mood === "nap") game.cat.mood = "chase";
      window.CloudAudio.unlock();
      window.CloudAudio.playSFX("drop");

      const top = game.stack[game.stack.length - 1];
      let dropX = game.swingBlock.x;

      // Magnet auto-aligns next 2 drops directly above stack
      const magnetActive = game.activePowerUp && game.activePowerUp.type === "magnet";
      if (magnetActive && top) {
        dropX = top.x;
        spawnBurst(dropX, game.swingBlock.y + game.blockHeight / 2, "#c084fc", 10, 90);
      }

      game.fallingBlock = {
        x: dropX,
        y: game.swingBlock.y,
        w: game.swingBlock.w,
        h: game.swingBlock.h,
        vy: 360,
        paletteIdx: game.swingBlock.paletteIdx,
        powerUp: game.swingBlock.powerUp,
        squash: 0,
        angle: 0,
        usedMagnet: magnetActive
      };
      game.swingBlock = null;
    }

    function triggerTowerCollapse() {
      game.phase = "collapsing";
      game.collapseTimer = 0.9;
      game.dropBuffered = false;
      window.CloudSDK.gameplayStop();
      endFever(false);
      window.CloudAudio.playSFX("gameover");
      game.cat.mood = "parachute";
      game.cat.moodTimer = 999;
      game.cat.chuteX = game.width * (0.25 + game.cat.pos * 0.5);
      game.cat.chuteY = 72;
      game.cat.chutePhase = 0;
      addShake(15, 0.42);
      addFlash("#fb7185", 0.22);

      // Give top several blocks tumble velocities + debris scatter
      const startIdx = Math.max(1, game.stack.length - 10);
      for (let i = startIdx; i < game.stack.length; i++) {
        const b = game.stack[i];
        const dir = i % 2 === 0 ? 1 : -1;
        b.vx = dir * (55 + Math.random() * 110);
        b.vy = -90 - Math.random() * 130;
        b.vAngle = dir * (1.5 + Math.random() * 2.2);
        if (i >= game.stack.length - 3) {
          spawnBreakScatter(b.x, b.y + b.h / 2, b.w, b.h, b.paletteIdx, dir, 1.0);
        }
      }
    }

    function finishLanding(fb) {
      const top = game.stack[game.stack.length - 1];
      const deltaX = fb.x - top.x;
      const absDelta = Math.abs(deltaX);

      // Complete miss
      if (absDelta >= top.w) {
        if (game.safetyNet) {
          // Forgive complete miss!
          game.safetyNet = false;
          window.CloudAudio.playSFX("save_net");
          spawnPopup(top.x, top.y - 36, "🛡 SAVED!", "#2dd4bf", 22);
          spawnBurst(top.x, top.y, "#2dd4bf", 18, 160);
          addFlash("#2dd4bf", 0.22);
          addShake(6, 0.2);

          const savedBlock = {
            x: top.x,
            y: top.y - game.blockHeight,
            w: top.w,
            h: game.blockHeight,
            paletteIdx: fb.paletteIdx,
            squash: 0.9,
            angle: 0
          };
          game.stack.push(savedBlock);
          game.score += 1;
          window.CloudAudio.setTowerHeight(game.score);
          if (fb.powerUp) {
            activatePowerUp(fb.powerUp, savedBlock);
          }
          if (game.activePowerUp && game.activePowerUp.type === "slow") {
            consumeTimedPowerUp("slow");
          } else if (fb.usedMagnet) {
            consumeTimedPowerUp("magnet");
          } else if (game.activePowerUp && game.activePowerUp.type === "double") {
            consumeTimedPowerUp("double");
          }
          checkBestAndCoins(false);
          updateCameraTarget();
          spawnSwingBlock();
          if (cb.onHUDUpdate) cb.onHUDUpdate();
          return;
        }

        // Real miss: turn block into falling slice, scatter shards, and collapse tower
        const missDir = deltaX > 0 ? 1 : -1;
        spawnBreakScatter(fb.x, top.y, fb.w, fb.h, fb.paletteIdx, missDir, 1.35);
        addShake(13, 0.34);
        game.slices.push({
          x: fb.x,
          y: fb.y,
          w: fb.w,
          h: fb.h,
          vx: missDir * 125,
          vy: -60,
          angle: 0,
          vAngle: missDir * 3.8,
          paletteIdx: fb.paletteIdx,
          life: 1.4
        });
        triggerTowerCollapse();
        if (cb.onHUDUpdate) cb.onHUDUpdate();
        return;
      }

      // Check Perfect Drop
      const isPerfect = absDelta <= PERFECT_TOLERANCE || fb.usedMagnet;
      let newW = top.w;
      let newX = top.x;

      if (isPerfect) {
        game.perfects = (game.perfects || 0) + 1;
        game.combo += 1;
        if (game.combo > game.bestCombo) game.bestCombo = game.combo;

        // Fill star combo meter & update coin multiplier (max ×3)
        game.comboMeter = Math.min(100, game.comboMeter + 28);
        updateComboMultiplier();

        // 5 consecutive perfect drops trigger Fever Mode (8s)
        if (game.combo > 0 && game.combo % 5 === 0 && !game.feverActive) {
          activateFever();
        }

        // Every 5 perfects in a row widens slightly
        if (game.combo % 5 === 0) {
          newW = Math.min(game.baseWidth, newW + 18);
          spawnPopup(top.x, top.y - 68, "WIDTH UP!", "#34d399", 18);
        }

        window.CloudAudio.playSFX("perfect", game.combo);
        setCatMood("cheer", 1.5);
        const shouts = ["WOW!", "NICE!", "AWESOME!", "WHOA!", "AMAZING!", "BOOM!"];
        game.balloonShout = shouts[Math.floor(Math.random() * shouts.length)];
        game.balloonShoutTimer = 1.9;
        game.rings.push({
          x: newX,
          y: top.y - game.blockHeight,
          w: newW,
          h: game.blockHeight,
          color: "#fef08a",
          life: 0.45,
          maxLife: 0.45
        });
        spawnBurst(newX, top.y - game.blockHeight / 2, "#fde047", 14, 150);
        spawnPopup(
          newX,
          top.y - game.blockHeight - 24,
          game.combo > 1 ? `PERFECT ×${game.combo}!` : "PERFECT!",
          "#fef08a",
          22
        );
        addFlash("#ffffff", 0.14);
        addShake(4, 0.14);
      } else {
        // Slice overhang
        if (game.combo >= 2) {
          spawnPopup(top.x, top.y - 68, "COMBO LOST", "#fb7185", 16);
        }
        game.combo = 0;
        if (!game.feverActive) {
          game.comboMeter = Math.max(0, game.comboMeter - 26);
          updateComboMultiplier();
        }
        const overlapW = top.w - absDelta;
        const sliceW = absDelta;
        newW = Math.max(8, overlapW);
        newX = top.x + deltaX / 2;

        const sliceDir = deltaX > 0 ? 1 : -1;
        const sliceX = deltaX > 0
          ? newX + newW / 2 + sliceW / 2
          : newX - newW / 2 - sliceW / 2;

        game.slices.push({
          x: sliceX,
          y: top.y - game.blockHeight,
          w: sliceW,
          h: game.blockHeight,
          vx: sliceDir * (110 + Math.random() * 80),
          vy: -95,
          angle: 0,
          vAngle: sliceDir * (3.2 + Math.random() * 2.8),
          paletteIdx: fb.paletteIdx,
          life: 1.25
        });

        // Break shake & scattered rubble shards along the cut seam
        const cutSeamX = sliceDir > 0 ? newX + newW / 2 : newX - newW / 2;
        const breakRatio = Math.min(1.4, Math.max(0.55, (sliceW / game.baseWidth) * 2.2));
        spawnBreakScatter(
          cutSeamX,
          top.y - game.blockHeight / 2,
          Math.max(18, sliceW),
          game.blockHeight,
          fb.paletteIdx,
          sliceDir,
          breakRatio
        );
        addShake(5.5 + breakRatio * 4.5, 0.22);
        addFlash("#ffffff", 0.08);

        window.CloudAudio.playSFX("land");
        window.CloudAudio.playSFX("slice");
        const isNearMiss = newW < game.baseWidth * 0.34 || sliceW >= top.w * 0.42;
        setCatMood(isNearMiss ? "cover" : "surprised", isNearMiss ? 1.4 : 0.75);
      }

      const placed = {
        x: newX,
        y: top.y - game.blockHeight,
        w: newW,
        h: game.blockHeight,
        paletteIdx: fb.paletteIdx,
        squash: 0.85,
        angle: 0
      };
      game.stack.push(placed);
      spawnDust(newX, placed.y + placed.h, newW);

      game.score += 1;
      window.CloudAudio.setTowerHeight(game.score);

      // Consume timed power-up uses (slow, magnet, double)
      if (fb.usedMagnet) {
        consumeTimedPowerUp("magnet");
      } else if (game.activePowerUp && game.activePowerUp.type === "slow") {
        consumeTimedPowerUp("slow");
      } else if (game.activePowerUp && game.activePowerUp.type === "double") {
        consumeTimedPowerUp("double");
      }

      // Activate power-up if landing on a special glowing block
      if (fb.powerUp) {
        activatePowerUp(fb.powerUp, placed);
      }

      checkBestAndCoins(isPerfect);
      updateCameraTarget();
      spawnSwingBlock();
      if (cb.onHUDUpdate) cb.onHUDUpdate();
    }

    function checkBestAndCoins(isPerfect) {
      let earned = 1;
      if (isPerfect) earned += Math.min(3, Math.floor(game.combo / 2) + 1);
      // Apply combo meter multiplier (×1 / ×2 / ×3) to eligible gameplay coin rewards
      earned *= game.comboMultiplier;
      if (game.activePowerUp && game.activePowerUp.type === "double") {
        earned *= 2;
      }
      game.coins += earned;
      game.runCoins += earned;
      if (isPerfect || earned >= 2) {
        window.CloudAudio.playSFX("coin");
      }

      if (game.score > game.bestScore) {
        game.bestScore = game.score;
        if (!game.newBestTriggered && game.score > 1) {
          game.newBestTriggered = true;
          game.crowdMode = "newbest";
          game.crowdTimer = 3.6;
          window.CloudAudio.playSFX("newbest");
          spawnPopup(game.width / 2, game.stack[game.stack.length - 1].y - 54, "NEW BEST!", "#fbbf24", 24);
        }
      }
      saveProgress();
    }

    function step(dt) {
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      if (game.paused) return;

      game.time += clampedDt;

      // Smooth camera rise
      game.cameraY += (game.targetCameraY - game.cameraY) * Math.min(1, clampedDt * 6.5);

      // Decay shake & flash
      if (game.shakeTime > 0) game.shakeTime = Math.max(0, game.shakeTime - clampedDt);
      if (game.flashAlpha > 0) game.flashAlpha = Math.max(0, game.flashAlpha - clampedDt * 1.4);
      if (game.crowdTimer > 0) {
        game.crowdTimer = Math.max(0, game.crowdTimer - clampedDt);
        if (game.crowdTimer <= 0) game.crowdMode = "walk";
      }
      if (game.balloonShoutTimer > 0) {
        game.balloonShoutTimer = Math.max(0, game.balloonShoutTimer - clampedDt);
      }
      if (game.crowHoverCooldown > 0) {
        game.crowHoverCooldown = Math.max(0, game.crowHoverCooldown - clampedDt);
      }
      // Smoothly ease sloth up one step every 3 blocks placed!
      const slothTarget = Math.min(1, Math.floor(game.score / 3) / 10);
      game.slothProgress += (slothTarget - game.slothProgress) * Math.min(1, clampedDt * 2.2);

      // Recover block squash
      for (let i = 0; i < game.stack.length; i++) {
        const b = game.stack[i];
        if (b.squash > 0.001) {
          b.squash *= Math.pow(0.002, clampedDt);
        } else {
          b.squash = 0;
        }
      }

      // Update slices
      for (let i = game.slices.length - 1; i >= 0; i--) {
        const s = game.slices[i];
        s.vy += 880 * clampedDt;
        s.x += s.vx * clampedDt;
        s.y += s.vy * clampedDt;
        s.angle += s.vAngle * clampedDt;
        s.life -= clampedDt;
        if (s.life <= 0) game.slices.splice(i, 1);
      }

      // Update particles (dots & rotating break shards)
      for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i];
        p.vy += (p.gravity || 260) * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.vAngle) p.angle = (p.angle || 0) + p.vAngle * clampedDt;
        p.life -= clampedDt;
        if (p.life <= 0) game.particles.splice(i, 1);
      }

      // Update rings
      for (let i = game.rings.length - 1; i >= 0; i--) {
        const r = game.rings[i];
        r.life -= clampedDt;
        if (r.life <= 0) game.rings.splice(i, 1);
      }

      // Update popups
      for (let i = game.popups.length - 1; i >= 0; i--) {
        const pop = game.popups[i];
        pop.y += pop.vy * clampedDt;
        pop.vy *= Math.pow(0.3, clampedDt);
        pop.life -= clampedDt;
        if (pop.life <= 0) game.popups.splice(i, 1);
      }

      if (game.phase === "collapsing") {
        updateCatAndCrow(clampedDt);
        const startIdx = Math.max(1, game.stack.length - 10);
        for (let i = startIdx; i < game.stack.length; i++) {
          const b = game.stack[i];
          b.vy = (b.vy || 0) + 640 * clampedDt;
          b.x += (b.vx || 0) * clampedDt;
          b.y += b.vy * clampedDt;
          b.angle = (b.angle || 0) + (b.vAngle || 0) * clampedDt;
        }
        game.collapseTimer -= clampedDt;
        if (game.collapseTimer <= 0) {
          game.phase = "gameover";
          if (cb.onGameOver) cb.onGameOver();
        }
        return;
      }

      if (game.phase !== "playing") return;

      // Fever countdown & combo meter drainage (paused automatically when game.paused is true)
      if (game.feverActive) {
        game.feverTimer = Math.max(0, game.feverTimer - clampedDt);
        if (game.feverTimer <= 0) {
          endFever(true);
        }
      } else if (game.comboMeter > 0) {
        game.comboMeter = Math.max(0, game.comboMeter - 7.5 * clampedDt);
        updateComboMultiplier();
        if (game.comboMeter === 0 && game.combo >= 2) {
          game.combo = 0;
        }
      }

      updateWind(clampedDt);
      updateCatAndCrow(clampedDt);

      // Update swinging block + elastic spring crane rope bounce!
      if (game.swingBlock) {
        game.swingSpeed = getCurrentSpeed();
        game.swingPhase += game.swingSpeed * clampedDt;
        const offset = Math.sin(game.swingPhase) * game.swingAmp;
        game.swingBlock.x = game.width / 2 + offset;

        // Spring crane rope vertical bounce (scales mildly with height for fun skill!)
        const slowFactor = game.activePowerUp && game.activePowerUp.type === "slow" ? 0.55 : 1;
        const springAmp = Math.min(18, 6 + game.score * 0.35) * slowFactor;
        game.springPhase += (3.8 + Math.min(1.6, game.score * 0.04)) * slowFactor * clampedDt;
        game.springOffsetY = Math.sin(game.springPhase) * springAmp;

        // Slight natural pendulum tilt & arc lift (plus wind sway & crow weight!)
        const windTilt = (game.wind / 100) * 0.04;
        const crowTilt = game.crow.mode === "block" ? game.crow.blockSide * 0.14 : 0;
        game.swingBlock.angle = Math.cos(game.swingPhase) * 0.055 + windTilt + crowTilt;
        const top = game.stack[game.stack.length - 1];
        const baseSwingY = (top ? top.y : getBaseY()) - Math.max(125, game.height * 0.28);
        game.swingBlock.y = baseSwingY - Math.pow(Math.sin(game.swingPhase), 2) * 14 + game.springOffsetY;
      }

      if (game.dropCooldown > 0) game.dropCooldown = Math.max(0, game.dropCooldown - clampedDt);

      // Update falling block (snappy arcade gravity + gentle wind drift)
      if (game.fallingBlock) {
        const fb = game.fallingBlock;
        fb.vy = Math.min(1500, fb.vy + 2450 * clampedDt); // terminal velocity
        fb.angle = (fb.angle || 0) * Math.exp(-9 * clampedDt); // level out in the air
        fb.squash = -0.3 * fb.vy / 1500; // stretch with speed
        fb.y += fb.vy * clampedDt;
        if (!fb.usedMagnet && Math.abs(game.wind) > 1) {
          fb.x += game.wind * clampedDt;
        }
        const top = game.stack[game.stack.length - 1];
        const landingY = top ? top.y - game.blockHeight : getBaseY();
        if (fb.y >= landingY) {
          fb.y = landingY;
          game.fallingBlock = null;
          finishLanding(fb);
          if (game.dropBuffered && game.phase === "playing" && game.swingBlock) {
            game.dropBuffered = false;
            dropBlock();
          }
        }
      }
    }

    function resize(w, h) {
      const prevW = game.width || w;
      const dx = (w - prevW) / 2;
      game.width = w;
      game.height = h;
      computeBaseMetrics();
      for (let i = 0; i < game.stack.length; i++) {
        game.stack[i].x += dx;
      }
      if (game.swingBlock) game.swingBlock.x += dx;
      if (game.fallingBlock) game.fallingBlock.x += dx;
      updateCameraTarget();
    }

    function setPaused(p) {
      if (game.phase !== "playing") return;
      game.paused = !!p;
      window.CloudAudio.setPaused(game.paused);
      if (game.paused) {
        window.CloudSDK.gameplayStop();
      } else {
        window.CloudSDK.gameplayStart();
      }
      if (cb.onHUDUpdate) cb.onHUDUpdate();
    }

    function toggleReducedMotion() {
      game.reducedMotion = !game.reducedMotion;
      saveProgress();
      return game.reducedMotion;
    }

    function buyOrEquipBlockSkin(id) {
      const skin = window.CloudSkins.getBlockSkin(id);
      if (game.unlockedBlockSkins.includes(id)) {
        game.selectedBlockSkin = id;
        saveProgress();
        return true;
      }
      if (game.coins >= skin.cost) {
        game.coins -= skin.cost;
        game.unlockedBlockSkins.push(id);
        game.selectedBlockSkin = id;
        saveProgress();
        window.CloudAudio.playSFX("coin");
        return true;
      }
      return false;
    }

    function buyOrEquipCraneSkin(id) {
      const skin = window.CloudSkins.getCraneSkin(id);
      if (game.unlockedCraneSkins.includes(id)) {
        game.selectedCraneSkin = id;
        saveProgress();
        return true;
      }
      if (game.coins >= skin.cost) {
        game.coins -= skin.cost;
        game.unlockedCraneSkins.push(id);
        game.selectedCraneSkin = id;
        saveProgress();
        window.CloudAudio.playSFX("coin");
        return true;
      }
      return false;
    }

    function selectCityTheme(id) {
      const theme = window.CloudSkins.getCityTheme(id);
      game.selectedCity = theme.id;
      window.CloudAudio.setCityThemeAudio(theme);
      saveProgress();
      return true;
    }

    function canContinueWithCoins() {
      return !game.continueUsed && game.coins >= CONTINUE_COIN_COST;
    }

    function spendCoinsToContinue() {
      if (!canContinueWithCoins()) return false;
      game.coins -= CONTINUE_COIN_COST;
      saveProgress();
      continueRun();
      return true;
    }

    loadProgress();

    return {
      game,
      CONTINUE_COIN_COST,
      loadProgress,
      worldToScreenY,
      startNewRun,
      continueRun,
      dropBlock,
      step,
      resize,
      setPaused,
      toggleReducedMotion,
      buyOrEquipBlockSkin,
      buyOrEquipCraneSkin,
      selectCityTheme,
      canContinueWithCoins,
      spendCoinsToContinue,
      saveProgress,
      sendCrowToBlock,
      shooCrow,
      hoverScareCrow,
      hitTestCrow,
      activateFever,
      dropPerfectTest
    };
  }

  window.CloudGame = {
    createGame,
    CONTINUE_COIN_COST
  };
})();
