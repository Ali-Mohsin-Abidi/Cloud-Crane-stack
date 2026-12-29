/* Cloud Crane Stack - Original Block & Crane Skins */
(function () {
  const BLOCK_SKINS = [
    {
      id: "house_block",
      name: "House Block",
      cost: 0,
      pattern: "house",
      palettes: [
        { main: "#dc2626", top: "#ef4444", dark: "#991b1b", window: "#fef08a", trim: "#f8fafc", ledge: "#7f1d1d" },
        { main: "#b91c1c", top: "#dc2626", dark: "#7f1d1d", window: "#fde68a", trim: "#f1f5f9", ledge: "#450a0a" },
        { main: "#e11d48", top: "#f43f5e", dark: "#9f1239", window: "#fef9c3", trim: "#ffffff", ledge: "#881337" }
      ]
    },
    {
      id: "skyline",
      name: "Skyline",
      cost: 50,
      pattern: "windows",
      palettes: [
        { main: "#e2e8f0", top: "#f8fafc", dark: "#94a3b8", window: "#38bdf8" },
        { main: "#cbd5e1", top: "#f1f5f9", dark: "#64748b", window: "#7dd3fc" },
        { main: "#dbeafe", top: "#eff6ff", dark: "#60a5fa", window: "#1d4ed8" }
      ]
    },
    {
      id: "terracotta",
      name: "Terracotta",
      cost: 40,
      pattern: "bricks",
      palettes: [
        { main: "#ea580c", top: "#fb923c", dark: "#9a3412", window: "#fef3c7" },
        { main: "#dc2626", top: "#f87171", dark: "#991b1b", window: "#fde68a" },
        { main: "#d97706", top: "#fbbf24", dark: "#92400e", window: "#fffbeb" }
      ]
    },
    {
      id: "mint_glass",
      name: "Mint Glass",
      cost: 80,
      pattern: "stripes",
      palettes: [
        { main: "#10b981", top: "#6ee7b7", dark: "#047857", window: "#ecfdf5" },
        { main: "#14b8a6", top: "#5eead4", dark: "#0f766e", window: "#f0fdfa" },
        { main: "#06b6d4", top: "#67e8f9", dark: "#0e7490", window: "#ecfeff" }
      ]
    },
    {
      id: "sunset_pop",
      name: "Sunset Pop",
      cost: 130,
      pattern: "arches",
      palettes: [
        { main: "#f43f5e", top: "#fda4af", dark: "#9f1239", window: "#ffe4e6" },
        { main: "#f97316", top: "#fdba74", dark: "#9a3412", window: "#ffedd5" },
        { main: "#a855f7", top: "#d8b4fe", dark: "#6b21a8", window: "#f3e8ff" }
      ]
    },
    {
      id: "royal_gold",
      name: "Royal Gold",
      cost: 220,
      pattern: "diamonds",
      palettes: [
        { main: "#f59e0b", top: "#fde68a", dark: "#92400e", window: "#ffffff" },
        { main: "#eab308", top: "#fef08a", dark: "#854d0e", window: "#fefce8" },
        { main: "#d97706", top: "#fcd34d", dark: "#78350f", window: "#fffbeb" }
      ]
    },
    {
      id: "nebula",
      name: "Nebula",
      cost: 250,
      pattern: "stars",
      palettes: [
        { main: "#4f46e5", top: "#a5b4fc", dark: "#312e81", window: "#f0abfc" },
        { main: "#7c3aed", top: "#c4b5fd", dark: "#4c1d95", window: "#67e8f9" },
        { main: "#0ea5e9", top: "#7dd3fc", dark: "#0c4a6e", window: "#fde047" }
      ]
    }
  ];

  const CRANE_SKINS = [
    {
      id: "harbor_yellow",
      name: "Harbor Yellow",
      cost: 0,
      boom: "#f59e0b",
      boomDark: "#b45309",
      stripe: "#1e293b",
      cable: "#cbd5e1",
      hook: "#e2e8f0",
      cab: "#facc15"
    },
    {
      id: "rescue_red",
      name: "Rescue Red",
      cost: 50,
      boom: "#ef4444",
      boomDark: "#991b1b",
      stripe: "#f8fafc",
      cable: "#e2e8f0",
      hook: "#cbd5e1",
      cab: "#f87171"
    },
    {
      id: "cloud_steel",
      name: "Cloud Steel",
      cost: 100,
      boom: "#38bdf8",
      boomDark: "#0369a1",
      stripe: "#e0f2fe",
      cable: "#f1f5f9",
      hook: "#7dd3fc",
      cab: "#0ea5e9"
    },
    {
      id: "emerald_lift",
      name: "Emerald Lift",
      cost: 160,
      boom: "#10b981",
      boomDark: "#065f46",
      stripe: "#d1fae5",
      cable: "#e2e8f0",
      hook: "#6ee7b7",
      cab: "#34d399"
    },
    {
      id: "obsidian_pro",
      name: "Obsidian Pro",
      cost: 260,
      boom: "#334155",
      boomDark: "#0f172a",
      stripe: "#fbbf24",
      cable: "#fbbf24",
      hook: "#fde047",
      cab: "#1e293b"
    }
  ];

  const CITY_THEMES = [
    {
      id: "usa",
      name: "Metro Night (USA)",
      cost: 0,
      bgImage: "assets/cities/city1.png",
      skyTop: [25, 62, 168],
      skyMid: [30, 82, 194],
      skyBot: [24, 34, 92],
      farColor: "rgba(30, 58, 138, 0.45)",
      nearColor: "rgba(15, 23, 66, 0.72)",
      cloudColor: "rgba(96, 165, 250, 0.55)",
      landmark: "empire",
      treeColor: "#16a34a",
      treeStyle: "oak",
      bgmPitch: 1.0,
      bgmLead: "triangle",
      bgmStepMs: 132
    },
    {
      id: "tokyo",
      name: "Sakura Dusk (Tokyo)",
      cost: 0,
      bgImage: "assets/cities/city2.png",
      skyTop: [244, 162, 158],
      skyMid: [249, 184, 158],
      skyBot: [90, 42, 74],
      farColor: "rgba(190, 92, 118, 0.4)",
      nearColor: "rgba(30, 41, 59, 0.72)",
      cloudColor: "rgba(255, 224, 214, 0.78)",
      landmark: "tokyo_tower",
      treeColor: "#f472b6",
      treeStyle: "sakura",
      bgmPitch: 1.122,
      bgmLead: "square",
      bgmStepMs: 122
    },
    {
      id: "london",
      name: "Morning Harbor (UK)",
      cost: 0,
      bgImage: "assets/cities/city3.png",
      skyTop: [145, 212, 232],
      skyMid: [195, 235, 235],
      skyBot: [12, 34, 56],
      farColor: "rgba(56, 128, 168, 0.36)",
      nearColor: "rgba(15, 34, 56, 0.72)",
      cloudColor: "rgba(240, 249, 255, 0.85)",
      landmark: "empire",
      treeColor: "#15803d",
      treeStyle: "oak",
      bgmPitch: 0.98,
      bgmLead: "triangle",
      bgmStepMs: 134
    },
    {
      id: "india",
      name: "Golden Jaipur (India)",
      cost: 0,
      bgImage: "assets/cities/city4.png",
      skyTop: [248, 198, 168],
      skyMid: [252, 218, 178],
      skyBot: [92, 38, 42],
      farColor: "rgba(180, 83, 62, 0.36)",
      nearColor: "rgba(92, 34, 42, 0.65)",
      cloudColor: "rgba(255, 243, 220, 0.82)",
      landmark: "dome",
      treeColor: "#15803d",
      treeStyle: "palm",
      bgmPitch: 0.944,
      bgmLead: "triangle",
      bgmStepMs: 138
    },
    {
      id: "seoul",
      name: "Cyber Harbor (Korea)",
      cost: 0,
      bgImage: "assets/cities/city5.png",
      skyTop: [0, 148, 224],
      skyMid: [12, 168, 238],
      skyBot: [18, 18, 48],
      farColor: "rgba(14, 116, 144, 0.4)",
      nearColor: "rgba(18, 18, 48, 0.75)",
      cloudColor: "rgba(255, 255, 255, 0.92)",
      landmark: "tokyo_tower",
      treeColor: "#06b6d4",
      treeStyle: "cypress",
      bgmPitch: 1.189,
      bgmLead: "square",
      bgmStepMs: 118
    },
    {
      id: "paris",
      name: "Vapor Pastel (Paris)",
      cost: 0,
      bgImage: "assets/cities/city6.png",
      skyTop: [252, 182, 248],
      skyMid: [216, 164, 252],
      skyBot: [112, 74, 218],
      farColor: "rgba(168, 85, 247, 0.34)",
      nearColor: "rgba(88, 66, 214, 0.62)",
      cloudColor: "rgba(255, 240, 255, 0.85)",
      landmark: "eiffel",
      treeColor: "#a855f7",
      treeStyle: "cypress",
      bgmPitch: 1.059,
      bgmLead: "sine",
      bgmStepMs: 142
    }
  ];

  function getBlockSkin(id) {
    return BLOCK_SKINS.find((s) => s.id === id) || BLOCK_SKINS[0];
  }

  function getCraneSkin(id) {
    return CRANE_SKINS.find((s) => s.id === id) || CRANE_SKINS[0];
  }

  function getCityTheme(id) {
    return CITY_THEMES.find((c) => c.id === id) || CITY_THEMES[0];
  }

  window.CloudSkins = {
    BLOCK_SKINS,
    CRANE_SKINS,
    CITY_THEMES,
    getBlockSkin,
    getCraneSkin,
    getCityTheme
  };
})();
