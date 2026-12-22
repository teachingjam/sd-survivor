/* SD 서바이버 · 장비 뽑기 (v2.4)
   영웅이 보물 주머니를 풀면 카드가 쏟아져요. 주머니에서 새는 빛이 힌트예요: 노란 빛 = 전설, 빨간 빛 = 고대.
   가끔은 아무 빛도 없이 숨어 있다가 카드를 열 때 깜짝 나와요 (HIDE = 숨을 확률).
   카드를 누르면 한 장, 빈 곳을 누르면 모두 열려요. 모양은 gacha.css */
const GACHA_RATES=[50,33,12.5,4,.5]; // 일반·희귀·영웅·전설·고대 %
function gachaRarity(minR){ let r=Math.random()*100,ri=0;
 for(let i=GACHA_RATES.length-1;i>0;i--){ if(r<GACHA_RATES[i]){ri=i;break;} r-=GACHA_RATES[i]; }
 return Math.max(ri,minR||0); }
const gachaCost=count=>count===10?20:2;
function doGacha(count,force){
 const cost=gachaCost(count); if(meta.ruby<cost)return; AudioSys.init();
 const n=count+(count===10?1:0),free=INV_MAX-meta.inventory.length;
 if(!force&&free<n){ if(screen==="gacha")closeGacha(); gachaBagWarn(count,n,free); return; }
 meta.ruby-=cost;
 const stage=Math.max(0,meta.unlocked), pulls=[];
 for(let i=0;i<n;i++){ const bonus=i===10;
   const slot=gachaSlot==="any"?pick(Object.keys(SLOTS)):gachaSlot;
   const it=genItem(stage,0,slot,gachaRarity(bonus?1:0));
   meta.records.itemsFound++; meta.records.bestRarity=Math.max(meta.records.bestRarity,it.rarity);
   let sold=0; if(meta.inventory.length<INV_MAX)meta.inventory.push(it); else{ sold=sellPrice(it); meta.gold+=sold; }
   pulls.push({it,bonus,sold}); }
 scheduleSave(); renderMenu(); showGacha(pulls,count);
}
function closeGacha(){ window._overlayClosedAt=performance.now(); if(gachaState)gachaState.stop(); $("gachaov").classList.remove("on"); $("gachaov").innerHTML=""; gachaState=null; screen="menu"; renderMenu(); }

