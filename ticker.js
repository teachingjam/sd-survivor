/* SD 서바이버 · 전광판 (v2.4)
   누가 뽑기로 고대 장비를 얻으면 접속해 있는 모두의 화면 맨 위에 글자가 지나가요.
   서버(Code.gs)의 cheer 로 알리고 ticker 로 받아 와요. 서버가 예전 버전이면 조용히 쉬고, 내 화면에는 내 소식만 나와요.
   이름은 서버가 계정에서 읽고, 장비는 정해진 이름만 보여 줘요 (아무 글자나 띄울 수 없게) */
const Ticker=(()=>{
 const EVERY=25000, REST=600000, SHOW=9500, seen=new Set(), queue=[]; let at=0, wait=0, busy=false, first=true, on=false, who=null;
 const eul=s=>{ const c=s.charCodeAt(s.length-1)-0xAC00; return c>=0&&c<11172&&c%28?"을":"를"; };
 const el=()=>{ let e=$("ticker"); if(!e){ e=document.createElement("div"); e.id="ticker"; e.setAttribute("role","status"); e.innerHTML="<p></p>"; document.body.appendChild(e); } return e; };
 const free=()=>(screen==="menu"&&!(window.Tut&&Tut.active()))||(screen==="playing"&&G&&!G.enemies.some(e=>e.boss&&!e.dead)); // not over a boss fight, a popup or the tutorial
 function push(x){ if(queue.length<6)queue.push(x); next(); }
 function next(){ if(on||!queue.length||!free())return; const x=queue.shift(), sp=Object.prototype.hasOwnProperty.call(Gear.SP,x.i||"")?Gear.SP[x.i]:null, nm=sp?sp.name:"", e=el(), p=e.firstChild;
   p.innerHTML="<b>"+esc((x.c?x.c+" ":"")+x.n)+"</b> 님이 뽑기로 "+(nm?"고대 장비 <b>「"+esc(nm)+"」</b>"+eul(nm):"<b>고대 장비</b>를")+" 뽑았어요";
   on=true; document.body.classList.add("ticking"); e.classList.remove("go","long"); void e.offsetWidth; e.classList.toggle("long",p.scrollWidth>innerWidth-24); e.classList.add("go"); if(screen==="menu")AudioSys.play("rare");
   setTimeout(()=>{ on=false; e.classList.remove("go"); if(!queue.length||!free())document.body.classList.remove("ticking"); next(); },SHOW); }
 function poll(){ next(); if(!LB_URL||!currentProfile||busy||document.hidden||Date.now()-at<Math.max(EVERY,wait))return;
   if(who!==currentProfile){ who=currentProfile; first=true; } busy=true; at=Date.now();
   api({action:"ticker"}).then(d=>{ if(!d||!d.ticker){ wait=REST; return; } wait=0; const now=Date.parse(d.now);
     for(const x of d.list||[]){ if(seen.has(x.k))continue; seen.add(x.k); if(now-x.t<(first?60000:240000))push(x); } first=false; })
    .catch(()=>{ wait=60000; }).finally(()=>{ busy=false; }); }
 function tell(it){ const p=currentProfile; if(!p)return; const k=Math.random().toString(36).slice(2,12); seen.add(k); push({c:p.master?"":p.cls,n:p.name,i:it.sp,k});
   if(LB_URL&&p.token&&!p.master)api({action:"cheer",id:p.id,token:p.token,item:it.sp||"",k}).catch(()=>{}); }
 setInterval(poll,2500);
 return {tell,push,poll,_reset(){ at=0; wait=0; }};
})();
window.Ticker=Ticker;
