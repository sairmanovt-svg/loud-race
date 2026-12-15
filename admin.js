const socket=io();let key=localStorage.getItem("loudRaceKey")||"";$("key").value=key;function $(id){return document.getElementById(id)}
async function init(){const cfg=await fetch("/config").then(r=>r.json());const base=cfg.baseUrl||location.origin;const url=base+"/player.html";$("joinUrl").textContent=url;if(window.QRCode)new QRCode($("qrcode"),{text:url,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});}
init();$("key").onchange=()=>{key=$("key").value;localStorage.setItem("loudRaceKey",key);socket.emit("admin:auth",key);};
$("startBtn").onclick=()=>{key=$("key").value;socket.emit("admin:start",key);};
$("resetBtn").onclick=()=>{key=$("key").value;socket.emit("admin:reset",key);};
socket.on("state",s=>{$("adminCount").textContent=s.count;$("adminState").textContent=s.state==="lobby"?"ОЖИДАНИЕ ИГРОКОВ":s.state==="racing"?"🏁 ГОНКА ИДЁТ":"🏆 ГОНКА ЗАВЕРШЕНА";$("roster").innerHTML=s.players.map(p=>`<span class="tag">${p.avatar} ${esc(p.name)}</span>`).join("")||"Пока никто не подключился.";});
function esc(x){return String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}