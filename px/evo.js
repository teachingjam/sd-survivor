/* SD 서바이버 · 진화 무기 이펙트
   1) 진화 무기 전용 도트(투사체 · 불기둥 · 얼음 가시 · 블랙홀 · 구름 …)와 아이콘
   2) Evo: 짧은 이펙트(G.efx)를 나이 먹이고 그리는 곳 + 진화하는 순간의 연출
   겉모습만 다룬다. 피해 · 범위 · 속도는 index.html 의 updateWeapons 에만 있다.
   빨강은 적 공격 전용 색이라 쓰지 않는다. */
(function(){
"use strict";
const PX=window.PX, R=PX.R, OUT=PX.OUT, W="#ffffff", Spr=PX.Spr;
const cvOf=(s,rim)=>PX.toCanvas(rim?s.pad().outline(rim):s);
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const TAU=Math.PI*2;

/* ================= sprites ================= */
/* a swirling disc seen at an angle, with a black hole in the middle */
function holeFrame(w,h,core,r0,r1,tilt,f,n,cold){ const s=new Spr(w,h), cx=w/2, cy=h/2;
 const hot=cold?["#e0f4ff","#8fd0ff","#5a9cff","#7a6aff","#8a4af0","#4a2f9a"]:["#fff8e0","#ffe29a","#ffb86a","#d98ad0","#8a5ad0","#4a2f8a"];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const dx=x+.5-cx, dy=y+.5-cy, d=Math.hypot(dx,dy);
   const u=dx, v=dy/tilt, q=Math.hypot(u,v), a=Math.atan2(v,u), t=(q-r0)/(r1-r0);
   let c=null;
   if(d<=core)c="#05020c"; else if(d<=core+1.3)c=cold?"#7a6aff":"#fff8e0"; else if(d<=core+2.6&&dy<0)c=cold?"#8fd0ff":"#ffcf8a"; // light bent around the hole
   if(t>=0&&t<=1&&(dy>0||d>core+1.3)){ const sw=Math.sin(a*2+q*.42-f/n*TAU), k=t*5+(1-sw)*.8; if(t<.8||sw>.1)c=hot[Math.min(5,Math.max(0,k|0))]; }
   if(c)s.set(x,y,c); }
 return PX.toCanvas(s); }
function flame(h,f){ const s=new Spr(13,h+2), cx=6.5;
 for(let y=0;y<h;y++){ const t=1-(y+.5)/h, w=6.3*Math.pow(1-t,.5)*(.84+.16*Math.sin(t*10+f*1.57+1)), sway=Math.sin(t*5+f*1.57)*2*t;
   for(let x=0;x<13;x++){ const d=Math.abs(x+.5-cx-sway); if(d>w)continue; const q=d/w+t*.55; s.set(x,y+2,q<.26?"#fffbe0":q<.52?"#ffe27a":q<.82?"#ffc03a":q<1.08?"#ff962f":"#e8702a"); } }
 return PX.toCanvas(s); }
function tornado(f){ const s=new Spr(27,31), cx=13.5;
 for(let y=0;y<30;y++){ const t=y/29, w=2.6+Math.pow(1-t,.8)*9.6+(y%5===0?1:0), ox=Math.sin(y*.42+f*1.57)*1.7;
   for(let x=0;x<27;x++){ const u=(x+.5-cx-ox)/w; if(Math.abs(u)>1)continue; const k=Math.sin(u*2.4+y*.95-f*1.57);
     const c=Math.abs(u)>.86?"rgba(224,255,192,.85)":k>.6?"rgba(255,255,255,.95)":k>.1?"rgba(200,240,150,.8)":k>-.5?"rgba(126,190,90,.62)":"rgba(70,120,60,.42)"; if(c)s.set(x,y,c); } }
 return PX.toCanvas(s); }
function flower(c,l){ const s=new Spr(9,9); for(let i=0;i<5;i++){ const a=i/5*TAU-Math.PI/2; s.ball(4.5+Math.cos(a)*2.5,4.5+Math.sin(a)*2.5,1.7,1.7,[c,l],{bias:.5}); } s.rect(4,4,2,2,"#f5d65a"); return cvOf(s,"#3a2440"); }
function starMeteor(f,P){ const s=new Spr(17,17), pts=[]; for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2+f*Math.PI/10, r=i%2?3.8:8; pts.push([8.5+Math.cos(a)*r,8.5+Math.sin(a)*r]); }
 s.poly(pts,(x,y)=>{ const d=Math.hypot(x-8,y-8); return d<2.6?W:d<4.6?P[0]:P[1]; }); return cvOf(s,P[3]); }
