/* SkyStack online 1v1: Endless Battle and Time Attack (Firebase Auth + Realtime Database) */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, get, set, update, remove, onValue, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const app = initializeApp({
  apiKey: "AIzaSyBVkgTvxRlB5vHIokzu4bcIIK1hSNHDIOU",
  authDomain: "skystack-9381c.firebaseapp.com",
  databaseURL: "https://skystack-9381c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "skystack-9381c",
  storageBucket: "skystack-9381c.firebasestorage.app",
  messagingSenderId: "204494219872",
  appId: "1:204494219872:web:ab378c8d1ae5eee2067105"
});
const auth = getAuth(app);
const db = getDatabase(app);
let uid, code, slot, room, offset = 0, round = 0, mine, unsubs = [], lostAt = 0, sent = "";

const el = (tag, cls, html) => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; document.body.appendChild(n); return n; };
const open = el("button", "on-open", "Online 1v1");
const panel = el("div", "on-panel", `<div class="on-box"><h2>Online 1v1</h2>
  <div id="on-menu"><input id="on-name" maxlength="12" placeholder="Your name">
  <select id="on-mode"><option value="endless">Endless Battle</option><option value="timed">Time Attack (60s)</option></select>
  <button id="on-create">Create room</button><input id="on-code" maxlength="5" placeholder="Room code"><button id="on-join">Join room</button></div>
  <div id="on-lobby" hidden><p id="on-info"></p><button id="on-go"></button></div>
  <p id="on-msg"></p><button id="on-close">Back to menu</button></div>`);
const bar = el("div", "on-bar", "");
const $ = (id) => document.getElementById(id);
panel.hidden = bar.hidden = true;

const say = (t) => ($("on-msg").textContent = t);
const at = (path = "") => ref(db, "rooms/" + code + (path && "/" + path));
const me = () => ({ uid, name: $("on-name").value.trim().slice(0, 12) || "Player", online: true, ready: false, round: 0, score: 0, perfects: 0, done: false });

async function signIn() {
  if (uid) return;
  const user = auth.currentUser || (await signInAnonymously(auth)).user;
  uid = user.uid;
  onValue(ref(db, ".info/serverTimeOffset"), (s) => (offset = s.val() || 0));
}

function watch() {
  $("on-menu").hidden = true; $("on-lobby").hidden = false;
  unsubs = [
    onValue(at(), (s) => {
      room = s.val();
      if (!room) { leave(); say("The room was closed."); return; }
      if (room.start && room.start !== round) begin();
    }),
    onValue(ref(db, ".info/connected"), (s) => {
      if (!s.val()) return;
      onDisconnect(at(slot + "/online")).set(false);
      set(at(slot + "/online"), true).catch(() => {});
    })
  ];
}

async function create() {
  await signIn();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  // Avoid accidentally replacing an existing room if a short code collides.
  for (let attempt = 0; attempt < 8; attempt++) {
    const bytes = new Uint8Array(5);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    code = Array.from(bytes, (n) => chars[n % chars.length]).join("");
    if (!(await get(at())).exists()) break;
    code = "";
  }
  if (!code) throw new Error("Could not generate an available room code. Try again.");
  slot = "p1";
  await update(at(), { host: uid, mode: $("on-mode").value, created: serverTimestamp(), p1: me() });
  watch();
}

async function join() {
  await signIn();
  code = $("on-code").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) return say("Enter the 5-character code.");
  const r = (await get(at())).val();
  if (!r) return say("No room has that code.");
  slot = r.p1 && r.p1.uid === uid ? "p1" : "p2";
  const old = r[slot];
  if (old && old.uid !== uid) return say("That room is full.");
  if (!old && r.start) return say("That match has already started.");
  if (!old) await set(at(slot), me());
  watch();
}

function begin() {
  const engine = window.CCSEngine;
  round = room.start;
  const saved = room[slot];
  // Rejoining mid-match restarts your tower, so that round is forfeited
  const rejoined = saved.round === round;
  engine.startNewRun();
  engine.setPaused(false);
  mine = { base: engine.game.perfects || 0, score: rejoined ? saved.score : 0, perfects: rejoined ? saved.perfects : 0, done: rejoined };
  lostAt = 0; sent = "";
  update(at(slot), { ready: false });
  document.body.classList.add("in-match");
  panel.hidden = true; bar.hidden = false;
}

