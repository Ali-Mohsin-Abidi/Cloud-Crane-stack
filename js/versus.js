/* Single / Multiplayer: frosted glassy retro-block lobby, bot/friend/random, unified single-window arena */
(function () {
  const role = new URLSearchParams(location.search).get("vs");
  const $ = (id) => document.getElementById(id);
  const hidden = (el) => !el || el.classList.contains("hidden");

  if (role) return child();
  lobby();

  // Runs inside each half of the unified arena
  function child() {
    const css = document.createElement("style");
    css.textContent = "#rotate-hint,#test-toolbar,#btn-skins,#btn-pause,#btn-retry,#btn-go-skins,#overlay-gameover .hint-line,#loading-screen{display:none!important}";
    document.head.appendChild(css);

    if (role === "bot") {
      window.CloudSDK.saveData = () => {};
      // Block ANY accidental mouse/touch clicks from dropping the bot's block!
      const blockBotInput = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      ["pointerdown", "mousedown", "touchstart", "click"].forEach((evt) => {
        window.addEventListener(evt, blockBotInput, true);
      });
    }

    // Mirror crane direction for bot / opponent so left side uses LEFT-hand crane & right side uses RIGHT-hand crane!
    const setMirror = setInterval(() => {
      if (window.CCSEngine && window.CCSEngine.game) {
        window.CCSEngine.game.mirrorCrane = (role === "bot" || role === "opponent");
        clearInterval(setMirror);
      }
    }, 60);

    window.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "p" || !hidden($("overlay-gameover"))) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      if (role === "bot") {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    const boot = setInterval(() => {
      if (hidden($("btn-start-play"))) return;
      clearInterval(boot);
      for (let i = 0; i < 3; i++) {
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", key: " " }));
      }
      if (role === "bot") {
        window.CloudAudio.setAdMuted(true);
        bot();
      }
    }, 100);

    setInterval(() => {
      const cNo = $("btn-continue-no");
      if (cNo && !hidden($("overlay-continue"))) cNo.click();
    }, 300);
  }

  function bot() {
    let block = null, since = 0, err = 0, prev = null, delay = 0;
    (function tick() {
      const engine = window.CCSEngine;
      const g = engine && engine.game;
      const s = g && g.swingBlock;
      if (s && g.phase === "playing") {
        if (s !== block) {
          block = s;
          since = performance.now();
          prev = null;
          err = (Math.random() - 0.5) * (Math.random() < 0.12 ? 86 : 26);
          delay = 580 + Math.random() * 880;
        }
        const d = s.x - (g.stack[g.stack.length - 1].x + err);
        const wt = performance.now() - since;
        if (wt > delay && ((prev !== null && d * prev <= 0) || wt > 5500)) {
          engine.dropBlock();
        }
        prev = d;
      }
      requestAnimationFrame(tick);
    })();
  }

  function lobby() {
    const css = document.createElement("style");
    css.textContent = `
.vs {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.2), rgba(2, 6, 23, 0.58));
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.vs-card {
  width: min(360px, 92vw);
  padding: 24px 22px;
  border-radius: 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
  color: #f8fafc;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.2) 0%, rgba(15, 23, 42, 0.72) 55%, rgba(15, 23, 42, 0.86) 100%);
  border: 2.5px solid rgba(255, 255, 255, 0.34);
  backdrop-filter: blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.4),
    0 6px 0 #0f172a,
    0 24px 56px rgba(0, 0, 0, 0.52);
}
.vs-title {
  margin: 0 0 4px;
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 0.04em;
  color: #fff;
  text-shadow: 0 3px 0 #0f172a;
}
.vs-sub {
  margin: 0 0 4px;
  font-size: 12px;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.85);
}
.vs-btn, .vs-input {
  width: 100%;
  min-height: 48px;
  padding: 10px 18px;
  border-radius: 13px;
  font-family: inherit;
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.06em;
  transition: transform 0.1s ease, filter 0.14s ease;
}
.vs-btn {
  border: 3px solid #0f172a;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.42), 0 4px 0 #0f172a;
  background: linear-gradient(180deg, #fbbf24, #d97706);
  color: #1c1917;
  cursor: pointer;
}
.vs-btn.alt {
  background: linear-gradient(180deg, #38bdf8, #0284c7);
  color: #ffffff;
}
.vs-btn.glass {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.06));
  border-color: rgba(255, 255, 255, 0.28);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 4px 0 rgba(15, 23, 42, 0.65);
  color: #f8fafc;
}
.vs-btn:hover { filter: brightness(1.06); }
.vs-btn:active { transform: translateY(2px); }
.vs-input {
  text-align: center;
  text-transform: uppercase;
  border: 2.5px solid #0f172a;
  background: rgba(255, 255, 255, 0.92);
  color: #0f172a;
  outline: none;
}
.arena {
  position: fixed;
  inset: 0;
  z-index: 998;
  background: #0b1120;
  display: flex;
  flex-direction: row;
}
.half {
  flex: 1;
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.half iframe, .half video {
  width: 100%;
  height: 100%;
  border: 0;
  object-fit: cover;
  display: block;
}
/* Subtle translucent glass divider — feels like ONE unified window */
.half + .half::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: -1px;
  width: 2px;
  background: linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.45), rgba(255,255,255,0.08));
  z-index: 4;
  pointer-events: none;
}
/* Invisible input shield over opponent/bot half so clicking it NEVER drops your block */
.bot-shield {
  position: absolute;
  inset: 0;
  z-index: 3;
  cursor: default;
  pointer-events: auto;
}
.tag {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.72);
  border: 1.5px solid rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(8px);
  color: #fff;
  font: 900 12px system-ui, sans-serif;
  letter-spacing: 0.05em;
  padding: 5px 14px;
  border-radius: 999px;
  white-space: nowrap;
  pointer-events: none;
  z-index: 5;
}
.tag.you {
  border-color: rgba(251, 191, 36, 0.75);
  color: #fef08a;
}
.arena-exit {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 6;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  background: rgba(15, 23, 42, 0.78);
  color: #fff;
  font: 900 14px system-ui, sans-serif;
  cursor: pointer;
}
#vs-open {
  position: fixed;
  right: 12px;
  bottom: 10px;
  z-index: 50;
  padding: 7px 14px;
  border-radius: 10px;
  border: 2px solid rgba(255, 255, 255, 0.65);
  background: linear-gradient(160deg, rgba(255,255,255,0.2), rgba(15,23,42,0.82));
  backdrop-filter: blur(10px);
  color: #fef08a;
  font: 900 11px system-ui, sans-serif;
  letter-spacing: 0.08em;
  cursor: pointer;
  box-shadow: 0 3px 0 #0f172a;
}`;
    document.head.appendChild(css);

    let box, arenaEl, peer, conn, probe, timer, dead = false, lastMode = null;

    const open = document.createElement("button");
    open.id = "vs-open";
    open.textContent = "MODE";
    open.onclick = () => main();
    document.body.appendChild(open);

    function screen(title, buttons, sub) {
      if (box) box.remove();
      box = document.createElement("div");
      box.className = "vs";
      const card = document.createElement("div");
      card.className = "vs-card";
      const h = document.createElement("div");
      h.className = "vs-title";
      h.textContent = title;
      card.appendChild(h);
      if (sub) {
        const s = document.createElement("p");
        s.className = "vs-sub";
        s.textContent = sub;
        card.appendChild(s);
      }
      buttons.forEach(([label, fn, cls]) => {
        const b = document.createElement("button");
        b.className = "vs-btn" + (cls ? " " + cls : "");
        b.textContent = label;
        b.onclick = fn;
        card.appendChild(b);
      });
      box.appendChild(card);
      document.body.appendChild(box);
      return card;
    }

    const quit = () => { location.href = location.pathname; };

    function main() {
      window.CCSEngine.setPaused(true);
      screen(
        "CLOUD CRANE STACK",
        [
          ["SINGLE PLAYER", () => { box.remove(); window.CCSEngine.setPaused(false); }, ""],
          ["MULTIPLAYER", multi, "alt"]
        ],
        "Choose your mode"
      );
    }

    function multi() {
      screen(
        "MULTIPLAYER",
        [
          ["VS BOT", () => arena("bot"), ""],
          ["PLAY WITH FRIEND", friend, "alt"],
          ["RANDOM PLAYER", random, "alt"],
          ["BACK", main, "glass"]
        ],
        "Left crane: Opponent • Right crane: You"
      );
    }

    function friend() {
      if (!online()) return;
      const input = document.createElement("input");
      input.className = "vs-input";
      input.placeholder = "ROOM CODE";
      input.maxLength = 5;
      input.onkeydown = (e) => e.stopPropagation();
      const card = screen(
        "FRIEND MATCH",
        [
          ["CREATE ROOM", create, ""],
          ["JOIN ROOM", () => join(input.value.trim().toUpperCase()), "alt"],
          ["BACK", multi, "glass"]
        ]
      );
      card.insertBefore(input, card.children[2]);
    }

    function online() {
      if (window.Peer && location.protocol !== "file:") return true;
      screen("ONLINE UNAVAILABLE", [["BACK", multi, "glass"]], "Online play needs internet and a web server (not file://)");
      return false;
    }

    function reset() {
      clearInterval(probe);
      if (peer) peer.destroy();
      peer = conn = null;
    }
    function fail(msg) {
      reset();
      screen(msg, [["BACK", multi, "glass"]]);
    }
    const cancel = () => { reset(); multi(); };

    function host(id, title, taken) {
      const p = (peer = new window.Peer(id));
      p.on("open", () => screen(title, [["CANCEL", cancel, "glass"]]));
      p.on("error", (e) => {
        if (e.type === "unavailable-id") taken();
        else if (!conn) fail("Connection error: " + e.type);
      });
      p.on("connection", (c) => {
        c.on("open", () => {
          if (conn) { c.send({ t: "busy" }); return; }
          clearInterval(probe);
          conn = c;
          c.send({ t: "ok" });
          arena("host");
        });
      });
    }

    function dial(id, miss) {
      const p = new window.Peer();
      let done = false;
      const no = () => { if (done) return; done = true; clearTimeout(to); p.destroy(); miss(); };
      const to = setTimeout(no, 5000);
      p.on("error", no);
      p.on("open", () => {
        const c = p.connect(id, { reliable: true });
        const first = (m) => {
          if (done) return;
          if (m.t !== "ok" || conn) return no();
          done = true;
          clearTimeout(to);
          c.off("data", first);
          const old = peer;
          peer = p;
          conn = c;
          clearInterval(probe);
          if (old) old.destroy();
          arena("guest");
        };
        c.on("data", first);
      });
    }

    function create() {
      reset();
      const code = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, "X");
      host("ccstack-room-" + code, "ROOM: " + code, create);
    }

    function join(code) {
      if (!code) return;
      reset();
      screen("JOINING " + code + "...", [["CANCEL", cancel, "glass"]]);
      const mine = box;
      dial("ccstack-room-" + code, () => { if (mine === box) fail("Room not found or full"); });
    }

    function random() {
      if (!online()) return;
      reset();
      screen("SEARCHING...", [["CANCEL", cancel, "glass"]]);
      let mine = box;
      const id = (i) => "ccstack-random-" + i;
      (function scan(i) {
        if (mine !== box) return;
        if (i <= 6) return dial(id(i), () => scan(i + 1));
        (function claim(n) {
          if (n > 6) return fail("Lobby full, try again");
          host(id(n), "WAITING FOR PLAYER...", () => { peer.destroy(); claim(n + 1); });
          peer.on("open", () => {
            mine = box;
            let k = 0;
            if (n > 1) probe = setInterval(() => dial(id(1 + (k++ % (n - 1))), () => {}), 6000 + Math.random() * 3000);
          });
        })(1);
      })(1);
    }

    function clearArena() {
      clearInterval(timer);
      if (arenaEl) {
        arenaEl.remove();
        arenaEl = null;
      }
    }

    function arena(mode) {
      lastMode = mode;
      clearArena();
      if (box) box.remove();
      window.CCSEngine.setPaused(true);
      window.CloudAudio.setAdMuted(true);
      open.style.display = "none";

      const root = (arenaEl = document.createElement("div"));
      root.className = "arena";
      document.body.appendChild(root);

      const makeHalf = (el, name, cls, addShield) => {
        const d = document.createElement("div");
        const tag = document.createElement("div");
        d.className = "half";
        tag.className = "tag" + (cls ? " " + cls : "");
        tag.textContent = name;
        d.append(el, tag);
        if (addShield) {
          const shield = document.createElement("div");
          shield.className = "bot-shield";
          d.appendChild(shield);
        }
        root.appendChild(d);
        return tag;
      };

      const frame = (r) => {
        const f = document.createElement("iframe");
        f.src = "index.html?vs=" + r;
        return f;
      };

      // LEFT HALF: Opponent / Bot (mirrored left-hand crane + click shield so user can't drop bot blocks!)
      let other, theirTag, them = { score: 0, over: false };
      if (mode === "bot") {
        other = frame("bot");
        theirTag = makeHalf(other, "BOT: 0", "", true);
      } else {
        other = document.createElement("video");
        other.autoplay = other.muted = other.playsInline = true;
        theirTag = makeHalf(other, "OPPONENT: 0", "", true);
      }

      // RIGHT HALF: Player's POV (normal right-hand crane!)
      const mine = frame("me");
      const myTag = makeHalf(mine, "YOU: 0", "you", false);
      const loaded = new Promise((res) => {
        mine.onload = () => {
          mine.focus();
          res();
        };
      });

      if (mode !== "bot") {
        const stream = () => mine.contentDocument.getElementById("game-canvas").captureStream(20);
        const show = (call) => call.on("stream", (s) => { other.srcObject = s; other.play().catch(() => {}); });
        conn.on("data", (m) => {
          if (m.t === "s") them = m;
          if (m.t === "go") loaded.then(() => show(peer.call(conn.peer, stream())));
        });
        conn.on("close", () => end("Opponent left the match", false));
        if (mode === "host") {
          peer.on("call", (call) => loaded.then(() => { call.answer(stream()); show(call); }));
          loaded.then(() => conn.send({ t: "go" }));
        }
      }

      const read = (f) => {
        const d = f.contentDocument;
        const el = d && d.getElementById("hud-score");
        return el ? { score: Number(el.textContent) || 0, over: !hidden(d.getElementById("overlay-gameover")) } : { score: 0, over: false };
      };

      const exit = document.createElement("button");
      exit.className = "arena-exit";
      exit.textContent = "✕";
      exit.title = "Exit Match";
      exit.onclick = quit;
      root.appendChild(exit);

      dead = false;
      timer = setInterval(() => {
        const me = read(mine);
        if (mode === "bot") {
          them = read(other);
        } else if (conn && conn.open) {
          conn.send({ t: "s", score: me.score, over: me.over });
        }
        myTag.textContent = "YOU: " + me.score + (me.over ? " (fell)" : "");
        theirTag.textContent = (mode === "bot" ? "BOT: " : "OPPONENT: ") + them.score + (them.over ? " (fell)" : "");
        if (me.over && them.over) {
          end(me.score === them.score ? "DRAW!" : me.score > them.score ? "YOU WIN!" : "YOU LOSE", mode === "bot");
        } else if (me.over && them.score > me.score) {
          end("YOU LOSE", mode === "bot");
        } else if (them.over && me.score > them.score) {
          end("YOU WIN!", mode === "bot");
        }
      }, 400);
    }

    function end(msg, canRematch) {
      if (dead) return;
      dead = true;
      clearInterval(timer);
      const btns = [];
      if (canRematch && lastMode === "bot") {
        btns.push(["PLAY AGAIN", () => arena("bot"), ""]);
      }
      btns.push(["BACK TO MENU", quit, "glass"]);
      screen(msg, btns);
    }

    const wait = setInterval(() => {
      if (hidden($("loading-screen"))) {
        clearInterval(wait);
        main();
      }
    }, 200);
  }
})();