const METEOR=[["#ffd6ec","#ff8fc7","#c05a9a","#3a1230"],["#d6f0ff","#7cc7ff","#3f74b8","#10204a"],["#fffbe0","#f5d65a","#d8a83a","#3a2808"],["#f0dcff","#c08cff","#7244a0","#22103a"],["#e0fff4","#7ee8c8","#2a9a80","#08302a"]];
const build={
 sun:()=>each(4,f=>{ const s=new Spr(23,23);
   for(let y=0;y<23;y++)for(let x=0;x<23;x++){ const dx=x+.5-11.5, dy=y+.5-11.5, d=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
     const ray=7+3.9*Math.pow(Math.abs(Math.sin(a*4+f*Math.PI/4)),3)+Math.sin(a*7-f*1.57)*.5; if(d>ray)continue;
     s.set(x,y,d<3.4?W:d<5?"#fff8d0":d<6.3?"#ffe27a":d<7.2?"#ffb83a":(f+x+y)%5?"#f08f4f":"#ffd88a"); }
   return cvOf(s,"#6a2a10"); }),
 flame:()=>[9,15,22].map(h=>each(4,f=>flame(h,f))),
 flask:()=>each(2,f=>{ const s=new Spr(19,21), g="#e8dcff", gd="#b094d8";
   s.rect(6,0,7,2,"#f5d65a"); s.rect(6,0,7,1,"#fffbe0"); s.rect(7,2,5,5,g); s.rect(7,2,1,5,W); s.rect(11,2,1,5,gd);
   s.poly([[7,6],[12,6],[18.6,19.5],[.4,19.5]],(x,y)=>y>=11+((x+f)%4===0?1:0)?(y===11+f?"#ffe8ff":x<6?"#d07cf0":x>13?"#7030a8":"#a850dc"):(x<9?g:gd));
   s.rect(1,19,17,1,"#4a1f78"); s.line(3,16,15,16,"#f5d65a"); s.set(6,9,W); s.set(5,11,W); s.set(5,12,W); s.set(f?10:8,14,"#ffe8ff"); s.set(f?12:11,13+f,"#ffe8ff"); s.set(8,18-f,"#f0c0ff");
   return cvOf(s,"#1c0a30"); }),
 cloud:()=>{ const s=new Spr(31,15), P=["#9a78cc","#b494e0","#d2b8f2","#ecdcff","#ffffff"];
   [[8,9,7,5],[22,9,7.5,5],[15,7,8,6.4],[11,5,5,4],[20,5,4.6,3.8]].forEach(b=>s.ball(...b,P,{bias:.55})); s.rect(4,12,23,2,"#7c58b4"); return cvOf(s,"#4a2f7c"); },
 core:()=>each(8,f=>{ const s=new Spr(21,21); for(let y=0;y<21;y++)for(let x=0;x<21;x++){ const dx=x+.5-10.5, dy=y+.5-10.5, d=Math.hypot(dx,dy), a=Math.atan2(dy,dx), arm=Math.sin(a*2-d*.62+f*Math.PI/4);
   if(d<3.4)s.set(x,y,"#07030f"); else if(d<4.5)s.set(x,y,"#b48cff"); else if(d<9.9&&arm>d*.11-.62)s.set(x,y,arm>.86?"#f0e6ff":arm>.5?"#8fb0ff":d<7.4?"#7a5aff":"#5a36c8"); } return cvOf(s,"#1c0f40"); }),
 ball:()=>each(4,f=>holeFrame(31,23,5,6.5,15,.5,f,4)),
 hole:()=>each(8,f=>holeFrame(75,49,10.5,13,37,.46,f,8)),
 spike:()=>[13,20,28].map((h,i)=>each(3,l=>{ const s=new Spr(19,h+1), o=(l-1)*3; s.shard(4.5,h,4,h*.5,-1.5+o*.5,R.ice); s.shard(14.5,h,4,h*.6,1.5+o*.5,R.ice); s.shard(9.5,h,6+i,h,o,R.ice); return cvOf(s,"#1d3a58"); })),
 rocket:()=>{ const s=new Spr(25,13), N="#22408a";
   s.poly([[0,0],[8,4],[3,5]],"#5fa8e0"); s.poly([[0,13],[8,9],[3,8]],N); s.rect(3,4,15,6,"#f4f3f8"); s.rect(3,4,15,1,W); s.rect(3,8,15,2,"#b8b6c8");
   s.rect(6,4,2,6,"#f5d65a"); s.rect(14,4,2,6,"#f5d65a"); s.poly([[18,3.5],[25,7],[18,10.5]],(x,y)=>y<6?"#9fe8ff":"#3f9ad8"); s.rect(10,5,3,3,N); s.set(10,5,"#9fd8f4"); return cvOf(s,"#0e1430"); },
 tornado:()=>each(4,tornado),
 leaf:()=>["#a8e06a","#f5d65a"].map(c=>{ const s=new Spr(5,4); s.rect(1,0,3,1,c); s.rect(0,1,5,2,c); s.rect(1,3,3,1,"#447a2a"); s.line(0,3,4,0,"#447a2a"); return PX.toCanvas(s); }),
 flower:()=>[["#e86aa0","#ffd6e6"],["#dcdae6","#ffffff"],["#d8a83a","#fff2a8"],["#9a6cc4","#e6c8ff"]].map(c=>flower(...c)),
 note:()=>["#7ee8e0","#f5d65a","#ff9ec4","#c8a0e6"].map((c,i)=>{ const s=new Spr(9,11); s.ball(2.6,8.6,2.2,1.8,[c]); s.rect(4,1,1,8,c); if(i&1){ s.ball(7,8,1.9,1.7,[c]); s.rect(8,1,1,7,c); s.rect(4,1,5,2,c); } else { s.rect(5,1,2,1,c); s.rect(6,2,2,2,c); } return cvOf(s,"#1c1636"); }),
 crystal:()=>each(2,f=>{ const s=new Spr(11,15); s.poly([[5.5,0],[11,5],[5.5,15],[0,5]],(x,y)=>x<5?(y<5?W:"#c6ecf5"):(y<5?"#e6d0ff":"#9fb8f0")); s.line(5,1,5,13,W); s.line(1,5,9,5,f?W:"#ffd6f0"); return cvOf(s,"#3a3a78"); }),
 meteor:()=>METEOR.map(P=>each(2,f=>starMeteor(f,P))),
};
const S={}; const spr=k=>S[k]||(S[k]=build[k]());