function tick() {
  if (!room) return;
  const other = room[slot === "p1" ? "p2" : "p1"];
  const engine = window.CCSEngine, game = engine.game;
  if (!document.body.classList.contains("in-match")) {
    const host = slot === "p1";
    $("on-info").textContent = `Room ${code} · ${room.mode === "timed" ? "Time Attack" : "Endless Battle"} · ` +
      (other ? `${other.name}: ${other.online ? (other.ready ? "ready" : "in lobby") : "disconnected"}` : "waiting for opponent");
    $("on-go").textContent = host ? "Start match" : room[slot] && room[slot].ready ? "Waiting for host" : "I’m ready";
    $("on-go").disabled = host ? !(other && other.ready && other.online) : false;
    return;
  }
  const now = Date.now() + offset, live = now - round - 3000;
  const left = room.mode === "timed" ? Math.max(0, 60 + mine.perfects * 2 - Math.max(0, live) / 1000) : null;
  if (game.paused) engine.setPaused(false);
  game.locked = live < 0 || mine.done;
  if (!mine.done && live >= 0) {
    mine.score = game.score;
    mine.perfects = (game.perfects || 0) - mine.base;
    mine.done = game.phase !== "playing" || left === 0;
  }
  const data = { round, score: mine.score, perfects: mine.perfects, done: mine.done };
  if (JSON.stringify(data) !== sent) {
    sent = JSON.stringify(data);
    update(at(slot), data).catch(() => say("Could not send your score."));
  }
  const op = other && other.round === round ? other : { score: 0, done: false };
  lostAt = other && other.online ? 0 : lostAt || now;
  const gone = lostAt && now - lostAt > 15000 && !op.done;
  let text = live < 0 ? `Starting in ${Math.ceil(-live / 1000)}` :
    `You ${mine.score} | ${other ? other.name : "Opponent"} ${op.score}` + (left === null ? "" : ` | ${Math.ceil(left)}s`);
  bar.classList.toggle("warn", left !== null && left <= 10);
  if (gone || (mine.done && op.done)) {
    text += gone ? " — Opponent left. You win!" : mine.score > op.score ? " — You win!" : mine.score < op.score ? " — You lose" : " — Draw";
    if (panel.hidden) {
      panel.hidden = false;
      $("on-go").hidden = false;
    }
    $("on-go").textContent = slot === "p1" ? "Rematch" : room[slot].ready ? "Waiting for host" : "Ready for rematch";
    $("on-go").disabled = slot === "p1" && !(op.done && other && other.ready && other.online);
    $("on-info").textContent = text;
  }
  bar.textContent = text;
}

function leave() {
  unsubs.forEach((u) => u()); unsubs = [];
  if (room && code) {
    onDisconnect(at(slot + "/online")).cancel();
    remove(slot === "p1" ? at() : at(slot)).catch(() => {});
  }
  room = null; round = 0;
  if (window.CCSEngine.game.locked) window.CCSEngine.startNewRun();
  window.CCSEngine.game.locked = false;
  document.body.classList.remove("in-match");
  bar.hidden = true; $("on-menu").hidden = false; $("on-lobby").hidden = true;
}

const safe = (fn) => () => fn().catch((e) => say("Connection failed: " + (e.code || e.message)));
open.onclick = () => { panel.hidden = false; window.CCSEngine.setPaused(true); };
$("on-create").onclick = safe(create);
$("on-join").onclick = safe(join);
$("on-go").onclick = safe(() => slot === "p1" ? update(at(), { start: serverTimestamp() }) : update(at(slot), { ready: true }));
$("on-close").onclick = () => { leave(); panel.hidden = true; window.CCSEngine.setPaused(false); };
panel.addEventListener("keydown", (e) => e.stopPropagation());
setInterval(tick, 200);
