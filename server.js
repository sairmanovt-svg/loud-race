const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "change-this-admin-key";
const BASE_URL = (process.env.BASE_URL || "").replace(/\/$/, "");

app.use(express.static("public"));
app.get("/config", (req, res) => res.json({ baseUrl: BASE_URL }));
app.get("/health", (req, res) => res.send("ok"));

let players = new Map();
let state = "lobby"; // lobby | racing | finished
let winner = null;
let raceStartedAt = null;
let finishLine = 100;
let lastTick = Date.now();

const colors = ["#ff5d73","#ffb02e","#43c6ac","#6c8cff","#bd75ed","#ff7ac8","#79c84a","#ff8054"];
const avatars = ["🐸","🐼","🦊","🐯","🐵","🐸","🐧","🐨","🐰","🦁","🐻","🐙"];

function snapshot() {
  return {
    state, winner,
    players: [...players.values()].map(p => ({
      id:p.id, name:p.name, avatar:p.avatar, progress:Math.round(p.progress*10)/10,
      level:Math.round(p.level*100), color:p.color, finished:p.finished
    })).sort((a,b)=>b.progress-a.progress),
    count: players.size,
    elapsed: raceStartedAt ? Math.max(0, Date.now()-raceStartedAt) : 0
  };
}
function broadcast() { io.emit("state", snapshot()); }

io.on("connection", socket => {
  socket.on("join", ({name, avatar} = {}, cb) => {
    if (state !== "lobby") return cb?.({ok:false, error:"Гонка уже началась. Дождитесь следующего раунда."});
    if (players.size >= 100) return cb?.({ok:false, error:"В этой гонке уже 100 участников."});
    const cleanName = String(name || "Игрок").trim().slice(0,18) || "Игрок";
    const p = {
      id: socket.id, name: cleanName, avatar: avatars.includes(avatar) ? avatar : avatars[players.size % avatars.length],
      progress: 0, level: 0, color: colors[players.size % colors.length], finished:false, lastUpdate:Date.now()
    };
    players.set(socket.id, p);
    socket.data.player = true;
    cb?.({ok:true, id:socket.id});
    broadcast();
  });

  socket.on("voice", level => {
    const p = players.get(socket.id);
    if (!p || state !== "racing" || p.finished) return;
    const n = Math.max(0, Math.min(1, Number(level) || 0));
    p.level = n;
    p.lastUpdate = Date.now();
  });

  socket.on("admin:auth", key => socket.emit("admin:auth", {ok: key === ADMIN_KEY}));
  socket.on("admin:start", key => {
    if (key !== ADMIN_KEY || state !== "lobby" || players.size === 0) return;
    state = "racing"; winner = null; raceStartedAt = Date.now(); lastTick = Date.now();
    players.forEach(p => { p.progress=0; p.level=0; p.finished=false; });
    broadcast();
  });
  socket.on("admin:reset", key => {
    if (key !== ADMIN_KEY) return;
    state = "lobby"; winner = null; raceStartedAt = null; players.clear(); broadcast();
  });
  socket.on("disconnect", () => {
    if (players.delete(socket.id)) broadcast();
  });
});

setInterval(() => {
  if (state !== "racing") return;
  const now = Date.now();
  const dt = Math.min(0.1, (now-lastTick)/1000);
  lastTick = now;
  for (const p of players.values()) {
    if (p.finished) continue;
    if (now-p.lastUpdate > 700) p.level *= 0.72;
    // Ignore quiet background noise; strong shouting moves the character faster.
    const effort = Math.max(0, (p.level - 0.035) / 0.965);
    const speed = 2.0 + Math.pow(effort, 1.35) * 26; // progress units / second
    p.progress = Math.min(finishLine, p.progress + speed*dt);
    if (p.progress >= finishLine) {
      p.finished = true;
      if (!winner) {
        winner = { id:p.id, name:p.name, avatar:p.avatar };
       
      }
    }
  }f (
  players.size > 0 &&
  [...players.values()].every(p => p.finished)
) {
  state = "finished";
  broadcast();
}, 50);

server.listen(PORT, () => console.log(`LOUD RACE running on ${PORT}`));