/* ================= icons (16x16, gold rim so they read as "evolved") ================= */
const F=R.fire, G4=R.gold, C=R.cyan, P=R.purple, I=R.ice, Gr=R.grass, Wd=R.wood, K=R.crystal, M=R.metal;
const ICON={
 heat(s){ for(let y=0;y<16;y++)for(let x=0;x<16;x++){ const dx=x-7.5, dy=y-7.5, d=Math.hypot(dx,dy), a=Math.atan2(dy,dx); if(d>4.9+3.6*Math.pow(Math.abs(Math.cos(a*4)),2.2))continue; s.set(x,y,d<2.2?W:d<3.6?"#fff2a8":d<5?"#f5d65a":d<6.4?"#ffa83a":"#f08f4f"); } },
 acid(s){ s.ball(5,5,4,3.4,["#5c4294","#8c68c0","#bc9ae2","#ecd8ff"],{bias:.3}); s.ball(11,5,4.4,3.6,["#5c4294","#8c68c0","#bc9ae2","#ecd8ff"],{bias:.3}); s.ball(8,3.6,3.8,3.4,["#8c68c0","#bc9ae2","#ecd8ff"],{bias:.3});
   [[2,10],[7,12],[12,10]].forEach(([x,y])=>{ s.rect(x,y,2,4,"#d07cf0"); s.set(x,y,"#f0d0ff"); }); s.rect(4,9,1,2,"#93e05a"); s.rect(10,9,1,2,"#93e05a"); },
 orbit(s){ for(let y=0;y<16;y++)for(let x=0;x<16;x++){ const d=Math.hypot(x-7.5,y-7.5); if(d>6&&d<7.4&&Math.sin(Math.atan2(y-7.5,x-7.5)*3)>-.5)s.set(x,y,K[4]); }
   s.ball(8,8,4,4,[P[2],P[3],P[4]],{bias:.2}); s.ball(8,8,2.4,2.4,["#05020c"]); [[8,1.8],[13.4,11],[2.6,11]].forEach(([x,y])=>{ s.ball(x,y,2.2,2.2,[P[5]]); s.rect(Math.floor(x)-1,Math.floor(y)-1,2,2,"#1a0c34"); }); },
 prism(s){ ["#ff8fa0","#ffb86a","#fff2a8","#93e05a","#7cc7ff","#8a7aff","#c08cff"].forEach((c,i)=>{ for(let x=0;x<16;x++)s.set(x,Math.round(14-x*.62)-i+1,c); }); s.poly([[8,2],[12,7],[8,14],[4,7]],(x,y)=>x<8?W:I[4]); s.line(4,7,11,7,I[2]); },
 arc(s){ s.ball(5,4,4.4,3.2,[M[2],M[3],M[4]],{bias:.3}); s.ball(11,4,4.4,3.2,[M[2],M[3],M[4]],{bias:.3}); s.poly([[9,5],[4,11],[7.4,11],[5,16],[12.6,9.4],[9,9.4],[12,5]],(x,y)=>x<7?"#fffbe0":G4[3]); s.line(2,8,1,12,G4[4]); s.line(14,8,15,12,G4[4]); },
 frost(s){ for(let i=0;i<6;i++){ const a=i*Math.PI/3-Math.PI/2, n=a+Math.PI/2, q=(r,w)=>[8+Math.cos(a)*r+Math.cos(n)*w,8+Math.sin(a)*r+Math.sin(n)*w]; s.poly([q(8,0),q(4.6,1.9),q(1,0),q(4.6,-1.9)],i%2?I[4]:I[5]); }
   for(let i=0;i<6;i++){ const a=i*Math.PI/3; s.set(7.5+Math.cos(a)*5,7.5+Math.sin(a)*5,K[3]); } s.rect(6,6,4,4,K[3]); s.rect(7,7,2,2,W); },
 gravity(s){ for(let y=0;y<16;y++)for(let x=0;x<16;x++){ const dx=x-7.5, dy=y-7.5, v=dy/.42+dx*.2, q=Math.hypot(dx,v), d=Math.hypot(dx,dy); if(d<4)s.set(x,y,"#05020c"); else if(d<5)s.set(x,y,"#fff2d0"); if(q>5&&q<8.2&&(dy>0||d>5))s.set(x,y,q<6.2?"#fff2d0":q<7.2?"#ffb86a":P[4]); } },
 sonic(s){ [8,15,11,5].forEach((h,i)=>{ for(let y=0;y<h;y++)s.rect(i*4,15-y,3,1,y%4===3?"#1c1636":y>11?"#ff9ec4":y>7?G4[3]:y>3?C[4]:C[3]); s.rect(i*4,16-h,1,1,W); }); },
 missile(s){ s.rect(6,0,5,4,M[5]); s.rect(6,3,5,1,M[3]); s.rect(0,0,5,3,K[3]); s.rect(12,0,4,3,K[3]); s.line(2,0,2,2,K[1]); s.line(14,0,14,2,K[1]); s.rect(6,4,5,10,"#7cd4ff"); s.rect(7,4,3,11,W); s.rect(3,13,11,2,"#7cd4ff"); s.rect(5,14,7,2,W); },
 blade(s){ [[0,16,1],[1,14,0],[2,13,2],[4,10,0],[6,9,2],[8,7,0],[10,6,1],[12,4,0],[14,3,2]].forEach(([y,w,c])=>{ const x=Math.round(8-w/2+Math.sin(y*.5)); s.rect(x,y,w,c===0?2:1,[Gr[5],W,"#a8e06a"][c]); s.rect(x,y,1,1,W); s.rect(x+w-1,y+1,1,1,Gr[3]); }); },
 whip(s){ s.poly([[6,9],[10,9],[11,16],[5,16]],(x)=>x<8?Wd[4]:Wd[2]); s.line(3,15,6,12,Wd[3]); s.line(13,15,10,12,Wd[2]); s.ball(8,5.6,7.4,5.4,[Gr[2],Gr[3],Gr[4],Gr[5]],{bias:.3}); [[4,5],[8,3],[11,6],[6,8],[12,3]].forEach(([x,y])=>{ s.rect(x,y,2,2,G4[3]); s.set(x,y,G4[5]); }); },
 meteor(s){ [["#c05a9a",0],["#ff8fc7",2],["#ffd6ec",4]].forEach(([c,o])=>{ s.line(o,0,9+o/2,9,c); s.line(0,o,9,9+o/2,c); }); s.line(9,0,14,5,"#7cc7ff"); s.line(10,0,14,4,"#d6f0ff"); s.rect(13,4,3,3,"#d6f0ff"); s.line(0,9,4,13,"#7ee8c8"); s.rect(3,12,3,3,"#e0fff4");
   const pts=[]; for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2, q=i%2?2.7:5.8; pts.push([10.5+Math.cos(a)*q,10.7+Math.sin(a)*q]); } s.poly(pts,(x,y)=>Math.hypot(x-10,y-10)<2.2?W:"#ffe27a"); },
};
const iconCache={}, icon0=PX.icon;
PX.icon=n=>{ const k=/_evo$/.test(n)&&n.slice(0,-4); if(!k||!ICON[k])return icon0(n);
 if(!iconCache[n]){ const s=new Spr(16,16); ICON[k](s); iconCache[n]=PX.toCanvas(s.pad().outline(OUT).pad().outline("#f5d65a")); } return iconCache[n]; };
PX.iconUrl=n=>{ const c=PX.icon(n); return c?PX.url("icon:"+n,c,4):null; };

/* ================= drawing helpers (world coordinates, drawn on the pixel layers) ================= */
const RAINBOW=["#ff8fa0","#ffb86a","#fff2a8","#93e05a","#7cc7ff","#8a7aff","#c08cff"];
const snap=v=>Math.round(v/PXS)*PXS;
const dot=(c,x,y,s)=>c.fillRect(snap(x)-(s>3?3:0),snap(y)-(s>3?3:0),s,s);
/* a jagged line whose shape only changes a few times a second, so it crackles without strobing */
function jag(x0,y0,x1,y1,n,amp,seed){ const r=PX.rng(seed), p=[[x0,y0]], dx=x1-x0, dy=y1-y0, l=Math.hypot(dx,dy)||1;
 for(let i=1;i<n;i++){ const t=i/n, o=(r()-.5)*2*amp; p.push([x0+dx*t-dy/l*o,y0+dy*t+dx/l*o]); } p.push([x1,y1]); return p; }
