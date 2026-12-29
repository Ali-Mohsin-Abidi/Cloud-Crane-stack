/* Cloud Crane Stack - Entry Point, UI Screens & Input Wiring */
(function () {
  const TEST_MODE = true; // Temporary testing toolbar — flip to false before publishing!

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const elScore = document.getElementById("hud-score");
  const elBest = document.getElementById("hud-best");
  const elCoins = document.getElementById("hud-coins");
  const elActivePU = document.getElementById("active-powerup");
  const elActivePUIcon = document.getElementById("active-powerup-icon");
  const elActivePULabel = document.getElementById("active-powerup-label");
  const elActivePUCount = document.getElementById("active-powerup-count");
  const elSafetyBadge = document.getElementById("safety-net-badge");
  const elWindBadge = document.getElementById("wind-badge");
  const elWindLabel = document.getElementById("wind-label");
  const elCombo = document.getElementById("combo-indicator");
  const elComboText = document.getElementById("combo-text");
  const elComboMeterWrap = document.getElementById("combo-meter-wrap");
  const elComboMeterFill = document.getElementById("combo-meter-fill");
  const elComboMultBadge = document.getElementById("combo-mult-badge");
  const elFeverCountdown = document.getElementById("fever-countdown");
  const elRotateHint = document.getElementById("rotate-hint");
  const btnDismissRotate = document.getElementById("btn-dismiss-rotate");

  const overlayPause = document.getElementById("overlay-pause");
  const overlayContinue = document.getElementById("overlay-continue");
  const overlayGameOver = document.getElementById("overlay-gameover");
  const overlaySkins = document.getElementById("overlay-skins");
  const loadingScreen = document.getElementById("loading-screen");
  const loadingBarFill = document.getElementById("loading-bar-fill");
  const loadingStatus = document.getElementById("loading-status");
  const btnStartPlay = document.getElementById("btn-start-play");
  const elPlayTapHint = document.getElementById("play-tap-hint");
  const elCrack1 = document.getElementById("crack-1");
  const elCrack2 = document.getElementById("crack-2");
  const testToolbar = document.getElementById("test-toolbar");
  const btnTestToggle = document.getElementById("btn-test-toggle");
  const testPanel = document.getElementById("test-panel");
  const btnTestFloors = document.getElementById("test-floors");
  const btnTestPowerUp = document.getElementById("test-powerup");
  const btnTestWind = document.getElementById("test-wind");
  const btnTestCoins = document.getElementById("test-coins");
  const btnTestFever = document.getElementById("test-fever");
  const btnTestPerfect = document.getElementById("test-perfect");
  const btnTestReset = document.getElementById("test-reset");
  const btnTestGameOver = document.getElementById("test-gameover");
  const adBlocker = document.getElementById("ad-blocker");

  const btnPause = document.getElementById("btn-pause");
  const btnSkins = document.getElementById("btn-skins");
  const btnResume = document.getElementById("btn-resume");
  const btnPauseSkins = document.getElementById("btn-pause-skins");
  const btnRestartPause = document.getElementById("btn-restart-pause");

  const toggleMusic = document.getElementById("toggle-music");
  const toggleSfx = document.getElementById("toggle-sfx");
  const toggleMotion = document.getElementById("toggle-motion");

  const btnContinueAd = document.getElementById("btn-continue-ad");
  const btnContinueCoins = document.getElementById("btn-continue-coins");
  const btnContinueNo = document.getElementById("btn-continue-no");
  const elContinueFloor = document.getElementById("continue-floor");
  const elContinueCoinLabel = document.getElementById("continue-coin-label");

  const elNewBestBadge = document.getElementById("new-best-badge");
  const elGoScore = document.getElementById("go-score");
  const elGoBest = document.getElementById("go-best");
  const elGoCoins = document.getElementById("go-coins");
  const elGoCombo = document.getElementById("go-combo");
  const btnRetry = document.getElementById("btn-retry");
  const btnGoSkins = document.getElementById("btn-go-skins");

  const elSkinsCoins = document.getElementById("skins-coins");
  const elSkinsGrid = document.getElementById("skins-grid");
  const tabBlocks = document.getElementById("tab-blocks");
  const tabCranes = document.getElementById("tab-cranes");
  const tabCities = document.getElementById("tab-cities");
  const btnCloseSkins = document.getElementById("btn-close-skins");

  let activeSkinTab = "blocks";
  let returnToOverlay = null; // "pause" | "gameover" | null
  let bg = window.CloudRenderer.createBackgroundData();
  let lastTs = 0;

  const engine = window.CloudGame.createGame({
    onHUDUpdate: updateHUD,
    onGameOver: handleGameOver
  });

  // Expose worldToScreenY on game object for renderer convenience
  engine.game.worldToScreenY = engine.worldToScreenY;
  window.CCSEngine = engine;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    engine.resize(w, h);
  }

  function updateHUD() {
    const g = engine.game;
    elScore.textContent = String(g.score);
    elBest.textContent = String(g.bestScore);
    elCoins.textContent = String(g.coins);
    elSkinsCoins.textContent = String(g.coins);

    if (g.activePowerUp) {
      const meta = window.CloudRenderer.POWERUP_META[g.activePowerUp.type];
      elActivePUIcon.textContent = meta.icon;
      elActivePULabel.textContent = meta.label;
      elActivePUCount.textContent = String(g.activePowerUp.remaining);
      elActivePU.style.borderColor = meta.color;
      elActivePU.classList.remove("hidden");
    } else {
      elActivePU.classList.add("hidden");
    }

    if (g.safetyNet) {
      elSafetyBadge.classList.remove("hidden");
    } else {
      elSafetyBadge.classList.add("hidden");
    }

    if (Math.abs(g.wind || 0) >= 8 && g.phase === "playing") {
      const lvl = Math.max(1, Math.round(Math.abs(g.wind) / 22));
      elWindLabel.textContent = g.wind >= 0 ? `${lvl} →` : `← ${lvl}`;
      elWindBadge.classList.remove("hidden");
    } else {
      elWindBadge.classList.add("hidden");
    }

    if (g.combo >= 2 && g.phase === "playing") {
      elComboText.textContent = `×${g.combo}`;
      elCombo.classList.remove("hidden");
    } else {
      elCombo.classList.add("hidden");
    }

    if (elComboMeterWrap) {
      const showMeter = (g.comboMeter > 0 || g.feverActive) && g.phase === "playing";
      elComboMeterWrap.classList.toggle("hidden", !showMeter);
      elComboMeterWrap.classList.toggle("fever-active", !!g.feverActive);
      if (elComboMeterFill) elComboMeterFill.style.width = `${Math.round(g.comboMeter)}%`;
      if (elComboMultBadge) elComboMultBadge.textContent = `×${g.comboMultiplier}`;
      if (elFeverCountdown) {
        elFeverCountdown.classList.toggle("hidden", !g.feverActive);
        if (g.feverActive) elFeverCountdown.textContent = `${g.feverTimer.toFixed(1)}s`;
      }
    }
  }

  function syncToggleButtons() {
    const setPill = (btn, on) => {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      const pill = btn.querySelector(".toggle-pill");
      pill.textContent = on ? "ON" : "OFF";
      pill.classList.toggle("on", on);
      pill.classList.toggle("off", !on);
    };
    setPill(toggleMusic, window.CloudAudio.isMusicEnabled());
    setPill(toggleSfx, window.CloudAudio.isSfxEnabled());
    setPill(toggleMotion, engine.game.reducedMotion);
  }

  function showGameOverScreen() {
    const g = engine.game;
    overlayContinue.classList.add("hidden");
    elGoScore.textContent = String(g.score);
    elGoBest.textContent = String(g.bestScore);
    elGoCoins.textContent = `+${g.runCoins}`;
    elGoCombo.textContent = String(g.bestCombo);
    elNewBestBadge.classList.toggle("hidden", !g.newBestTriggered);
    overlayGameOver.classList.remove("hidden");
    updateHUD();
  }

  function handleGameOver() {
    const g = engine.game;
    // Online matches manage their own result screen; never interrupt them with single-player ads/continue UI.
    if (document.body.classList.contains("in-match")) {
      overlayContinue.classList.add("hidden");
      overlayGameOver.classList.add("hidden");
      return;
    }
    const canAdContinue = !g.continueUsed && g.score >= 3 && window.CloudSDK.canOfferRewardedContinue();
    const canCoinContinue = !g.continueUsed && g.score >= 3 && engine.canContinueWithCoins();

    // Offer rewarded continue occasionally (never paired with a midgame ad at the same break)
    if (canAdContinue) {
      window.CloudSDK.markRewardedOfferShown();
      elContinueFloor.textContent = String(g.score);
      btnContinueAd.classList.remove("hidden");
      btnContinueCoins.classList.toggle("hidden", !canCoinContinue);
      elContinueCoinLabel.textContent = `Continue (${engine.CONTINUE_COIN_COST})`;
      overlayContinue.classList.remove("hidden");
      return;
    }

    // No rewarded continue offered at this break -> optional midgame ad only after game over
    if (window.CloudSDK.canShowMidgameAd() && g.score >= 2) {
      window.CloudSDK.requestMidgameAd(() => {
        showGameOverScreen();
      });
      return;
    }

    showGameOverScreen();
  }

  function openPause() {
    if (engine.game.phase !== "playing" || window.CloudSDK.isAdBusy()) return;
    if (!overlaySkins.classList.contains("hidden")) {
      closeSkins();
      return;
    }
    engine.setPaused(true);
    syncToggleButtons();
    overlayPause.classList.remove("hidden");
  }

  function closePause() {
    overlayPause.classList.add("hidden");
    engine.setPaused(false);
  }

  function renderSkinPreview(previewCanvas, skin, kind) {
    const pctx = previewCanvas.getContext("2d");
    const w = previewCanvas.width;
    const h = previewCanvas.height;
    pctx.clearRect(0, 0, w, h);

    if (kind === "blocks") {
      const p1 = skin.palettes[0];
      const p2 = skin.palettes[1 % skin.palettes.length];
      window.CloudRenderer.drawBlockPattern(pctx, 18, 28, w - 36, 20, skin, p1);
      window.CloudRenderer.drawBlockPattern(pctx, 26, 8, w - 52, 20, skin, p2);
    } else if (kind === "cities") {
      const grad = pctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgb(${skin.skyTop.join(",")})`);
      grad.addColorStop(0.55, `rgb(${skin.skyMid.join(",")})`);
      grad.addColorStop(1, `rgb(${skin.skyBot.join(",")})`);
      pctx.fillStyle = grad;
      pctx.fillRect(0, 0, w, h);
      if (skin.bgImage) {
        const img = new Image();
        img.onload = () => {
          pctx.imageSmoothingEnabled = false;
          pctx.drawImage(img, 0, 0, w, h);
        };
        img.src = skin.bgImage;
      }
    } else {
      // Crane boom mini preview
      pctx.fillStyle = skin.boom;
      pctx.fillRect(10, 12, w - 20, 12);
      pctx.fillStyle = skin.boomDark;
      pctx.fillRect(10, 22, w - 20, 4);
      pctx.fillStyle = skin.stripe;
      for (let x = 18; x < w - 18; x += 22) {
        pctx.beginPath();
        pctx.moveTo(x, 12);
        pctx.lineTo(x + 8, 12);
        pctx.lineTo(x + 3, 24);
        pctx.lineTo(x - 5, 24);
        pctx.closePath();
        pctx.fill();
      }
      pctx.strokeStyle = skin.cable;
      pctx.lineWidth = 2;
      pctx.beginPath();
      pctx.moveTo(w / 2 - 5, 26);
      pctx.lineTo(w / 2 - 5, 42);
      pctx.moveTo(w / 2 + 5, 26);
      pctx.lineTo(w / 2 + 5, 42);
      pctx.stroke();
      pctx.fillStyle = skin.hook;
      pctx.fillRect(w / 2 - 12, 42, 24, 6);
    }
  }

  function renderSkinsGrid() {
    const g = engine.game;
    const isBlocks = activeSkinTab === "blocks";
    const isCities = activeSkinTab === "cities";
    const list = isBlocks
      ? window.CloudSkins.BLOCK_SKINS
      : isCities
        ? window.CloudSkins.CITY_THEMES
        : window.CloudSkins.CRANE_SKINS;
    const unlocked = isBlocks ? g.unlockedBlockSkins : isCities ? list.map((c) => c.id) : g.unlockedCraneSkins;
    const selected = isBlocks ? g.selectedBlockSkin : isCities ? g.selectedCity : g.selectedCraneSkin;

    tabBlocks.classList.toggle("active", isBlocks);
    tabBlocks.setAttribute("aria-selected", isBlocks ? "true" : "false");
    tabCranes.classList.toggle("active", activeSkinTab === "cranes");
    tabCranes.setAttribute("aria-selected", activeSkinTab === "cranes" ? "true" : "false");
    if (tabCities) {
      tabCities.classList.toggle("active", isCities);
      tabCities.setAttribute("aria-selected", isCities ? "true" : "false");
    }
    elSkinsCoins.textContent = String(g.coins);

    elSkinsGrid.innerHTML = "";
    list.forEach((skin) => {
      const owned = unlocked.includes(skin.id);
      const isSelected = selected === skin.id;

      const card = document.createElement("div");
      card.className = "skin-card" + (isSelected ? " selected" : "");

      const preview = document.createElement("canvas");
      preview.className = "skin-preview";
      preview.width = 160;
      preview.height = 54;
      renderSkinPreview(preview, skin, activeSkinTab);

      const name = document.createElement("div");
      name.className = "skin-name";
      name.textContent = skin.name;

      const action = document.createElement("button");
      action.type = "button";
      action.className = "skin-action " + (isSelected ? "equipped" : owned ? "equip" : "buy");
      if (isSelected) {
        action.textContent = "Equipped";
        action.disabled = true;
      } else if (owned) {
        action.textContent = "Equip";
      } else {
        action.textContent = `Buy ${skin.cost}`;
        action.disabled = g.coins < skin.cost;
      }

      action.addEventListener("click", () => {
        window.CloudAudio.unlock();
        window.CloudAudio.playSFX("button");
        const ok = isBlocks
          ? engine.buyOrEquipBlockSkin(skin.id)
          : isCities
            ? engine.selectCityTheme(skin.id)
            : engine.buyOrEquipCraneSkin(skin.id);
        if (ok) {
          updateHUD();
          renderSkinsGrid();
        }
      });

      card.appendChild(preview);
      card.appendChild(name);
      card.appendChild(action);
      elSkinsGrid.appendChild(card);
    });
  }

  function openSkins(from) {
    if (window.CloudSDK.isAdBusy()) return;
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    returnToOverlay = from || null;
    if (from === "pause") {
      overlayPause.classList.add("hidden");
    } else if (from === "gameover") {
      overlayGameOver.classList.add("hidden");
    } else if (engine.game.phase === "playing" && !engine.game.paused) {
      engine.setPaused(true);
    }
    renderSkinsGrid();
    overlaySkins.classList.remove("hidden");
  }

  function closeSkins() {
    window.CloudAudio.playSFX("button");
    overlaySkins.classList.add("hidden");
    if (returnToOverlay === "pause") {
      overlayPause.classList.remove("hidden");
    } else if (returnToOverlay === "gameover") {
      overlayGameOver.classList.remove("hidden");
    } else if (engine.game.phase === "playing") {
      engine.setPaused(false);
    }
    returnToOverlay = null;
  }

  let loadingDismissed = false;
  let playBreakHits = 0;
  let testPowerUpIdx = 0;

  function dismissLoadingAndStartAudio() {
    if (loadingDismissed) return;
    window.CloudAudio.unlock();
    playBreakHits += 1;
    if (window.CloudBreak && !engine.game.reducedMotion) window.CloudBreak(btnStartPlay, playBreakHits);

    if (playBreakHits === 1) {
      window.CloudAudio.playSFX("slice");
      if (elCrack1) elCrack1.classList.remove("hidden");
      if (elPlayTapHint) elPlayTapHint.textContent = "TAP 2× MORE!";
      if (btnStartPlay && !engine.game.reducedMotion) {
        btnStartPlay.classList.remove("crack-hit");
        void btnStartPlay.offsetWidth;
        btnStartPlay.classList.add("crack-hit");
      }
      return;
    }

    if (playBreakHits === 2) {
      window.CloudAudio.playSFX("slice");
      window.CloudAudio.playSFX("land");
      if (elCrack2) elCrack2.classList.remove("hidden");
      if (elPlayTapHint) elPlayTapHint.textContent = "ONE MORE!";
      if (btnStartPlay && !engine.game.reducedMotion) {
        btnStartPlay.classList.remove("crack-hit");
        void btnStartPlay.offsetWidth;
        btnStartPlay.classList.add("crack-hit");
      }
      return;
    }

    // 3rd tap shatters the PLAY button & starts the game!
    loadingDismissed = true;
    window.CloudAudio.playSFX("perfect", 3);
    if (btnStartPlay) {
      btnStartPlay.classList.add("shatter");
    }
    window.setTimeout(() => {
      if (loadingScreen) {
        loadingScreen.classList.add("fade-out");
        window.setTimeout(() => loadingScreen.classList.add("hidden"), 480);
      }
      engine.setPaused(false);
    }, 650);
  }

  // Hovering mouse over the crow on the crane beam makes it startled-flap away!
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !loadingDismissed) return;
    if (engine.game.phase !== "playing" || engine.game.paused) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (engine.hitTestCrow(px, py)) {
      engine.hoverScareCrow();
    }
  });

  // Event listeners - Optimized low-latency controls
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (window.CloudSDK.isAdBusy()) return;
    window.CloudAudio.unlock();
    if (!loadingDismissed) {
      if (btnStartPlay && !btnStartPlay.classList.contains("hidden")) {
        dismissLoadingAndStartAudio();
      }
      return;
    }
    if (engine.game.phase === "playing" && !engine.game.paused && overlaySkins.classList.contains("hidden")) {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      // Generous hit area: tapping the crow shoos it away and MUST NOT drop the block
      if (engine.hitTestCrow(px, py)) {
        engine.shooCrow(true);
        return;
      }
      engine.dropBlock();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (window.CloudSDK.isAdBusy()) return;

    // Never intercept Escape or Ctrl/Cmd+W
    if (e.key === "Escape" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "w")) {
      return;
    }

    const isDropKey = e.code === "Space" || e.code === "ArrowDown" || e.key === "s" || e.key === "S" || e.code === "Enter";
    if (isDropKey) {
      e.preventDefault();
      if (e.repeat) return; // Ignore key-repeat spam
      window.CloudAudio.unlock();
      if (!loadingDismissed) {
        if (btnStartPlay && !btnStartPlay.classList.contains("hidden")) {
          dismissLoadingAndStartAudio();
        }
        return;
      }
      if (!overlayGameOver.classList.contains("hidden")) {
        window.CloudAudio.playSFX("button");
        overlayGameOver.classList.add("hidden");
        engine.startNewRun();
        return;
      }
      if (engine.game.phase === "playing" && !engine.game.paused && overlaySkins.classList.contains("hidden")) {
        engine.dropBlock();
      }
      return;
    }

    if (e.key === "c" || e.key === "C") {
      if (e.repeat || !loadingDismissed) return;
      if (engine.game.phase === "playing" && !engine.game.paused && overlaySkins.classList.contains("hidden")) {
        engine.shooCrow(false);
      }
      return;
    }

    if (e.key === "p" || e.key === "P") {
      if (e.repeat) return;
      if (!overlayGameOver.classList.contains("hidden") || !overlayContinue.classList.contains("hidden")) {
        return;
      }
      if (!overlaySkins.classList.contains("hidden")) {
        closeSkins();
        return;
      }
      if (engine.game.paused) {
        window.CloudAudio.playSFX("button");
        closePause();
      } else {
        window.CloudAudio.unlock();
        window.CloudAudio.playSFX("button");
        openPause();
      }
    }
  });

  // UI buttons
  btnPause.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    if (engine.game.paused) {
      closePause();
    } else {
      openPause();
    }
  });

  btnResume.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    closePause();
  });

  btnRestartPause.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    overlayPause.classList.add("hidden");
    engine.startNewRun();
  });

  btnSkins.addEventListener("click", () => openSkins(null));
  btnPauseSkins.addEventListener("click", () => openSkins("pause"));
  btnGoSkins.addEventListener("click", () => openSkins("gameover"));
  btnCloseSkins.addEventListener("click", closeSkins);

  tabBlocks.addEventListener("click", () => {
    activeSkinTab = "blocks";
    window.CloudAudio.playSFX("button");
    renderSkinsGrid();
  });

  tabCranes.addEventListener("click", () => {
    activeSkinTab = "cranes";
    window.CloudAudio.playSFX("button");
    renderSkinsGrid();
  });

  if (tabCities) {
    tabCities.addEventListener("click", () => {
      activeSkinTab = "cities";
      window.CloudAudio.playSFX("button");
      renderSkinsGrid();
    });
  }

  toggleMusic.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.setMusicEnabled(!window.CloudAudio.isMusicEnabled());
    window.CloudAudio.playSFX("button");
    engine.saveProgress();
    syncToggleButtons();
  });

  toggleSfx.addEventListener("click", () => {
    window.CloudAudio.unlock();
    const next = !window.CloudAudio.isSfxEnabled();
    window.CloudAudio.setSfxEnabled(next);
    if (next) window.CloudAudio.playSFX("button");
    engine.saveProgress();
    syncToggleButtons();
  });

  toggleMotion.addEventListener("click", () => {
    window.CloudAudio.unlock();
    engine.toggleReducedMotion();
    window.CloudAudio.playSFX("button");
    syncToggleButtons();
  });

  btnRetry.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    overlayGameOver.classList.add("hidden");
    engine.startNewRun();
  });

  btnContinueAd.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    overlayContinue.classList.add("hidden");
    window.CloudSDK.requestRewardedAd((rewarded) => {
      if (rewarded) {
        engine.continueRun();
      } else {
        showGameOverScreen();
      }
    });
  });

  btnContinueCoins.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    if (engine.spendCoinsToContinue()) {
      overlayContinue.classList.add("hidden");
    }
  });

  btnContinueNo.addEventListener("click", () => {
    window.CloudAudio.unlock();
    window.CloudAudio.playSFX("button");
    showGameOverScreen();
  });

  window.addEventListener("resize", resizeCanvas);

  // Main animation loop (frame-rate independent delta time)
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    engine.step(dt);
    // Keep subtle wind label live when wind is active
    if (engine.game.score >= 8 && engine.game.phase === "playing") {
      const w = engine.game.wind || 0;
      if (Math.abs(w) >= 8) {
        const lvl = Math.max(1, Math.round(Math.abs(w) / 22));
        elWindLabel.textContent = w >= 0 ? `${lvl} →` : `← ${lvl}`;
        elWindBadge.classList.remove("hidden");
      } else {
        elWindBadge.classList.add("hidden");
      }
    }
    // Keep combo meter drain & fever countdown live every frame
    if (elComboMeterWrap && engine.game.phase === "playing") {
      const g = engine.game;
      const showMeter = g.comboMeter > 0 || g.feverActive;
      elComboMeterWrap.classList.toggle("hidden", !showMeter);
      elComboMeterWrap.classList.toggle("fever-active", !!g.feverActive);
      if (showMeter && elComboMeterFill) {
        elComboMeterFill.style.width = `${Math.round(g.comboMeter)}%`;
      }
      if (elComboMultBadge) elComboMultBadge.textContent = `×${g.comboMultiplier}`;
      if (elFeverCountdown) {
        elFeverCountdown.classList.toggle("hidden", !g.feverActive);
        if (g.feverActive) elFeverCountdown.textContent = `${g.feverTimer.toFixed(1)}s`;
      }
    }
    window.CloudRenderer.render(ctx, engine.game.width, engine.game.height, engine.game, bg, engine.game.time);
    if (window.CloudGuests) window.CloudGuests.draw(ctx, engine.game, dt);
    window.requestAnimationFrame(loop);
  }

  function runCloudLoader() {
    if (!loadingScreen || !loadingBarFill) return;
    let progress = 0;
    const steps = ["Building your skyline...", "Tuning the crane...", "Waking the cat...", "Ready!"];
    const timer = window.setInterval(() => {
      progress = Math.min(100, progress + 18 + Math.random() * 14);
      loadingBarFill.style.width = `${Math.round(progress)}%`;
      if (loadingStatus) {
        const idx = Math.min(steps.length - 1, Math.floor((progress / 100) * steps.length));
        loadingStatus.textContent = steps[idx];
      }
      if (progress >= 100) {
        window.clearInterval(timer);
        if (loadingStatus) loadingStatus.classList.add("hidden");
        if (btnStartPlay) btnStartPlay.classList.remove("hidden");
      }
    }, 85);
  }

  function setupTestControls() {
    if (!TEST_MODE || !testToolbar) return;
    testToolbar.classList.remove("hidden");

    btnTestToggle.addEventListener("click", () => {
      window.CloudAudio.unlock();
      testPanel.classList.toggle("hidden");
    });

    btnTestFloors.addEventListener("click", () => {
      window.CloudAudio.unlock();
      const g = engine.game;
      if (g.phase !== "playing") return;
      for (let i = 0; i < 5; i++) {
        const top = g.stack[g.stack.length - 1];
        g.stack.push({
          x: top.x,
          y: top.y - g.blockHeight,
          w: top.w,
          h: g.blockHeight,
          paletteIdx: (g.score + 1) % 3,
          squash: 0.35,
          angle: 0
        });
        g.score += 1;
        window.CloudAudio.setTowerHeight(g.score);
      }
      const newTop = g.stack[g.stack.length - 1];
      g.targetCameraY = Math.max(0, g.height * 0.62 - newTop.y);
      g.cameraY = g.targetCameraY;
      if (g.swingBlock) g.swingBlock.y = newTop.y - Math.max(125, g.height * 0.28);
      if (g.score > g.bestScore) g.bestScore = g.score;
      engine.saveProgress();
      updateHUD();
    });

    const puOrder = ["slow", "wide", "magnet", "safety", "double"];
    btnTestPowerUp.addEventListener("click", () => {
      window.CloudAudio.unlock();
      const g = engine.game;
      if (!g.swingBlock) return;
      g.swingBlock.powerUp = puOrder[testPowerUpIdx % puOrder.length];
      testPowerUpIdx += 1;
      updateHUD();
    });

    btnTestWind.addEventListener("click", () => {
      window.CloudAudio.unlock();
      const g = engine.game;
      g.windDir = -g.windDir;
      g.windTarget = g.windDir * 72;
      g.wind = g.windTarget;
      g.windTimer = 8;
      updateHUD();
    });

    btnTestCoins.addEventListener("click", () => {
      window.CloudAudio.unlock();
      engine.game.coins += 100;
      window.CloudAudio.playSFX("coin");
      engine.saveProgress();
      updateHUD();
    });

    if (btnTestFever) {
      btnTestFever.addEventListener("click", () => {
        window.CloudAudio.unlock();
        engine.activateFever();
        updateHUD();
      });
    }

    if (btnTestPerfect) {
      btnTestPerfect.addEventListener("click", () => {
        window.CloudAudio.unlock();
        engine.dropPerfectTest();
      });
    }

    if (btnTestReset) {
      btnTestReset.addEventListener("click", () => {
        window.CloudAudio.unlock();
        engine.game.coins = 0;
        engine.game.bestScore = 0;
        engine.game.runCoins = 0;
        engine.saveProgress();
        window.CloudAudio.playSFX("button");
        updateHUD();
      });
    }

    btnTestGameOver.addEventListener("click", () => {
      window.CloudAudio.unlock();
      const g = engine.game;
      if (g.phase !== "playing") return;
      g.phase = "collapsing";
      g.collapseTimer = 0.7;
      window.CloudAudio.playSFX("gameover");
    });
  }

  if (btnStartPlay) {
    btnStartPlay.addEventListener("click", dismissLoadingAndStartAudio);
  }

  if (btnDismissRotate && elRotateHint) {
    btnDismissRotate.addEventListener("click", () => {
      elRotateHint.classList.add("dismissed");
    });
  }

  function boot() {
    resizeCanvas();
    syncToggleButtons();
    setupTestControls();

    // Prepare game underneath the cloud loading screen
    engine.startNewRun();
    updateHUD();
    window.requestAnimationFrame(loop);
    runCloudLoader();

    // Initialize CrazyGames SDK asynchronously in background
    window.CloudSDK.init({
      onAdStart: () => {
        window.CloudAudio.setAdMuted(true);
      },
      onAdEnd: () => {
        window.CloudAudio.setAdMuted(false);
      },
      onInputBlockChange: (blocked) => {
        adBlocker.classList.toggle("hidden", !blocked);
      }
    }).then((available) => {
      if (!available) return;
      // Hydrate cloud saves if CrazyGames Data module is ready
      engine.loadProgress();
      syncToggleButtons();
      updateHUD();
    });
  }

  boot();
})();
