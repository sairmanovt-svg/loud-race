const socket=io();const canvas=document.getElementById("track"),ctx=canvas.getContext("2d");
let data={state:"lobby",players:[]};const W=1600,H=650;
function roundRect(c,x,y,w,h,r,fill){c.beginPath();c.roundRect(x,y,w,h,r);if(fill)c.fill();}
function draw(){
 ctx.clearRect(0,0,W,H);
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#1d3156");grad.addColorStop(1,"#10182d");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 const n=Math.max(1,data.players.length),laneH=Math.max(5,Math.min(38,(H-25)/n)),show=data.players.slice(0,100);
 // Finish stripe
 ctx.fillStyle="#f5f5ff";ctx.fillRect(W-90,0,12,H);
 for(let y=0;y<H;y+=24){ctx.fillStyle=(Math.floor(y/24)%2)?"#111":"#fff";ctx.fillRect(W-90,y,12,12);ctx.fillRect(W-78,y+12,12,12);}
 show.forEach((p,i)=>{
  const y=12+i*laneH+laneH/2;if(y>H-4)return;
  ctx.strokeStyle="#344668";ctx.setLineDash([8,10]);ctx.beginPath();ctx.moveTo(12,y+laneH/2);ctx.lineTo(W-95,y+laneH/2);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle="#dce5ff";ctx.font=`bold ${Math.max(9,Math.min(17,laneH*.55))}px Montserrat`;ctx.fillText((i+1)+". "+p.name.slice(0,13),16,y+5);
  const x=240+(W-350)*p.progress/100;
  ctx.font=`${Math.max(15,Math.min(30,laneH*.9))}px sans-serif`;ctx.fillText(p.avatar,x,y+laneH*.32);
  ctx.fillStyle=p.color;ctx.fillRect(240,y+laneH*.38,Math.max(2,(W-350)*p.progress/100),3);
 });
 if(!show.length){ctx.fillStyle="#aebcde";ctx.font="bold 32px Montserrat";ctx.textAlign="center";ctx.fillText("ОЖИДАЕМ УЧАСТНИКОВ…",W/2,H/2);ctx.textAlign="left";}
}
function render(s){data=s;document.getElementById("count").textContent=s.count;let sec=Math.floor(s.elapsed/1000);document.getElementById("timer").textContent=String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
 document.getElementById("status").textContent=s.state==="lobby"?"Ожидаем участников. Сканируйте QR-код на экране ведущего.":s.state==="racing"?"ГОНКА ИДЁТ! КРИЧИТЕ ГРОМЧЕ!":"ГОНКА ЗАВЕРШЕНА!";
 document.getElementById("leaders").innerHTML=s.players.slice(0,5).map(p=>`<li>${p.avatar} ${esc(p.name)} — ${p.progress}%</li>`).join("")||"<li>Пока никого нет</li>";
 const win=document.getElementById("winner");if(s.winner){win.classList.remove("hidden");win.innerHTML=`🏆 ПОБЕДИТЕЛЬ<br>${s.winner.avatar} ${esc(s.winner.name)}!`;}else win.classList.add("hidden");draw();}
function esc(x){return String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
socket.on("state",render);window.addEventListener("resize",draw);draw();