function poly(c,p){ c.beginPath(); p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke(); }
const ease=k=>1-Math.pow(1-Math.max(0,Math.min(1,k)),3);

/* things that float in the air turn see-through over the hero, so players never lose sight of themselves */
const clear=(x,y,r)=>{ const p=G.player, d=Math.hypot(x-p.x,y-(p.y-6)); return d>r+50?1:Math.max(.12,(d-r*.4)/(r*.6+50)); };

const Evo=window.Evo={
 spr, METEOR, reveal:null,
 /* few details when the device is struggling or the screen is already full */
 get lite(){ return quality.lite||(G&&G.efx&&G.efx.length>48); },
 add(k,x,y,r,ttl,o){ const L=G.efx||(G.efx=[]); if(L.length>130)return; L.push(Object.assign({k,x,y,r,ttl,t:-((o&&o.delay)||0),s:Math.random()*1e5|0},o)); },
 update(dt){ const L=G.efx; if(L&&L.length){ for(const e of L)e.t+=dt; G.efx=L.filter(e=>e.t<e.ttl); }
   for(const z of G.zones)if(z.evo&&z.gravity&&!z.boomed&&z.ttl-z.t<.07){ z.boomed=true; this.add("collapse",z.x,z.y,z.r,.5); shake(5); // the hole folds into a point and bursts
     for(let i=0;i<22;i++){ const a=rand(0,TAU), v=rand(160,460); G.particles.push({x:z.x,y:z.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6,t:0,ttl:rand(.3,.6),color:pick(["#fff8e0","#ffcf8a","#c08cff"]),size:rand(3,6),grav:0}); } } },

 /* ---- called when an evolved weapon fires or lands ---- */
 blast(pr){ // evolved fireball / rocket explodes
   const r=pr.aoe;
   if(pr.kind==="heat"){ this.add("sun",pr.x,pr.y,r,.5); const n=this.lite?5:8;
     for(let i=0;i<n;i++){ const a=i/n*TAU+Math.random()*.5, q=r*(i%2?.78:.46); this.add("flame",pr.x+Math.cos(a)*q,pr.y+Math.sin(a)*q*.8,r,.42,{delay:.02+i%2*.07}); }
     this.add("flame",pr.x,pr.y+8,r,.46,{big:1}); }
   else { this.add("laser",pr.x,pr.y,r,.5); for(let i=0;i<14;i++)G.particles.push({x:pr.x+rand(-r,r)*.4,y:pr.y+rand(-8,8),vx:rand(-90,90),vy:rand(-420,-160),t:0,ttl:rand(.35,.7),color:pick(["#ffffff","#9fe8ff","#5fa8e0"]),size:rand(3,6),grav:0}); } },
 storm(pts){ for(let i=1;i<pts.length;i++){ const d=(i-1)*.03; this.add("bolt",pts[i].x,pts[i].y,30,.32,{delay:d}); this.add("zap",pts[i].x,pts[i].y,36,.7,{delay:d}); } },
 crystals(pts){ for(let i=1;i<pts.length;i++)this.add("crystal",pts[i].x,pts[i].y,20,.45); },
 freeze(x,y,r){ this.add("snow",x,y,r,1.15); const lite=this.lite;
   [.34,.62,.9].forEach((q,k)=>{ const n=(lite?[5,8,10]:[7,12,17])[k]; for(let i=0;i<n;i++){ const a=(i+k*.5)/n*TAU+Math.random()*.16; this.add("spike",x+Math.cos(a)*r*q,y+Math.sin(a)*r*q,20,.8,{delay:r*q/620,lean:Math.cos(a)>.4?2:Math.cos(a)<-.4?0:1,size:k}); } }); },
 notes(x,y,r){ const n=this.lite?3:6; for(let i=0;i<n;i++){ const a=i/n*TAU+Math.random(); this.add("note",x,y,r,.75,{a,c:i%4}); } },
 bloom(x,y,ang,arc,range){ const n=this.lite?4:8; for(let i=0;i<n;i++){ const k=(i+.5)/n, a=ang-arc/2+arc*k, q=range*(i%2?.86:.56); this.add("flower",x+Math.cos(a)*q,y+Math.sin(a)*q,9,.95,{delay:.24*k,c:i%4}); } },
 impact(z){ const P2=METEOR[z.hue||0]; this.add("star",z.x,z.y,z.r,.42,{hue:z.hue||0}); this.add("dust",z.x,z.y,z.r,1.1,{hue:z.hue||0}); burst(z.x,z.y,26,P2[1],380,5.5); burst(z.x,z.y,12,P2[0],260,6); },

 /* ---- under the monsters ---- */
 ground(c){ for(const e of G.efx||[]){ if(e.t<0)continue; const k=e.t/e.ttl, a=1-k;
   if(e.k==="sun"){ drawGlow(c,"#ffb03a",e.x,e.y,e.r*1.15,a); }
   else if(e.k==="laser"){ drawGlow(c,"#5fc8ff",e.x,e.y,e.r*1.1,a); }
   else if(e.k==="zap"){ c.save(); c.globalAlpha=Math.min(.9,a*1.6); c.lineCap="round"; const st=Math.floor(e.t*9); drawGlow(c,"#b48cff",e.x,e.y+10,e.r*1.3,.6);
     for(let i=0;i<4;i++){ const an=i/4*TAU+e.s%6+st*.7, r=e.r*(.6+.5*((e.s>>i)%3)/2); c.strokeStyle=i%2?"#fff2a8":"#d6c0ff"; c.lineWidth=3; poly(c,jag(e.x,e.y+10,e.x+Math.cos(an)*r,e.y+10+Math.sin(an)*r*.6,4,9,e.s+i*7+st)); } c.restore(); }
   else if(e.k==="snow"){ const g=ease(e.t/.4), r=e.r*g; c.save(); c.globalAlpha=Math.min(1,a*1.5)*.75; c.lineCap="round";
     for(let pass=0;pass<2;pass++){ c.strokeStyle=pass?"#f4fdff":"#8fcbe0"; c.lineWidth=pass?3:9;
       for(let i=0;i<6;i++){ const an=i*Math.PI/3+.52, cx=Math.cos(an), sy=Math.sin(an); c.beginPath(); c.moveTo(e.x+cx*20,e.y+sy*20); c.lineTo(e.x+cx*r*.94,e.y+sy*r*.94);
         for(const [q,l] of [[.32,.17],[.54,.2],[.76,.14]])for(const s of [-1,1]){ const b=an+s*.96; c.moveTo(e.x+cx*r*q,e.y+sy*r*q); c.lineTo(e.x+cx*r*q+Math.cos(b)*r*l,e.y+sy*r*q+Math.sin(b)*r*l); } c.stroke(); } }
     c.restore(); }
   else if(e.k==="dust"){ const P2=METEOR[e.hue], n=this.lite?14:30; c.save(); drawGlow(c,P2[1],e.x,e.y,e.r,a*.5);
     for(let i=0;i<n;i++){ const an=i*2.4+e.s, q=Math.sqrt((i+.5)/n)*e.r*(.6+.4*ease(k*2)), tw=Math.sin(e.t*9+i*1.9); c.globalAlpha=a*(.55+.45*tw); c.fillStyle=i%3?P2[i%2]:"#ffffff"; dot(c,e.x+Math.cos(an+k*.6)*q,e.y+Math.sin(an+k*.6)*q,i%5?3:6); } c.restore(); }
   else if(e.k==="flower"){ const f=spr("flower")[e.c], s=e.t<.1?.5:1; blitPx(c,f,e.x,e.y+f.height*PXS*s/2,false,Math.min(1,a*2.2),s); }
 } },
 /* ---- sorted together with monsters and props, so they stand on the floor ---- */
 sorted(L){ for(const e of G.efx||[]){ if(e.t<0||(e.k!=="flame"&&e.k!=="spike"))continue; const k=e.t/e.ttl;
   L.push({y:e.y,fx:()=>{
     if(e.k==="flame"){ const size=k<.18||k>.82?0:k<.32||k>.64?1:2, fr=spr("flame")[size][Math.floor(e.t*18+e.s)%4]; blitPx(ctx,fr,e.x,e.y+6,false,k>.8?.75:1,e.big?2:1); }
     else { const fr=spr("spike")[Math.min(e.size,k<.07?0:2)][e.lean], rise=k<.1?.45:k>.82?.6:1; // pushes out of the floor, then crumbles
       const h=Math.max(3,Math.round(fr.height*rise)), x=snap(e.x-fr.width*PXS/2), y=snap(e.y)-h*PXS, g=ctx.globalAlpha; ctx.globalAlpha=k>.75?(1-k)*4:1; if(ctx.isGL)ctx.drawImage(fr,0,0,fr.width,h,x,y,fr.width*PXS,h*PXS); else { const en=atl(fr); ctx.drawImage(en.cv,en.x,en.y,fr.width,h,x,y,fr.width*PXS,h*PXS); } ctx.globalAlpha=g; } }}); } },
 /* ---- over the monsters, on the pixel layer ---- */
 over(c,top){ for(const e of G.efx||[]){ if(e.t<0)continue; const k=e.t/e.ttl, a=1-k;
   if(e.k==="sun"){ drawGlow(c,"#ffd88a",e.x,e.y,e.r*.75*(1-k*.4),a*a*.9); }
   else if(e.k==="bolt"){ c.save(); c.lineCap="round"; c.lineJoin="round"; const p=jag(e.x+(e.s%120-60),Math.min(top,e.y-260),e.x,e.y,11,24,e.s+Math.floor(e.t*11)), w=Math.max(.35,a);
     c.globalAlpha=Math.min(1,a*2); for(const [col,lw] of [["rgba(150,100,255,.45)",24],["#f5d65a",10],["#ffffff",4]]){ c.strokeStyle=col; c.lineWidth=lw*w; poly(c,p); }
     const m=p[6]; c.strokeStyle="#fff2a8"; c.lineWidth=3; poly(c,jag(m[0],m[1],m[0]+(e.s&1?60:-60),m[1]+70,4,12,e.s+3)); drawGlow(c,"#fff2a8",e.x,e.y,50,a); c.restore(); }
   else if(e.k==="laser"){ const w=e.r*.62*Math.pow(a,.7)*(k<.08?.5:1), y0=top-20, h=e.y-y0; c.save();
     for(const [col,q,al] of [["#3f9ad8",1,.38],["#8fdcff",.66,.65],["#ffffff",.34,1]]){ c.globalAlpha=al*Math.min(1,a*2.4); c.fillStyle=col; const ww=Math.max(3,snap(w*q*2)); c.fillRect(snap(e.x-ww/2),y0,ww,h); c.beginPath(); c.ellipse(e.x,e.y,ww*.75,ww*.34,0,0,7); c.fill(); }
     c.globalAlpha=a; c.fillStyle="#dff6ff"; for(let i=0;i<12;i++){ const yy=e.y-((i*83+e.t*-900)%h+h)%h; c.fillRect(snap(e.x+Math.sin(i*2.1)*w*.8),yy,3,24); } c.restore(); }
   else if(e.k==="star"){ const P2=METEOR[e.hue], g=ease(k*1.8); c.save(); c.translate(e.x,e.y); c.globalAlpha=Math.min(1,a*1.7);
     for(const [col,q] of [[P2[1],1],[P2[0],.66],["#ffffff",.34]]){ const R1=e.r*1.05*q*g, r2=R1*.26*(1-k*.6); c.fillStyle=col; c.beginPath(); for(let i=0;i<16;i++){ const an=i*Math.PI/8-Math.PI/2, r=i%2?r2:i%4?R1*.55:R1; c.lineTo(Math.cos(an)*r,Math.sin(an)*r); } c.closePath(); c.fill(); } c.restore(); }
   else if(e.k==="collapse"){ c.save(); const g=ease(k*1.5), w=e.r*1.5*g, h=Math.max(3,14*a); c.globalAlpha=Math.min(1,a*1.5); drawGlow(c,"#ffcf8a",e.x,e.y,e.r*(.5+.7*g),a); drawGlow(c,"#b48cff",e.x,e.y,e.r*1.3*g,a*.8);
     c.fillStyle="#fff8e0"; c.beginPath(); c.ellipse(e.x,e.y,w,h*.5,0,0,7); c.fill(); c.beginPath(); c.ellipse(e.x,e.y,h*.5,w*.4,0,0,7); c.fill(); c.restore(); }
 }
 for(const z of G.zones)if(z.evo&&z.gravity){ const last=z.ttl-z.t, m=Math.min(1,z.t/.3)*(last<.4?Math.max(.1,last/.4):1), f=spr("ball")[Math.floor(G.time*16)%4], s=2*m, w=f.width*PXS*s, h=f.height*PXS*s, y=z.y-58+Math.sin(G.time*4)*5; // the hole itself hangs above the crowd
   const g=c.globalAlpha; c.globalAlpha=clear(z.x,y,70); drawGlow(c,"#b48cff",z.x,y,110*m,.8); dImg(c,f,z.x-w/2,y-h/2,w,h); c.globalAlpha=g; }
 this.orbitTrail(c); },
 /* ---- in the air, full resolution ---- */
 air(c){ for(const e of G.efx||[]){ if(e.t<0)continue; const k=e.t/e.ttl, a=1-k;
   if(e.k==="crystal"){ const f=spr("crystal")[Math.floor(e.t*14)%2]; if(k<.62){ drawGlow(c,"#ffd6f0",e.x,e.y,44,.8); blitPx(c,f,e.x,e.y+f.height*PXS/2); }
     else { const d=(k-.62)*110; c.save(); c.globalAlpha=a*2.4; RAINBOW.forEach((col,i)=>{ const an=i/7*TAU+.3; c.fillStyle=col; dot(c,e.x+Math.cos(an)*d,e.y+Math.sin(an)*d,6); }); c.restore(); } }
   else if(e.k==="note"){ const f=spr("note")[e.c], q=e.r*(.2+.85*ease(k)); blitPx(c,f,e.x+Math.cos(e.a)*q,e.y+Math.sin(e.a)*q-20-Math.abs(Math.sin(e.t*9))*14,false,Math.min(1,a*2)); }
 } },

 /* ---- one drawing per weapon ---- */
 proj(c,pr,t){ // returns true when it drew the projectile
   if(pr.kind==="heat"){ const f=spr("sun")[Math.floor(t*12+pr.ttl*9)%4]; drawGlow(c,"#ffb03a",pr.x,pr.y,58,1); blitPx(c,f,pr.x,pr.y+f.height*PXS/2); return true; }
   if(pr.kind==="missile"){ const f=spr("rocket"), ang=Math.round(Math.atan2(pr.vy,pr.vx)/(Math.PI/8))*(Math.PI/8), w=f.width*PXS, h=f.height*PXS; drawGlow(c,"#7cd4ff",pr.x,pr.y,66,.9);
     c.save(); c.translate(snap(pr.x),snap(pr.y)); c.rotate(ang); dImg(c,f,-w/2,-h/2,w,h); const l=(8+Math.floor(t*30)%4*2)*PXS, x=-w/2+6;
     c.fillStyle="#3f74b8"; c.fillRect(x-l,-6,l,12); c.fillStyle="#7cd4ff"; c.fillRect(x-l*.75,-4.5,l*.75,9); c.fillStyle="#fff"; c.fillRect(x-l*.45,-1.5,l*.45,3); c.restore(); return true; }
   if(pr.kind==="gravity"){ const f=spr("ball")[Math.floor(t*14)%4]; drawGlow(c,"#b48cff",pr.x,pr.y,100,1); blitPx(c,f,pr.x,pr.y+f.height*PXS/2); return true; }
   if(pr.kind==="blade"){ const f=spr("tornado")[Math.floor(t*16+pr.spin*.1)%4], big=pr.r>38?2:1, h=f.height*PXS*big; drawGlow(c,"#d9f5a2",pr.x,pr.y,pr.r*1.7,.5); pxShadow(c,pr.x,pr.y+h*.45,12*big,.3);
     for(let i=0;i<6;i++){ const an=t*9+i*1.05+pr.ttl, back=Math.sin(an)<0; if(back)this.leaf(c,pr,an,i,h); } blitPx(c,f,pr.x,pr.y+h*.48,false,.92,big); for(let i=0;i<6;i++){ const an=t*9+i*1.05+pr.ttl; if(Math.sin(an)>=0)this.leaf(c,pr,an,i,h); } return true; }
   return false; },
 rains(c,t){ const L=G.zones.filter(z=>z.acid&&z.evo&&!(z.delay>0)); L.forEach((z,i)=>this.rain(c,z,t,i>=L.length-5)); }, // at most five clouds in the sky
 /* the hero once more, over our own effects */
 hero(c){ const p=G.player; let any=false; for(const id in G.weapons)if(G.weapons[id].evo)any=true;
   if(!any||G.dying||(p.iframe>0&&p.dashT<=0&&Math.floor(performance.now()/70)%2===0))return; const g=c.globalAlpha; c.globalAlpha=.8; drawHero(c,G.ch,p.x,p.y,1.06,p.face,p.moving,p.hurtFlash>0,p); c.globalAlpha=g; },
 leaf(c,pr,an,i,h){ const y=(i/6-.5)*h*.8, w=pr.r*(1.25-(i/6)*.75), f=spr("leaf")[i&1]; blitPx(c,f,pr.x+Math.cos(an)*w,pr.y+y+Math.sin(an)*w*.3); },
 flask(c,z,k,t){ const x=lerp(z.sx,z.x,k), y=lerp(z.sy,z.y,k)-Math.sin(k*Math.PI)*(120+Math.hypot(z.x-z.sx,z.y-z.sy)*.18), f=spr("flask")[Math.floor(t*8)%2]; drawGlow(c,"#c08cff",x,y,54,.9);
   c.save(); c.translate(snap(x),snap(y)); c.rotate(Math.round(k*11)*(Math.PI/4)*(z.x<z.sx?-1:1)); dImg(c,f,-f.width*PXS/2,-f.height*PXS/2,f.width*PXS,f.height*PXS); c.restore(); },
 rain(c,z,t,cloud){ // violet cloud over the pool, raining for as long as the pool lasts
   const f=spr("cloud"), fade=Math.min(1,z.t/.25,(z.ttl-z.t)/.4), cy=z.y-z.r*.72-64, n=this.lite||!cloud?7:14, p=G.player; if(fade<=0)return;
   c.save(); c.globalAlpha=fade*.9;
   for(let i=0;i<n;i++){ const q=(t*2.1+i*.618)%1, ox=Math.sin(i*12.9+z.x)*z.r*.72, oy=Math.cos(i*7.7)*z.r*.5, x=z.x+ox*(.45+.55*q), yE=z.y+oy, y=cy+8+(yE-cy-8)*q; if(Math.abs(x-p.x)<42&&Math.abs(y-p.y+8)<60)continue;
     if(q<.92){ c.fillStyle=i%3?"#b45ae6":"#f5d65a"; c.fillRect(snap(x)-3,snap(y)-21,6,15); c.fillStyle=i%3?"#f0d0ff":"#fffbe0"; c.fillRect(snap(x)-3,snap(y)-9,6,9); } else { c.fillStyle="#f0d0ff"; dot(c,x-6,yE-3,3); dot(c,x+6,yE-3,3); dot(c,x,yE-9,3); } }
   c.restore(); if(!cloud)return; const cx=z.x+Math.sin(t*1.4+z.x)*6; blitPx(c,f,cx,cy+18,false,fade*.8*clear(cx,cy,40)); },
 meteor(c,z,k,t){ const P2=METEOR[z.hue||0], mx=z.x-250*(1-k), my=z.y-400*(1-k), f=spr("meteor")[z.hue||0][Math.floor(t*10)%2], n=this.lite?12:20; drawGlow(c,P2[1],mx,my,76,1);
   for(let i=n;i>=1;i--){ const s=Math.max(1,Math.round((n+1-i)/5))*6, w=Math.sin(i*1.7+t*24)*i*.5; c.globalAlpha=1-i/(n+3); c.fillStyle=i%6===0?"#ffffff":P2[Math.min(2,Math.floor(i/(n/3)))]; c.fillRect(snap(mx-i*8.6+w)-s/2,snap(my-i*13.8-w)-s/2,s,s); }
   c.globalAlpha=1; blitPx(c,f,mx,my+f.height*PXS/2); },
 hole(c,z,t){ const last=z.ttl-z.t, k=Math.min(1,z.t/.25)*(last<.4?Math.max(.06,last/.4):1), r=z.r; c.save();
   c.globalAlpha=.75*Math.min(1,z.t/.2); drawGlow(c,"#5a2fb0",z.x,z.y,r*1.1,1); drawGlow(c,"#2a1060",z.x,z.y,r*.8,1);
   const n=this.lite?16:34; for(let i=0;i<n;i++){ const q=1-((t*.6+i*.29)%1), an=i*2.4+(1-q)*6+t*1.4, d=r*q; c.globalAlpha=Math.min(1,1.15-q); c.fillStyle=i%4===0?"#b4a090":i%3?"#ffcf8a":"#e6d0ff"; const s=i%4===0?9:q>.6?3:6; c.fillRect(snap(z.x+Math.cos(an)*d)-s/2,snap(z.y+Math.sin(an)*d*.7)-s/2,s,s); } // rocks and light falling in
   c.globalAlpha=1; const f=spr("hole")[Math.floor(t*14)%8], m=Math.max(1,Math.min(1.7,r/130))*k, w=f.width*PXS*m, h=f.height*PXS*m; dImg(c,f,z.x-w/2,z.y-h/2,w,h); c.restore(); },
 orbitTrail(c){ const L=G.orbitOrbs, w=G.weapons&&G.weapons.orbit; if(!w||!w.evo||!L||!L.length||G.dying)return; const p=G.player, n=L.length, len=Math.min(.95,TAU/n*.62), seg=this.lite?5:9;
   c.save(); c.lineCap="round"; for(const o of L){ const a0=Math.atan2(o.y-p.y,o.x-p.x), r=Math.hypot(o.x-p.x,o.y-p.y); // comet tail along the path
     for(let i=seg;i>=1;i--){ const q=i/seg, a=a0-len*q, s=Math.max(3,(1-q)*24); c.globalAlpha=(1-q)*.8+.1; c.fillStyle=q<.3?"#f0dcff":q<.6?"#b48cff":"#6a4ad0"; c.beginPath(); c.arc(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,s/2,0,7); c.fill(); } }
   const st=Math.floor(G.time*9), i=st%n; if(n>1&&st%3){ const a=L[i], b=L[(i+1)%n]; c.globalAlpha=.9; for(const [col,lw] of [["#8a6aff",6],["#f4ecff",2.4]]){ c.strokeStyle=col; c.lineWidth=lw; poly(c,jag(a.x,a.y,b.x,b.y,6,13,st)); } }
   c.restore(); },
 orb(c,o,t){ const f=spr("core")[Math.floor(t*18)%8]; drawGlow(c,"#8a5aff",o.x,o.y,54,.95); blitPx(c,f,o.x,o.y+f.height*PXS/2); },
 beam(c,bm,a){ const w=36*Math.pow(a,.6)+4, h=w/7; c.save(); c.globalAlpha=Math.min(1,a*1.8);
   for(let j=1;j<bm.pts.length;j++){ const p=bm.pts[j-1], q=bm.pts[j], L=Math.hypot(q.x-p.x,q.y-p.y); c.save(); c.translate(p.x,p.y); c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
     RAINBOW.forEach((col,i)=>{ c.fillStyle=col; c.fillRect(0,-w/2+i*h,L,h+1); }); c.globalAlpha*=.85; c.fillStyle="#ffffff"; c.fillRect(0,-w*.11,L,w*.22); c.restore(); }
   c.restore(); },
 arcBeam(c,bm,a){ c.save(); c.lineCap="round"; c.lineJoin="round"; c.globalAlpha=Math.min(1,a*1.6); const s=Math.floor(bm.t*14);
   for(const [col,w] of [["rgba(150,100,255,.5)",15],["#f5d65a",6],["#ffffff",2.4]]){ c.strokeStyle=col; c.lineWidth=w; for(let j=1;j<bm.pts.length;j++){ const p=bm.pts[j-1], q=bm.pts[j]; poly(c,jag(p.x,p.y,q.x,q.y,6,20,s*31+j*7+1)); } } c.restore(); },
 bars(c,nv,a,t){ const n=this.lite?24:40, g=Math.min(1,a*2.2); if(nv.r<14)return; c.save(); c.translate(nv.x,nv.y); const col=["#3ac0c0","#7ee8e0","#d0fff6","#f5d65a","#ff9ec4"];
   for(let i=0;i<n;i++){ c.save(); c.rotate(i/n*TAU); const m=1+Math.round((1.6+1.6*Math.sin(i*2.3+t*16)+(i%4===0?1:0))*Math.min(1,nv.r/90)), w=Math.max(6,Math.min(14,nv.r*TAU/n*.5)); for(let j=0;j<m;j++){ c.globalAlpha=g; c.fillStyle=col[Math.min(4,j)]; c.fillRect(nv.r-24+j*13,-w/2,9,w); } c.restore(); }
   c.restore(); },
 whip(c,sl){ const k=sl.t/sl.ttl, a=1-k, p=ease(k*1.15), sw=-sl.arc/2+sl.arc*Math.min(1,p), fade=Math.min(1,a*2.4); c.save(); c.translate(sl.x,sl.y); c.rotate(sl.ang); c.lineCap="round"; c.lineJoin="round";
   for(let i=0;i<16;i++){ const a1=sw-i*.085, a0=Math.max(-sl.arc/2,a1-.09); if(a1<=-sl.arc/2)break; c.globalAlpha=fade*.5*Math.pow(1-i/16,1.4); c.fillStyle=i<4?"#fff2a8":i<9?"#f5d65a":"#93d36a"; c.beginPath(); c.arc(0,0,sl.range*(1-i*.006),a0,a1); c.arc(0,0,sl.range*(.42+i*.032),a1,a0,true); c.closePath(); c.fill(); } // sweep of light behind the vine
   const pts=[]; for(let i=0;i<=14;i++){ const q=i/14, an=sw-.62*Math.sin(q*Math.PI)*(1-k*.6)+Math.sin(q*9)*.035, d=14+(sl.range-14)*q; pts.push([Math.cos(an)*d,Math.sin(an)*d]); }
   c.globalAlpha=fade; for(const [col,w] of [["#3a2420",1.3],["#a8782a",1],["#f5d65a",.55],["#fffbe0",.18]]){ c.strokeStyle=col; for(let i=1;i<pts.length;i++){ c.lineWidth=Math.max(2,w*(24-i*1.15)); c.beginPath(); c.moveTo(...pts[i-1]); c.lineTo(...pts[i]); c.stroke(); } }
   pts.forEach(([x,y],i)=>{ if(i<3||i%2)return; const f=i%4?spr("leaf")[0]:spr("flower")[(i>>2)%4], s=i%4?2:1; dImg(c,f,x-f.width*PXS*s/2,y-f.height*PXS*s/2+(i%4?-16:0),f.width*PXS*s,f.height*PXS*s); }); c.restore(); },

 /* ================= the moment of evolution =================
    The run waits while the old icon floats up, glows and turns into the new one. */
 LEN:1.75,
 play(ids,next){ if(!ids.length){ next(); return; } joyRelease(); G.keys={}; screen="evolve"; document.body.classList.add("evolving"); this.reveal={ids,i:0,t:0,next}; AudioSys.play("riser"); },
 tick(dt){ const v=this.reveal; if(!v){ screen="playing"; return; } const t0=v.t; v.t+=dt; this.update(dt);
   for(const pt of G.particles){ pt.t+=dt; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; } G.particles=G.particles.filter(pt=>pt.t<pt.ttl); G.shake=Math.max(0,G.shake-dt*46); G.flash=Math.max(0,G.flash-dt*1.4);
   if(t0<.7&&v.t>=.7){ AudioSys.play("evolve"); shake(8); const w=WEAPONS[v.ids[v.i]]; burst(G.player.x,G.player.y-116,40,"#ffd34d",420,6); burst(G.player.x,G.player.y-116,24,w.color,320,5); }
   if(v.t>=this.LEN){ const w=G.weapons[v.ids[v.i]]; if(w)w.cd=Math.min(w.cd,.05); if(++v.i<v.ids.length){ v.t=0; AudioSys.play("riser"); } else this.done(); } },
 skip(){ const v=this.reveal; if(!v)return; if(v.t<.7)v.t=.69; else if(v.t>.95)v.t=this.LEN; },
 done(){ const v=this.reveal; this.reveal=null; document.body.classList.remove("evolving"); v.next(); if(v.blur&&screen==="playing")openPause(); },
 scene(c,camX,camY,vw,vh){ const v=this.reveal; if(!v)return; const id=v.ids[v.i], w=WEAPONS[id], t=v.t, p=G.player, out=Math.min(1,(this.LEN-t)/.2), inn=Math.min(1,t/.2), q=Math.min(v.i?1:inn,v.i<v.ids.length-1?1:out), ix=p.x, iy=p.y-100-18*ease(t/.6), now=performance.now()/1000;
   c.save(); c.globalAlpha=.78*q; c.fillStyle="#080616"; c.fillRect(camX-9,camY-9,vw+18,vh+18); c.globalAlpha=q;
   if(t>=.7){ const g=ease((t-.7)/.35); c.save(); c.translate(ix,iy); for(let i=0;i<12;i++){ const a=i/12*TAU+now*.5, r=(i%2?230:330)*g, d=.085; c.globalAlpha=q*(i%2?.2:.3); c.fillStyle=i%2?w.color:"#ffd34d"; c.beginPath(); c.moveTo(0,0); c.lineTo(Math.cos(a-d)*r,Math.sin(a-d)*r); c.lineTo(Math.cos(a+d)*r,Math.sin(a+d)*r); c.closePath(); c.fill(); } c.restore(); drawGlow(c,w.color,ix,iy,150*g,.9); }
   else { const g=t/.7; drawGlow(c,"#ffffff",ix,iy,40+80*g,g); for(let i=0;i<18;i++){ const z=1-((t*1.7+i*.37)%1), a=i*2.4; c.globalAlpha=q*(1-z)*.9; c.fillStyle=i%2?"#ffd34d":w.color; dot(c,ix+Math.cos(a)*190*z,iy+Math.sin(a)*190*z,6); } } // sparks gathering
   c.globalAlpha=q; drawHero(c,G.ch,p.x,p.y,1.06,p.face,false,false,p);
   const after=t>=.7, ic=PX.icon(after?id+"_evo":id), s=after?(t<.8?5:4):3, sz=ic.width*PXS*s/2, jx=after?0:Math.sin(t*60)*3*t; let im=ic; if(!after&&t>.48)im=PX.tint(ic,"#ffffff");
   dImg(c,im,snap(ix+jx-sz/2),snap(iy-sz/2),sz,sz);
   if(after){ const k=ease((t-.7)/.25), low=VH<480, y=p.y+(low?62:74); c.globalAlpha=q*k; c.imageSmoothingEnabled=true; const txt=(str,yy,px,col)=>{ const s=PX.textSprite(str,"700 $px Galmuri11, sans-serif",px,col,"#140e1e",px*.26,VW/vw*DPR); c.drawImage(s,p.x-s._w/2,yy-s._h/2,s._w,s._h); };
     txt("무기 진화!",y,24,"#ffffff"); txt(w.evoName,y+46+(1-k)*16,48,"#ffd34d"); if(!low)txt(w.name+" → 전설 무기",y+88,20,"#c8d7fa"); }
   c.restore(); },
};
window.addEventListener("pointerdown",()=>{ if(typeof screen!=="undefined"&&screen==="evolve")Evo.skip(); });
window.addEventListener("blur",()=>{ if(Evo.reveal)Evo.reveal.blur=true; });
PX.evoGallery=()=>Object.keys(build).map(k=>[k,[spr(k)].flat(2)]).concat([["icons",Object.keys(ICON).map(k=>PX.icon(k+"_evo"))]]);
})();