(function(){
"use strict";
const HIDE={3:.25,4:.35}; // chance that a legendary / ancient one gives no sign
const LIGHT=["#cfe0ff","#5fb4ff","#b98aff","#ffd23a","#ff3b2f"], TAU=Math.PI*2, R=()=>PX.R;

/* ================= pixel pictures ================= */
/* the pouch: 0 closed, 1 pressed flat, 2 stretched, 3 open */
function pouch(f){ return PX.cache("pouch"+f,()=>{ const s=new PX.Spr(76,72), v=R().purple, g=R().gold, cx=38, wide=[27,31,24,29][f], tall=[22,18,25,21][f], base=68, cy=base-tall;
  s.ball(cx,cy,wide,tall,v,{bias:.22}); s.rect(cx-wide+6,base-3,wide*2-12,3,v[1]);
  for(const [x,h] of [[-15,.5],[-6,.8],[5,.75],[14,.45]])for(let y=0;y<tall*h;y++)s.on(cx+x*(wide/27)+Math.round(Math.sin(y*.24)*1.4),cy-tall+6+y,v[1]);
  const ny=cy-tall+5;
  if(f===3){ s.oval(cx,ny-3,24,8,v[2]); s.oval(cx,ny-4,22,6.4,v[4]); s.oval(cx,ny-4,19,4.8,"#1c0f2c"); for(let i=-3;i<=3;i++)s.rect(cx+i*7-1,ny+2+Math.round((9-i*i)*.35),3,4,i%2?v[4]:v[3]); }
  else { s.poly([[cx-8,ny+2],[cx+8,ny+2],[cx+16,ny-12],[cx+9,ny-9],[cx+4,ny-14],[cx,ny-10],[cx-5,ny-14],[cx-9,ny-9],[cx-16,ny-12]],v[3]); s.poly([[cx-6,ny],[cx,ny],[cx-4,ny-11],[cx-12,ny-10]],v[4]); s.rect(cx-10,ny,20,4,g[2]); s.rect(cx-10,ny,20,1,g[4]); s.rect(cx-10,ny+3,20,1,g[1]); s.capsule(cx+9,ny+3,cx+15,ny+13,1.6,1.4,g); s.ball(cx+15,ny+15,3,3,g,{bias:.3}); s.capsule(cx-9,ny+3,cx-14,ny+10,1.6,1.4,g); s.ball(cx-14,ny+12,3,3,g,{bias:.3}); }
  const k=cy+2; s.poly([[cx,k-9],[cx+8,k-2],[cx,k+10],[cx-8,k-2]],g[1]); s.poly([[cx,k-7],[cx+6,k-2],[cx,k+7],[cx-6,k-2]],R().cyan[3]); s.poly([[cx,k-7],[cx,k-2],[cx-6,k-2]],R().cyan[5]); s.poly([[cx,k-2],[cx+6,k-2],[cx,k+7]],R().cyan[2]);
  return PX.toCanvas(s.outline()); }); }
/* card pictures, 46 x 64 art pixels */
const FRAME=[["#22305a","#33477d","#6d83b5","#a9bbe0"],["#143a63","#1d5790","#3f94dc","#a5dcff"],["#2d1c5c","#472c8c","#8f5fe0","#d9c2ff"],["#4a3010","#7a5214","#e0a62a","#fff0a0"],["#450d12","#7d1717","#ee4a2c","#ffc27a"]];
function face(r){ return PX.cache("gxface"+r,()=>{ const s=new PX.Spr(46,64), [a,b,c,d]=FRAME[r]; s.rect(0,0,46,64,"#0b1024"); s.rect(1,1,44,62,c); s.rect(1,1,44,1,d); s.rect(1,1,1,62,d); s.rect(3,3,40,58,"#0b1024"); s.rect(4,4,38,56,a); s.rect(4,4,38,30,b);
  for(let y=0;y<30;y++)for(let x=0;x<38;x++){ const q=Math.atan2(y-15,x-19)/TAU*(r>2?14:10); if(((q%1)+1)%1<.45&&Math.hypot(x-19,y-15)>6)s.set(4+x,4+y,PX.mix(b,c,r>2?.45:.22)); }
  s.rect(4,34,38,1,c); for(const [x,y] of [[2,2],[41,2],[2,59],[41,59]]){ s.rect(x,y,3,3,d); s.set(x+1,y+1,c); } return PX.toCanvas(s); }); }
function back(){ return PX.cache("gxback",()=>{ const s=new PX.Spr(46,64), v=R().purple, g=R().gold; s.rect(0,0,46,64,"#0b1024"); s.rect(1,1,44,62,g[2]); s.rect(1,1,44,1,g[4]); s.rect(1,1,1,62,g[4]); s.rect(3,3,40,58,"#1c0f2c"); s.rect(4,4,38,56,v[1]);
  for(let y=4;y<60;y++)for(let x=4;x<42;x++)if((x+y)%8===0||(x-y+80)%8===0)s.set(x,y,v[2]);
  s.oval(23,32,14,14,"#1c0f2c"); s.oval(23,32,13,13,v[2]); s.poly([[23,21],[32,30],[23,43],[14,30]],g[1]); s.poly([[23,23],[30,30],[23,40],[16,30]],R().cyan[3]); s.poly([[23,23],[23,30],[16,30]],R().cyan[5]); s.poly([[23,30],[30,30],[23,40]],R().cyan[2]);
  for(const [x,y] of [[6,6],[37,6],[6,55],[37,55]]){ s.rect(x,y,3,3,g[3]); s.set(x+1,y+1,g[5]); } return PX.toCanvas(s); }); }
/* the treasure cellar */
function room(w,h,fy){ const c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d"), rnd=PX.rng(7), g=R().gold;
 x.fillStyle="#10183a"; x.fillRect(0,0,w,h);
 for(let r=0,y=0;y<fy;r++,y+=13)for(let q=-(r%2)*13;q<w;q+=26){ const k=rnd(); x.fillStyle=k<.2?"#1b2654":k<.6?"#172149":"#141d41"; x.fillRect(q,y,25,12); x.fillStyle="#212e62"; x.fillRect(q,y,25,1); }
 x.fillStyle="#0a1029"; x.fillRect(0,fy-4,w,4); for(let y=fy,k=0;y<h;y+=9,k++){ x.fillStyle=k%2?"#3a2a3c":"#443144"; x.fillRect(0,y,w,8); x.fillStyle="#2a1d2f"; x.fillRect(0,y+8,w,1); for(let q=(k*37)%50;q<w;q+=58)x.fillRect(q,y,1,8); }
 for(const s of [-1,1]){ const cx=w/2+s*w*.4; // heaps of gold in both corners
   for(let i=0;i<240;i++){ const u=(rnd()+rnd()-1), px=cx+u*w*.17, top=(1-Math.abs(u))*22, py=fy+13-rnd()*top; x.fillStyle="#6b4a1f"; x.fillRect(px|0,py|0,5,3); x.fillStyle=g[1+(rnd()*4|0)]; x.fillRect(px|0,py|0,4,2); }
   for(let i=0;i<5;i++){ const px=cx+(rnd()-.5)*w*.2|0, py=fy+3+rnd()*7|0, q=pick([["#c4304a","#ff9aa2"],["#3f74b8","#9fd8f4"],["#5aa84f","#d9f5a2"]]); x.fillStyle="#0a1029"; x.fillRect(px-1,py-1,6,6); x.fillStyle=q[0]; x.fillRect(px,py,4,4); x.fillStyle=q[1]; x.fillRect(px,py,2,2); } }
 return c; }

/* ================= the show ================= */
const bare=it=>it.name.replace(/^(낡은|빛나는|영웅의|전설의) /,""); // the rarity stands next to it anyway
function show(pulls,count){
 if(gachaState)gachaState.stop();
 const ov=$("gachaov"), single=pulls.length===1, best=Math.max(...pulls.map(p=>p.it.rarity));
 for(const p of pulls)p.hid=p.it.rarity>=3&&Math.random()<HIDE[p.it.rarity];
 const sign=Math.max(...pulls.map(p=>p.hid?0:p.it.rarity)); // the brightest light the pouch may show
 const card=(p,i)=>{ const it=p.it, r=it.rarity, rar=RARITIES[r];
   return '<button class="gx-card r'+r+(p.hid?"":" h"+r)+'" data-gi="'+i+'" style="--lc:'+LIGHT[r]+'" aria-label="카드"><span class="gx-in"><span class="gx-back" style="background-image:url('+PX.url("gxback",back(),4)+')"></span><span class="gx-front" style="background-image:url('+PX.url("gxface"+r,face(r),4)+')">'
    +(p.bonus?'<em class="gx-bonus">보너스</em>':"")+'<span class="gx-ic">'+ItemArt.img(it,"")+'</span><span class="gx-stars">'+"★".repeat(r+1)+'</span><b class="gx-rar">'+rar.name+'</b><span class="gx-name">'+esc(single?it.name:bare(it))+'</span><span class="gx-sub">'+(p.sold?(single?"가방 가득 · ":"")+"골드 +"+p.sold:(single?SLOTS[it.slot].name+" · ":"")+"전투력 "+itemPower(it))+"</span></span></span></button>"; };
 ov.innerHTML='<canvas class="gx-cv"></canvas><div class="gx-stage"><div class="gx-cards'+(single?" single":"")+'">'+pulls.map(card).join("")+'</div><div class="gx-foot"></div></div><div class="gx-flash"></div>';
 ov.className="overlay on"; screen="gacha";
 const cv=ov.querySelector(".gx-cv"), cx=cv.getContext("2d"), cards=[...ov.querySelectorAll(".gx-card")], foot=ov.querySelector(".gx-foot"), fl=ov.querySelector(".gx-flash");
 const H=PX.hero(CHARS[sel.char].id), timers=new Set(); let W=0,HH=0,S=1,bg=null,FY=0,raf=0,last=performance.now(),dead=false;
 const later=(f,ms)=>{ const id=setTimeout(()=>{ timers.delete(id); if(!dead)f(); },ms); timers.add(id); };
 const fit=()=>{ const w=ov.clientWidth,h=ov.clientHeight; S=Math.max(2,Math.round(Math.min(w/300,h/185))); W=Math.ceil(w/S); HH=Math.ceil(h/S); cv.width=W; cv.height=HH; FY=Math.round(HH*.7); bg=room(W,HH,FY); cx.imageSmoothingEnabled=false; }; fit();
 const flash=(col,big)=>{ fl.style.background=col||"#fff"; fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go"); if(big)shakeIt(); };
 const shakeIt=()=>{ ov.classList.remove("shake"); void ov.offsetWidth; ov.classList.add("shake"); };
 /* st: what the picture shows. light = rarity colour now leaking out, glow 0..1, open, dim = darkness behind the cards */
 const st={t:0,phase:"run",light:0,glow:0,f:0,hop:0,sq:0,open:false,drop:0,dim:0,rays:0,rayCol:LIGHT[0],pillar:0,parts:[]};
 const coin=(n,v,cols)=>{ for(let i=0;i<n;i++){ const a=-Math.PI/2+(Math.random()-.5)*1.5, q=v*(.5+Math.random()*.7); st.parts.push({x:W/2+(Math.random()-.5)*16,y:mouth(),vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,life:1.3+Math.random(),c:cols?pick(cols):null,s:Math.random()*4}); } };
 const mouth=()=>FY+10-56+st.drop;
 /* ---- the pouch: every shake lets out a stronger light ---- */
 const steps=[[600,0]]; if(sign>=1)steps.push([480,Math.min(2,sign)]); if(sign>=3)steps.push([620,3]); if(sign>=4)steps.push([950,4]);
 const beat=k=>{ if(k>=steps.length){ later(burstOpen,sign>=3?750:420); return; }
   later(()=>{ const lv=steps[k][1]; st.phase="shake"; st.light=lv; st.sq=1; st.hop=1; st.glow=.45+lv*.14; coin(4+lv*5,70+lv*14,lv>=3?[LIGHT[lv],"#ffffff"]:null); AudioSys.play("forgehit"); AudioSys.play(lv>=4?"bigexplode":lv>=3?"legend":lv>=2?"epic":"rare");
     if(lv>=3){ flash(LIGHT[lv],true); st.rays=1; st.rayCol=LIGHT[lv]; } beat(k+1); },steps[k][0]); };
 beat(0); AudioSys.play("summon");
 function burstOpen(){ if(st.open)return; st.open=true; st.phase="open"; st.sq=1; st.light=sign; st.glow=1; st.pillar=1; coin(single?26:60,190); if(sign>=3)coin(40,230,[LIGHT[sign],"#ffffff",LIGHT[sign]]); flash(sign>=3?LIGHT[sign]:"#fff",true); AudioSys.play("reveal"); AudioSys.play("coin");
   const o=ov.getBoundingClientRect(), mx=o.left+W*S/2, my=o.top+mouth()*S;
   cards.forEach((el,i)=>{ const r=el.getBoundingClientRect(); el.style.setProperty("--fx",(mx-r.left-r.width/2)+"px"); el.style.setProperty("--fy",(my-r.top-r.height/2)+"px"); el.style.setProperty("--fr",(i*67%80-40)+"deg"); el.style.animationDelay=(single?120:i*70)+"ms"; el.classList.add("fly"); if(i%2===0)later(()=>AudioSys.play("flip"),single?120:i*70); });
   later(()=>{ st.phase="pick"; ready=true; cards.forEach((el,i)=>{ el.style.setProperty("--bd",(i*.13).toFixed(2)); el.classList.add("pickable"); }); if(!single)foot.innerHTML='<button class="btn sub" id="gachaall">모두 열기</button>'; if(want){ want=false; openAll(); } },(single?700:640)+cards.length*70); }
 /* ---- cards ---- */
 let ready=false,want=false,all=false,opened=0,done=false,cut=null,busy=false; const queue=[];
 const isOpen=el=>el.classList.contains("open")||el.classList.contains("q");
 const turn=(el,p,next)=>{ const r=p.it.rarity; el.classList.remove("charge","pickable"); el.classList.add("open"); AudioSys.play(r>=3?"legend":r>=2?"epic":r>=1?"rare":"flip"); opened++;
   const b=el.getBoundingClientRect(), x=(b.left+b.width/2)/S, y=(b.top+b.height/2)/S; for(let i=0;i<(r>=3?46:r>=2?20:6);i++){ const a=Math.random()*TAU, v=40+Math.random()*(60+r*30); st.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,t:0,life:.6+Math.random()*.5,c:Math.random()<.3?"#ffffff":LIGHT[r],s:0}); }
   if(r>=3){ flash(LIGHT[r],true); if(r>=4)AudioSys.play("bigexplode"); st.rays=1; st.rayCol=LIGHT[r]; later(()=>cutIn(p,next),260); } else { if(r===2)flash("#8f5fe0"); next(); } };
 const pump=()=>{ if(busy||!queue.length){ if(!busy&&opened>=cards.length)later(finish,260); return; } busy=true; const el=queue.shift(), p=pulls[+el.dataset.gi], r=p.it.rarity, next=()=>{ busy=false; pump(); };
   if(r<3){ if(all||r===0){ turn(el,p,()=>{}); later(next,all?75:60); } else { el.classList.add("charge"); AudioSys.play("tick"); later(()=>turn(el,p,next),r===2?420:200); } return; }
   el.classList.add("charge"); el.classList.remove("pickable");
   if(p.hid){ AudioSys.play("tick"); later(()=>{ el.classList.remove("charge"); },280); later(()=>{ el.classList.add("charge","crack"); AudioSys.play("riser"); },780); later(()=>turn(el,p,next),1350); } // no sign at all, then this
   else { AudioSys.play("riser"); later(()=>turn(el,p,next),r>=4?1100:750); } };
 const open=el=>{ if(done||!ready||isOpen(el))return; el.classList.add("q"); queue.push(el); if(!busy)pump(); };
 function openAll(){ if(all)return; all=true; foot.innerHTML=""; cards.filter(el=>!isOpen(el)).sort((a,b)=>pulls[+a.dataset.gi].it.rarity-pulls[+b.dataset.gi].it.rarity).forEach(el=>{ el.classList.add("q"); queue.push(el); }); if(!busy)pump(); }
 function cutIn(p,next){ const r=p.it.rarity, d=document.createElement("div"), t0=performance.now(); d.className="gx-cut c"+r; d.innerHTML='<div class="gx-band">'+ItemArt.img(p.it,"")+'<div><small>'+"★".repeat(r+1)+"</small><b>"+esc(bare(p.it))+"</b><span>"+RARITIES[r].name+"</span></div></div>";
   ov.appendChild(d); cut=d; AudioSys.play("bigkill"); let gone=false; const end=()=>{ if(gone)return; gone=true; d.remove(); cut=null; next(); }; d.onclick=e=>{ e.stopPropagation(); if(performance.now()-t0>500)end(); }; later(end,r>=4?2300:1500); }
 function finish(){ if(done)return; done=true; ready=true; st.phase="end"; st.rays=best>=3?1:0; st.rayCol=LIGHT[best]; st.light=best; if(cut){ cut.remove(); cut=null; } timers.forEach(clearTimeout); timers.clear();
   cards.forEach(el=>{ el.style.animationDelay="0ms"; el.classList.remove("charge","pickable","q"); el.classList.add("fly","open"); }); if(!st.open){ st.open=true; st.sq=1; coin(30,180); }
   const cost=gachaCost(count), poor=meta.ruby<cost; foot.innerHTML='<button class="btn" id="gachaagain"'+(poor?" disabled":"")+">"+(count===10?"10번 더 ":"한 번 더 ")+rubyIcon()+cost+'</button><button class="btn sub" id="gachaok">확인</button><span class="gx-left">'+rubyIcon()+meta.ruby+"</span>"; const t=performance.now();
   $("gachaok").onclick=()=>{ if(performance.now()-t>500)closeGacha(); }; $("gachaagain").onclick=()=>{ if(performance.now()-t>500)doGacha(count); };
   const top=pulls.filter(p=>p.it.rarity>=4)[0]; if(top&&window.Ticker)Ticker.tell(top.it); }
 ov.onclick=e=>{ if(done)return; const el=e.target.closest(".gx-card");
   if(!st.open){ if(st.t<.35)return; timers.forEach(clearTimeout); timers.clear(); burstOpen(); return; } // hurry up
   if(!ready){ want=true; return; }
   if(el&&!isOpen(el)&&!single)open(el); else openAll(); };
 const hurry=()=>{ if(done)return; if(all&&!pulls.some(p=>p.it.rarity>=3))finish(); else ov.onclick({target:ov}); };
 /* ---- picture ---- */
 const draw=now=>{ if(dead||!cv.isConnected)return; const dt=clamp((now-last)/1000,0,.05); last=now; st.t+=dt;  const t=st.t;
   if(Math.ceil(ov.clientWidth/S)!==W||Math.ceil(ov.clientHeight/S)!==HH)fit();
   st.sq=Math.max(0,st.sq-dt*3.4); st.hop=Math.max(0,st.hop-dt*3); st.pillar=Math.max(0,st.pillar-dt*1.1); const goal=st.open?HH*.16:0; st.drop+=(goal-st.drop)*Math.min(1,dt*5); st.dim+=((st.open?.5:st.light>=3?.42:.12)-st.dim)*Math.min(1,dt*5); if(st.phase!=="end")st.rays=Math.max(st.light>=3&&!st.open?.75:0,st.rays-dt*.5);
   cx.globalAlpha=1; cx.drawImage(bg,0,0);
   for(const s of [-1,1]){ const x=Math.round(W/2+s*W*.27), y=Math.round(FY-62), f=Math.floor(t*9+s)%3; cx.fillStyle="#0a1029"; cx.fillRect(x-3,y+6,6,14); cx.fillStyle="#87573a"; cx.fillRect(x-2,y+6,4,13); cx.globalAlpha=.16; cx.fillStyle="#ffb35a"; for(const r of [30,20,11]){ cx.beginPath(); cx.arc(x,y,r+f,0,7); cx.fill(); } cx.globalAlpha=1; for(const [c,w,h] of [["#d9573b",8,11],["#f08f4f",6,8],["#ffe27a",3,5]]){ cx.fillStyle=c; cx.fillRect(x-(w>>1)+(f===1?1:0),y+6-h-(f===2?1:0),w,h); } }
   cx.fillStyle="rgba(5,6,22,"+st.dim+")"; cx.fillRect(0,0,W,HH);
   const px=Math.round(W/2), my=mouth(), L=LIGHT[st.light];
   if(st.rays>0){ cx.save(); cx.translate(px,st.open?HH*.46:my+20); cx.rotate(t*.22); cx.fillStyle=st.rayCol; cx.globalAlpha=.2*st.rays; for(let i=0;i<12;i++){ cx.rotate(TAU/12); cx.beginPath(); cx.moveTo(0,0); cx.lineTo(W,-W*.1); cx.lineTo(W,W*.1); cx.fill(); } cx.restore(); }
   if(st.pillar>0||st.phase==="shake"){ const k=st.open?st.pillar:.35+.12*Math.sin(t*22); for(const [w,a,c] of [[44,.22,L],[28,.4,L],[13,.75,"#ffffff"]]){ cx.globalAlpha=a*k; cx.fillStyle=c; const q=Math.round(w*(st.open?1:.42)*(.6+.4*k)); cx.beginPath(); cx.moveTo(px-q*.5,my+4); cx.lineTo(px+q*.5,my+4); cx.lineTo(px+q*1.5,0); cx.lineTo(px-q*1.5,0); cx.fill(); } cx.globalAlpha=1; }
   if(st.glow>0){ for(const r of [40,27,16]){ cx.globalAlpha=.17*st.glow*(1+.2*Math.sin(t*14)); cx.fillStyle=L; cx.beginPath(); cx.arc(px,my+4,r,0,7); cx.fill(); } cx.globalAlpha=1; }
   const f=st.open?3:st.sq>.6?1:st.sq>.25?2:0, P=pouch(f), jig=st.phase==="shake"&&st.light>=3?Math.round(Math.sin(t*60)*1.4):0, hop=Math.round(Math.sin(Math.min(1,st.hop)*Math.PI)*7), gy=FY+14+Math.round(st.drop);
   cx.fillStyle="rgba(4,5,18,.55)"; cx.fillRect(px-26,gy-3,52,4); cx.fillRect(px-20,gy+1,40,2); cx.drawImage(P,px-(P.width>>1)+jig,gy-P.height-hop+2);
   const run=st.t<.55, hx=Math.round(run?lerp(-20,px-46,st.t/.55):px-46), joy=st.open, fr=run?H.run[Math.floor(st.t*14)%6]:joy?H.idle[0]:H.idle[Math.floor(t*4)%3], hy=gy-(joy?Math.round(Math.abs(Math.sin(t*7))*8):st.hop>.5?3:0);
   cx.fillStyle="rgba(4,5,18,.5)"; cx.fillRect(hx-8,gy-1,16,2); cx.drawImage(fr,hx-(fr.width>>1),hy-fr.height+1);
   if(st.open&&Math.random()<.35)st.parts.push({x:Math.random()*W,y:-4,vx:0,vy:20+Math.random()*30,t:0,life:6,c:st.light>=3&&Math.random()<.6?L:null,s:Math.random()*4});
   for(const q of st.parts){ q.t+=dt; q.x+=q.vx*dt; q.y+=q.vy*dt; if(q.life<5)q.vy+=210*dt; const x=Math.round(q.x), y=Math.round(q.y);
     if(q.c){ cx.fillStyle=q.c; const z=q.t<q.life*.5?2:1; cx.fillRect(x,y,z,z); } else { const w=[4,3,1,3][Math.floor(q.t*10+q.s)%4]; cx.fillStyle="#6b4a1f"; cx.fillRect(x-(w>>1)-1,y-1,w+2,6); cx.fillStyle="#f5d65a"; cx.fillRect(x-(w>>1),y,w,4); cx.fillStyle="#fffbe0"; cx.fillRect(x-(w>>1),y,1,2); } }
   st.parts=st.parts.filter(q=>q.t<q.life&&q.y<HH+8); if(st.parts.length>260)st.parts.splice(0,st.parts.length-260);
   raf=requestAnimationFrame(draw); };
 raf=requestAnimationFrame(draw);
 gachaState={finish,hurry,isDone:()=>done,stop(){ dead=true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.clear(); }};
}
window.showGacha=show; window.pouchUrl=f=>PX.url("pouch"+f,pouch(f),4);
})();
