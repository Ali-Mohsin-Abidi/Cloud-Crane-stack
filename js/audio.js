/* Cloud Crane Stack - Procedural Web Audio API SFX & Layered 8-bit Music */
(function () {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicEnabled = true;
  let sfxEnabled = true;
  let adMuted = false;
  let musicRunning = false;
  let musicTimer = null;
  let musicStep = 0;
  let towerHeight = 0;
  let paused = false;
  let unlocked = false;
  let bgmPitch = 1.0;
  let bgmLeadWave = "triangle";
  let bgmStepMs = 132;
  let baseStepMs = 132;
  let feverMode = false;

  // Catchy, melodious C-G-Am-F pop-chiptune progression (64 sixteenth-note steps)
  const BASS_SEQ = [
    // Bar 1: C
    130.81, 0, 196.0, 0, 130.81, 0, 164.81, 196.0, 130.81, 0, 196.0, 0, 220.0, 0, 196.0, 0,
    // Bar 2: G
    98.0, 0, 146.83, 0, 98.0, 0, 123.47, 146.83, 98.0, 0, 146.83, 0, 164.81, 0, 146.83, 0,
    // Bar 3: Am
    110.0, 0, 164.81, 0, 110.0, 0, 130.81, 164.81, 110.0, 0, 164.81, 0, 196.0, 0, 164.81, 0,
    // Bar 4: F -> G turnaround
    87.31, 0, 130.81, 0, 87.31, 0, 110.0, 130.81, 98.0, 0, 146.83, 0, 196.0, 174.61, 146.83, 0
  ];

  // Bright singing hook melody
  const MELODY_SEQ = [
    // C
    659.25, 0, 783.99, 659.25, 523.25, 0, 587.33, 0, 659.25, 783.99, 1046.5, 0, 987.77, 783.99, 659.25, 0,
    // G
    783.99, 0, 880.0, 783.99, 587.33, 0, 659.25, 0, 783.99, 0, 987.77, 0, 880.0, 783.99, 587.33, 0,
    // Am
    880.0, 0, 1046.5, 880.0, 783.99, 0, 659.25, 0, 523.25, 659.25, 880.0, 0, 783.99, 659.25, 523.25, 0,
    // F -> G
    698.46, 0, 880.0, 0, 1046.5, 880.0, 698.46, 0, 783.99, 0, 880.0, 987.77, 1046.5, 0, 0, 0
  ];

  // Warm harmony / counter-melody
  const HARMONY_SEQ = [
    523.25, 0, 0, 0, 392.0, 0, 0, 0, 523.25, 0, 659.25, 0, 587.33, 0, 0, 0,
    493.88, 0, 0, 0, 392.0, 0, 0, 0, 493.88, 0, 587.33, 0, 493.88, 0, 0, 0,
    523.25, 0, 0, 0, 440.0, 0, 0, 0, 329.63, 0, 523.25, 0, 493.88, 0, 0, 0,
    440.0, 0, 523.25, 0, 698.46, 0, 523.25, 0, 587.33, 0, 659.25, 0, 587.33, 0, 0, 0
  ];

  // Sparkling chiptune arpeggio
  const ARP_SEQ = [
    261.63, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63,
    261.63, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63,
    196.0, 246.94, 293.66, 392.0, 493.88, 392.0, 293.66, 246.94,
    196.0, 246.94, 293.66, 392.0, 493.88, 392.0, 293.66, 246.94,
    220.0, 261.63, 329.63, 440.0, 523.25, 440.0, 329.63, 261.63,
    220.0, 261.63, 329.63, 440.0, 523.25, 440.0, 329.63, 261.63,
    174.61, 220.0, 261.63, 349.23, 440.0, 349.23, 261.63, 220.0,
    196.0, 246.94, 293.66, 392.0, 493.88, 587.33, 783.99, 0
  ];

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      masterGain.gain.value = 0.42;
      musicGain.gain.value = musicEnabled ? 0.34 : 0;
      sfxGain.gain.value = sfxEnabled ? 0.85 : 0;
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);

      ctx.onstatechange = () => {
        if (ctx && ctx.state === "running" && musicEnabled && !paused && !adMuted && !musicTimer) {
          startMusicLoop();
        }
      };
    } catch (_err) {
      ctx = null;
    }
    return ctx;
  }

  function updateGains() {
    if (!ctx || !masterGain || !musicGain || !sfxGain) return;
    const t = ctx.currentTime;
    masterGain.gain.setTargetAtTime(adMuted ? 0 : 0.42, t, 0.02);
    musicGain.gain.setTargetAtTime(musicEnabled && !paused ? 0.34 : 0, t, 0.04);
    sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.85 : 0, t, 0.02);
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === "suspended" || c.state === "interrupted") {
      c.resume().catch(() => {});
    }
    // Silent warm-up buffer for iOS Safari
    if (!unlocked) {
      unlocked = true;
      try {
        const buffer = c.createBuffer(1, 1, 22050);
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.connect(c.destination);
        src.start(0);
      } catch (_err) {
        // Ignore
      }
    }
    updateGains();
    if (!musicRunning && musicEnabled) {
      startMusicLoop();
    }
  }

  function handleVisibilityChange() {
    if (!ctx) return;
    if (document.hidden) {
      if (ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
    } else if (!adMuted && !paused) {
      if (ctx.state === "suspended" || ctx.state === "interrupted") {
        ctx.resume().catch(() => {});
      }
    }
  }

  function playTone(freq, duration, type, volume, targetGain, slideTo, delay) {
    const c = ctx;
    if (!c || adMuted) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(targetGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoise(duration, volume, targetGain, highpassFreq, delay) {
    const c = ctx;
    if (!c || adMuted) return;
    const t0 = c.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = highpassFreq ? "highpass" : "lowpass";
    filter.frequency.value = highpassFreq || 900;

    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(targetGain);
    src.start(t0);
  }

  function startMusicLoop() {
    if (musicTimer) return;
    musicRunning = true;
    musicTimer = window.setInterval(() => {
      if (!ctx || ctx.state !== "running" || !musicEnabled || paused || adMuted) {
        return;
      }
      const idx = musicStep % 64;
      musicStep++;

      // Layer 0 (always): Bouncy warm bass + soft chord pulse (pitch-shifted by city!)
      const bass = BASS_SEQ[idx];
      if (bass) {
        playTone(bass * bgmPitch, 0.16, "triangle", 0.34, musicGain, null, 0);
      }

      // Layer 1 (always, subtle -> brighter at floor 2+): Singing catchy melody
      const mel = MELODY_SEQ[idx];
      if (mel) {
        const melVol = towerHeight >= 3 ? 0.15 : 0.1;
        playTone(mel * bgmPitch, 0.16, bgmLeadWave, melVol, musicGain, null, 0);
        if (towerHeight >= 6) {
          // Soft chorus sparkle above the lead
          playTone(mel * bgmPitch * 1.004, 0.13, "square", 0.044, musicGain, null, 0.004);
        }
      }

      // Layer 2 (floor >= 8): Warm harmony pad
      if (towerHeight >= 8) {
        const harm = HARMONY_SEQ[idx];
        if (harm) {
          playTone(harm * bgmPitch, 0.28, "sine", 0.14, musicGain, null, 0);
        }
      }

      // Layer 3 (floor >= 14): Sparkling chiptune arpeggio
      if (towerHeight >= 14) {
        const arp = ARP_SEQ[idx];
        if (arp) {
          playTone(arp * bgmPitch, 0.085, "square", 0.055, musicGain, null, 0);
        }
      }

      // Layer 4 (floor >= 22): Upbeat kick & crisp hi-hat groove
      if (towerHeight >= 22) {
        if (idx % 4 === 0) {
          playTone(145, 0.095, "sine", 0.26, musicGain, 48, 0);
        } else if (idx % 4 === 2) {
          playNoise(0.055, 0.075, musicGain, 3200, 0);
        } else if (idx % 2 === 1) {
          playNoise(0.032, 0.045, musicGain, 5200, 0);
        }
      }
    }, bgmStepMs);
  }

  function setCityThemeAudio(theme) {
    if (!theme) return;
    bgmPitch = theme.bgmPitch || 1.0;
    bgmLeadWave = theme.bgmLead || "triangle";
    baseStepMs = theme.bgmStepMs || 132;
    const nextStep = feverMode ? Math.max(92, Math.round(baseStepMs * 0.82)) : baseStepMs;
    if (nextStep !== bgmStepMs) {
      bgmStepMs = nextStep;
      if (musicTimer) {
        stopMusicLoop();
        startMusicLoop();
      }
    }
  }

  function setFeverMode(active) {
    const next = !!active;
    if (feverMode === next) return;
    feverMode = next;
    const nextStep = feverMode ? Math.max(92, Math.round(baseStepMs * 0.82)) : baseStepMs;
    if (nextStep !== bgmStepMs) {
      bgmStepMs = nextStep;
      if (musicTimer) {
        stopMusicLoop();
        startMusicLoop();
      }
    }
    if (ctx && musicGain && musicEnabled && !paused && !adMuted) {
      musicGain.gain.setTargetAtTime(feverMode ? 0.44 : 0.34, ctx.currentTime, 0.05);
    }
  }

  function stopMusicLoop() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
    musicRunning = false;
  }

  function playSFX(name, param) {
    if (!sfxEnabled || adMuted || !ctx || ctx.state !== "running") return;
    switch (name) {
      case "drop":
        playTone(260, 0.09, "triangle", 0.26, sfxGain, 130, 0);
        break;
      case "land":
        playTone(140, 0.11, "sine", 0.35, sfxGain, 62, 0);
        playNoise(0.06, 0.12, sfxGain, 0, 0);
        break;
      case "slice":
        playNoise(0.11, 0.2, sfxGain, 1600, 0);
        playTone(320, 0.12, "sawtooth", 0.14, sfxGain, 120, 0);
        break;
      case "perfect": {
        const combo = Math.min(param || 1, 12);
        const semitones = (combo - 1) * 1.4;
        const base = 440 * Math.pow(2, semitones / 12);
        playTone(base, 0.14, "triangle", 0.32, sfxGain, base * 1.02, 0);
        playTone(base * 1.25, 0.16, "square", 0.16, sfxGain, null, 0.045);
        playTone(base * 1.5, 0.24, "triangle", 0.26, sfxGain, null, 0.09);
        break;
      }
      case "coin":
        playTone(987.77, 0.07, "square", 0.14, sfxGain, null, 0);
        playTone(1318.51, 0.16, "square", 0.14, sfxGain, null, 0.055);
        break;
      case "power_slow":
        playTone(520, 0.32, "sine", 0.28, sfxGain, 190, 0);
        playTone(390, 0.28, "triangle", 0.16, sfxGain, 150, 0.06);
        break;
      case "power_wide":
        playTone(260, 0.12, "triangle", 0.26, sfxGain, 390, 0);
        playTone(390, 0.14, "triangle", 0.26, sfxGain, 520, 0.07);
        playTone(520, 0.22, "square", 0.14, sfxGain, 660, 0.14);
        break;
      case "power_magnet":
        playTone(620, 0.1, "sawtooth", 0.14, sfxGain, 880, 0);
        playTone(880, 0.16, "sine", 0.22, sfxGain, 660, 0.08);
        playTone(990, 0.2, "triangle", 0.2, sfxGain, 1240, 0.16);
        break;
      case "power_safety":
        playTone(330, 0.1, "triangle", 0.26, sfxGain, null, 0);
        playTone(440, 0.1, "triangle", 0.26, sfxGain, null, 0.07);
        playTone(660, 0.26, "triangle", 0.28, sfxGain, null, 0.14);
        break;
      case "power_double":
        playTone(660, 0.08, "square", 0.14, sfxGain, null, 0);
        playTone(880, 0.08, "square", 0.14, sfxGain, null, 0.07);
        playTone(1320, 0.22, "square", 0.16, sfxGain, null, 0.14);
        break;
      case "save_net":
        playTone(220, 0.18, "triangle", 0.34, sfxGain, 520, 0);
        playTone(440, 0.24, "sine", 0.24, sfxGain, 760, 0.09);
        break;
      case "button":
        playTone(540, 0.055, "square", 0.11, sfxGain, 700, 0);
        break;
      case "newbest":
        playTone(523.25, 0.12, "square", 0.15, sfxGain, null, 0);
        playTone(659.25, 0.12, "square", 0.15, sfxGain, null, 0.09);
        playTone(783.99, 0.14, "square", 0.16, sfxGain, null, 0.18);
        playTone(1046.5, 0.32, "square", 0.18, sfxGain, null, 0.28);
        break;
      case "gameover":
        playTone(392, 0.18, "sawtooth", 0.18, sfxGain, 330, 0);
        playTone(311, 0.2, "sawtooth", 0.17, sfxGain, 260, 0.16);
        playTone(220, 0.42, "triangle", 0.28, sfxGain, 110, 0.34);
        break;
      default:
        break;
    }
  }

  function setMusicEnabled(enabled) {
    musicEnabled = !!enabled;
    updateGains();
    if (musicEnabled && unlocked && !musicTimer) {
      startMusicLoop();
    }
  }

  function setSfxEnabled(enabled) {
    sfxEnabled = !!enabled;
    updateGains();
  }

  function setPaused(p) {
    paused = !!p;
    updateGains();
  }

  function setAdMuted(muted) {
    adMuted = !!muted;
    updateGains();
  }

  function setTowerHeight(h) {
    towerHeight = Math.max(0, h | 0);
  }

  function resetTrack() {
    musicStep = 0;
    towerHeight = 0;
  }

  document.addEventListener("visibilitychange", handleVisibilityChange);

  window.CloudAudio = {
    unlock,
    playSFX,
    setMusicEnabled,
    setSfxEnabled,
    isMusicEnabled: () => musicEnabled,
    isSfxEnabled: () => sfxEnabled,
    setPaused,
    setAdMuted,
    setTowerHeight,
    setCityThemeAudio,
    setFeverMode,
    resetTrack,
    stopMusicLoop
  };
})();
