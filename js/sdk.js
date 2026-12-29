/* Cloud Crane Stack - CrazyGames HTML5 SDK v3 Wrapper */
(function () {
  const ADS_ENABLED = false; // Default false: no ad buttons shown when false.
  const REWARDED_CONTINUE_COOLDOWN_MS = 90000; // 90s cooldown between rewarded continue offers
  const MIDGAME_MIN_GAP_MS = 90000; // Minimum gap between midgame ads
  const STORAGE_KEY = "cloud_crane_stack_save_v1";

  const state = {
    initialized: false,
    sdkAvailable: false,
    deviceType: "desktop", // "desktop" | "tablet" | "mobile"
    gameplayActive: false,
    adBusy: false,
    lastRewardedOfferTime: 0,
    lastMidgameAdTime: 0,
    onAdStart: null,
    onAdEnd: null,
    onInputBlockChange: null
  };

  function getSDK() {
    if (window.CrazyGames && window.CrazyGames.SDK) {
      return window.CrazyGames.SDK;
    }
    return null;
  }

  async function init(options) {
    if (options) {
      state.onAdStart = options.onAdStart || null;
      state.onAdEnd = options.onAdEnd || null;
      state.onInputBlockChange = options.onInputBlockChange || null;
    }

    const sdk = getSDK();
    if (!sdk || typeof sdk.init !== "function") {
      state.sdkAvailable = false;
      state.initialized = true;
      detectFallbackDevice();
      return false;
    }

    try {
      await Promise.race([
        sdk.init(),
        new Promise((_resolve, reject) => {
          window.setTimeout(() => reject(new Error("SDK init timeout")), 1500);
        })
      ]);
      state.sdkAvailable = true;
      state.initialized = true;
      readDeviceInfo(sdk);
      return true;
    } catch (_err) {
      state.sdkAvailable = false;
      state.initialized = true;
      detectFallbackDevice();
      return false;
    }
  }

  function readDeviceInfo(sdk) {
    try {
      const info = sdk.user && sdk.user.systemInfo;
      if (info && info.device && info.device.type) {
        const type = String(info.device.type).toLowerCase();
        if (type === "mobile" || type === "tablet" || type === "desktop") {
          state.deviceType = type;
          return;
        }
      }
    } catch (_err) {
      // Fallback below if systemInfo isn't present
    }
    detectFallbackDevice();
  }

  function detectFallbackDevice() {
    const w = window.innerWidth || 1280;
    if (w <= 640) {
      state.deviceType = "mobile";
    } else if (w <= 1024) {
      state.deviceType = "tablet";
    } else {
      state.deviceType = "desktop";
    }
  }

  function isMobile() {
    return state.deviceType === "mobile" || state.deviceType === "tablet";
  }

  function gameplayStart() {
    if (state.gameplayActive) return;
    state.gameplayActive = true;
    const sdk = getSDK();
    if (!state.sdkAvailable || !sdk || !sdk.game || typeof sdk.game.gameplayStart !== "function") {
      return;
    }
    try {
      sdk.game.gameplayStart();
    } catch (_err) {
      // Non-fatal
    }
  }

  function gameplayStop() {
    if (!state.gameplayActive) return;
    state.gameplayActive = false;
    const sdk = getSDK();
    if (!state.sdkAvailable || !sdk || !sdk.game || typeof sdk.game.gameplayStop !== "function") {
      return;
    }
    try {
      sdk.game.gameplayStop();
    } catch (_err) {
      // Non-fatal
    }
  }

  function loadData() {
    let raw = null;
    const sdk = getSDK();
    if (state.sdkAvailable && sdk && sdk.data && typeof sdk.data.getItem === "function") {
      try {
        raw = sdk.data.getItem(STORAGE_KEY);
      } catch (_err) {
        raw = null;
      }
    }
    if (!raw) {
      try {
        raw = window.localStorage.getItem(STORAGE_KEY);
      } catch (_err) {
        raw = null;
      }
    }
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  function saveData(dataObj) {
    const serialized = JSON.stringify(dataObj);
    const sdk = getSDK();
    if (state.sdkAvailable && sdk && sdk.data && typeof sdk.data.setItem === "function") {
      try {
        sdk.data.setItem(STORAGE_KEY, serialized);
      } catch (_err) {
        // Ignore SDK storage failures
      }
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch (_err) {
      // Ignore private browsing quota errors
    }
  }

  function canOfferRewardedContinue() {
    if (!ADS_ENABLED || !state.sdkAvailable || state.adBusy) return false;
    const now = Date.now();
    return now - state.lastRewardedOfferTime >= REWARDED_CONTINUE_COOLDOWN_MS;
  }

  function markRewardedOfferShown() {
    state.lastRewardedOfferTime = Date.now();
  }

  function canShowMidgameAd() {
    if (!ADS_ENABLED || !state.sdkAvailable || state.adBusy) return false;
    const now = Date.now();
    return now - state.lastMidgameAdTime >= MIDGAME_MIN_GAP_MS;
  }

  function setAdBusy(busy) {
    state.adBusy = busy;
    if (typeof state.onInputBlockChange === "function") {
      state.onInputBlockChange(busy);
    }
  }

  function requestAd(type, onResult) {
    if (!ADS_ENABLED || !state.sdkAvailable) {
      if (typeof onResult === "function") onResult(false, "disabled");
      return;
    }
    const sdk = getSDK();
    if (!sdk || !sdk.ad || typeof sdk.ad.requestAd !== "function") {
      if (typeof onResult === "function") onResult(false, "unavailable");
      return;
    }
    if (state.adBusy) return;

    setAdBusy(true);
    let settled = false;

    const finish = (rewarded, reason) => {
      if (settled) return;
      settled = true;
      if (type === "midgame") {
        state.lastMidgameAdTime = Date.now();
      }
      setAdBusy(false);
      if (typeof state.onAdEnd === "function") {
        state.onAdEnd();
      }
      if (typeof onResult === "function") {
        onResult(rewarded, reason);
      }
    };

    const callbacks = {
      adStarted: () => {
        if (typeof state.onAdStart === "function") {
          state.onAdStart();
        }
      },
      adFinished: () => {
        finish(true, "finished");
      },
      adError: (error) => {
        finish(false, error || "error");
      }
    };

    try {
      sdk.ad.requestAd(type, callbacks);
    } catch (_err) {
      finish(false, "exception");
    }
  }

  window.CloudSDK = {
    ADS_ENABLED,
    init,
    isAvailable: () => state.sdkAvailable,
    getDeviceType: () => state.deviceType,
    isMobile,
    isAdBusy: () => state.adBusy,
    gameplayStart,
    gameplayStop,
    loadData,
    saveData,
    canOfferRewardedContinue,
    markRewardedOfferShown,
    canShowMidgameAd,
    requestMidgameAd: (cb) => requestAd("midgame", cb),
    requestRewardedAd: (cb) => requestAd("rewarded", cb)
  };
})();
