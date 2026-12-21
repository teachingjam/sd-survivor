/* SD 서바이버 · v2.0에 더한 무기 5종 (나침반 바늘, 정전기 장막, 탄성 공, 화산탄, 인공위성)
   이름 · 설명 · 진화 짝꿍은 index.html의 WEAPONS에, 쏘는 법 · 움직임 · 그림은 여기에 있어요.
   우리 편 효과는 빨간색과 원 테두리를 쓰지 않아요. */
(function(){
"use strict";
const PX=window.PX, R=PX.R, W="#ffffff", Spr=PX.Spr, OUT=PX.OUT, TAU=Math.PI*2;
const C={}, cv=(k,f)=>C[k]||(C[k]=PX.toCanvas(f().outline()));

/* ---------- sprites ---------- */
const SPR={
 needle:()=>{ const s=new Spr(14,5); s.rect(1,1,8,3,"#8a9ab8"); s.rect(1,2,9,1,"#dfe8f8"); s.poly([[9,0],[13.6,2.5],[9,5]],(x,y)=>y<2.5?"#bff3ff":"#5ec8f0"); s.rect(0,1,2,3,"#4a5a7a"); return s; },
 needleEvo:()=>{ const s=new Spr(16,7); s.rect(1,2,10,3,"#d8a83a"); s.rect(1,3,11,1,"#fff2a8"); s.poly([[11,0],[15.6,3.5],[11,7]],(x,y)=>y<3.5?"#fffbe0":"#f5d65a"); s.rect(0,2,2,3,"#8a5a1a"); return s; },
 ball:()=>{ const s=new Spr(11,11); s.ball(5.5,5.5,5,5,["#8a3a6a","#d0568f","#ff8fc7","#ffd6ec"],{bias:.3}); s.line(1,6,10,3,"#fff2a8"); s.line(1,7,10,4,"#f5d65a"); s.set(3,3,W); return s; },
 ballEvo:()=>{ const s=new Spr(15,15); s.ball(7.5,7.5,7,7,["#3f74b8","#7cc7ff","#bfefff","#ffffff"],{bias:.3}); s.line(1,9,14,4,"#f5d65a"); s.line(1,10,14,5,"#fff2a8"); s.set(4,4,W); s.set(5,4,W); return s; },
 rock:()=>{ const s=new Spr(13,12); s.ball(6.5,6.5,6,5.4,["#2a1c1c","#4a3030","#6a4640","#8a5e50"],{bias:.25}); [[3,5,6,7],[7,3,9,6],[8,8,11,9]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#ffb03a")); s.set(5,6,"#fff2a8"); return s; },
 rockEvo:()=>{ const s=new Spr(17,16); s.ball(8.5,8.5,8,7.2,["#3a1408","#6a2a10","#a8481a","#e07a2a"],{bias:.25}); [[3,7,8,9],[9,3,12,8],[10,11,15,12],[4,12,7,10]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#fff2a8")); s.rect(7,7,3,2,"#ffffff"); return s; },
 sat:()=>{ const s=new Spr(21,11); s.rect(0,2,7,7,"#3f74b8"); s.rect(14,2,7,7,"#3f74b8"); for(let x=0;x<7;x+=2){ s.rect(x,2,1,7,"#7cc7ff"); s.rect(14+x,2,1,7,"#7cc7ff"); }
   s.rect(6,5,2,1,"#97a3bd"); s.rect(13,5,2,1,"#97a3bd"); s.ball(10.5,5.5,3.6,4.4,["#454d68","#97a3bd","#dfe8f8"],{bias:.3}); s.rect(10,0,1,2,"#dfe8f8"); s.set(10,0,"#bfefff"); s.set(10,5,"#bfefff"); return s; },
 satEvo:()=>{ const s=new Spr(25,13); s.rect(0,2,9,9,"#8a5a1a"); s.rect(16,2,9,9,"#8a5a1a"); for(let x=0;x<9;x+=2){ s.rect(x,2,1,9,"#f5d65a"); s.rect(16+x,2,1,9,"#f5d65a"); }
   s.rect(8,6,2,1,"#fff2a8"); s.rect(15,6,2,1,"#fff2a8"); s.ball(12.5,6.5,4.2,5.2,["#6a4a1a","#d8a83a","#fffbe0"],{bias:.3}); s.rect(12,0,1,2,"#fffbe0"); s.set(12,6,"#bfefff"); return s; },
};
const sprite=k=>cv(k,SPR[k]);

/* ---------- icons (16x16): weapons and the new passives ---------- */
const S16=()=>new Spr(16,16);
const ICON={
 needle(s){ s.ball(8,8,7,7,["#2a3048","#454d68","#6a7898"],{bias:.3}); s.ball(8,8,5.6,5.6,["#dfe8f8","#f4f8ff"],{bias:.4}); s.poly([[8,1.6],[10,8],[6,8]],"#5ec8f0"); s.poly([[6,8],[10,8],[8,14.4]],"#97a3bd"); s.rect(7,7,2,2,"#2a3048"); },
 aura(s){ s.ball(8,9,4.2,4.2,["#3f74b8","#7cc7ff","#dfe8f8"],{bias:.3}); [[1,3,4,6],[15,3,12,6],[1,14,4,11],[15,14,12,11],[8,0,8,3]].forEach(([a,b,c,d])=>{ s.line(a,b,c,d,"#bfefff"); }); s.line(2,8,4,9,"#f5d65a"); s.line(14,8,12,9,"#f5d65a"); s.set(6,7,W); },
 bounce(s){ s.ball(8,7,6,6,["#8a3a6a","#d0568f","#ff8fc7","#ffd6ec"],{bias:.3}); s.line(2,8,14,4,"#fff2a8"); s.line(2,9,14,5,"#f5d65a"); s.set(5,3,W); s.rect(4,14,8,1,"#6a5a80"); s.rect(6,15,4,1,"#4a3a5e"); },
 axe(s){ s.ball(8,10,6,5.4,["#2a1c1c","#4a3030","#6a4640","#8a5e50"],{bias:.25}); [[4,9,7,11],[9,7,12,10]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#ffb03a")); s.poly([[5,4],[8,0],[11,4],[9,4],[8,2],[7,4]],"#ffb03a"); s.set(8,1,"#fff2a8"); },
 satellite(s){ s.rect(0,4,5,8,"#3f74b8"); s.rect(11,4,5,8,"#3f74b8"); for(let x=0;x<5;x+=2){ s.rect(x,4,1,8,"#7cc7ff"); s.rect(11+x,4,1,8,"#7cc7ff"); } s.rect(5,7,6,2,"#97a3bd"); s.ball(8,8,3,4,["#454d68","#97a3bd","#dfe8f8"],{bias:.3}); s.rect(8,1,1,3,"#dfe8f8"); s.set(8,1,"#bff3ff"); },
 pspd(s){ s.poly([[3,13],[7,4],[9,4],[13,13]],(x,y)=>x<8?"#dfe8f8":"#97a3bd"); s.rect(7,1,2,3,"#97a3bd"); s.rect(6,13,4,1,"#454d68"); s.rect(6,14,4,2,"#f5d65a"); s.rect(7,15,2,1,"#fff2a8"); s.rect(4,7,8,2,"#7cc7ff"); },
 greed(s){ s.ball(6,6,5,5,["#8a5a1a","#d8a83a","#f5d65a"],{bias:.3}); s.ball(6,6,3.4,3.4,["#bfefff","#e8faff"],{bias:.4}); s.line(9,9,14,14,"#6a4640"); s.line(10,9,15,14,"#8a5e50"); s.set(4,4,W); s.rect(11,1,3,3,"#f5d65a"); s.set(12,2,"#fff2a8"); },
 curse(s){ s.poly([[8,0.5],[15,8],[8,15.5],[1,8]],(x,y)=>x<8?"#6a3a9a":"#4a2a74"); s.poly([[8,3],[12.5,8],[8,13],[3.5,8]],(x,y)=>x<8?"#c08cff":"#8a5ac0"); s.rect(6,6,1,2,"#fff2a8"); s.rect(9,6,1,2,"#fff2a8"); s.line(6,10,9,10,"#2a1440"); },
 revival(s){ s.ball(5,6,3.6,3.6,["#2a7a4a","#4ac07a","#8af0b0"],{bias:.3}); s.ball(11,6,3.6,3.6,["#2a7a4a","#4ac07a","#8af0b0"],{bias:.3}); s.poly([[1.6,7],[14.4,7],[8,14.6]],(x,y)=>x<8?"#4ac07a":"#2a7a4a"); s.rect(7,5,2,6,W); s.rect(5,7,6,2,W); },
 duration(s){ s.rect(3,0,10,2,"#8a5e50"); s.rect(3,14,10,2,"#8a5e50"); s.poly([[4,2],[12,2],[8.5,8],[7.5,8]],"#bfefff"); s.poly([[7.5,8],[8.5,8],[12,14],[4,14]],"#bfefff"); s.poly([[6,4],[10,4],[8,7]],"#f5d65a"); s.poly([[8,10],[11,14],[5,14]],"#f5d65a"); s.set(8,8,"#f5d65a"); },
};
const icache={}, prev=PX.icon;
PX.icon=n=>{ const evo=/_evo$/.test(n), k=evo?n.slice(0,-4):n; if(!ICON[k])return prev(n);
 if(!icache[n]){ const s=S16(); ICON[k](s); icache[n]=PX.toCanvas(evo?s.pad().outline(OUT).pad().outline("#f5d65a"):s.outline()); } return icache[n]; };

/* ---------- weapons ---------- */
const A=()=>G.arms;
const near=(x,y,r)=>nearestEnemy(x,y,r,null,true);
function hitAround(x,y,r,f){ for(const e of GRID.around(x,y,r+60).slice())if(!e.dead&&!e.fade&&Math.hypot(e.x-x,e.y-y)<r+e.r*.7)f(e); }
const FIRE={
 /* needles fly where the hero is going (or at the nearest monster while standing) */
 needle(w,lv,evo,st,p){ const t=near(p.x,p.y,640); if(!t&&!p.moving){ w.cd=.15; return; }
   const n=(2+Math.floor(lv/3))+(evo?1:0)+st.extraProj; w.cd=clamp(.6-lv*.03,.3,.62)*st.cdMul*(evo?.85:1);
   const base=p.moving?p.moveAng:Math.atan2(t.y-p.y,t.x-p.x), sp=780*st.pspd, dirs=evo?[0,Math.PI]:[0];
   for(const d of dirs)for(let i=0;i<n;i++){ const a=base+d+(i-(n-1)/2)*.09+rand(-.04,.04), o=(i-(n-1)/2)*10;
     A().push({k:"needle",x:p.x-Math.sin(a)*o,y:p.y-14+Math.cos(a)*o,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:0,ttl:.95,r:10,dmg:(16+7.5*lv)*(evo?1.3:1),pierce:evo?5:2,hit:new Set(),evo}); }
   AudioSys.play("zip"); },
 /* a field of static around the hero: weak hits that never stop */
 aura(w,lv,evo,st,p){ w.cd=(evo?.42:.55)*Math.max(.7,st.cdMul); const r=(80+7*lv)*(evo?1.25:1)*st.area; G.auraR=r; G.auraEvo=evo;
   hitAround(p.x,p.y+6,r,e=>damageEnemy(e,(6+3.1*lv)*(evo?1.35:1),{noCrit:false,wave:true,kb:evo?90:55,ang:Math.atan2(e.y-p.y,e.x-p.x),slow:evo?.5:0,color:"#9fe3ff"})); },
 /* balls that bounce off the edges of the screen */
 bounce(w,lv,evo,st,p){ const n=(1+Math.floor(lv/3))+st.extraProj; w.cd=clamp(3.3-lv*.15,2,3.4)*st.cdMul*(evo?.85:1);
   for(let i=0;i<n;i++){ const a=rand(0,TAU), sp=(evo?470:410)*st.pspd;
     A().push({k:"ball",x:p.x,y:p.y-12,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:0,ttl:(evo?4.6:3.2)*st.dur,r:(evo?20:14)*Math.sqrt(st.area),dmg:(16+6.5*lv)*(evo?1.35:1),cool:new Map(),evo}); }
   AudioSys.play("launch"); },
 /* rocks thrown up that fall back through the monsters */
 axe(w,lv,evo,st,p){ const n=(1+Math.floor(lv/3))+(evo?1:0)+st.extraProj; w.cd=clamp(1.9-lv*.09,1.05,2)*st.cdMul*(evo?.9:1);
   const t=near(p.x,p.y,500), side=t?Math.sign(t.x-p.x)||1:(p.face||1);
   for(let i=0;i<n;i++){ const vx=side*(120+i*70+rand(-30,30))*(i%2&&n>2?-1:1)*st.pspd;
     A().push({k:"rock",x:p.x,y:p.y-20,vx,vy:-(560+rand(0,90))*st.pspd,g:1150*st.pspd*st.pspd,t:0,ttl:2,r:(evo?24:17)*st.area,dmg:(26+11*lv)*(evo?1.35:1),hit:new Set(),spin:0,evo}); }
   AudioSys.play("swish"); },
 /* satellites circle the hero and fire a thin beam */
 satellite(w,lv,evo,st,p){ const n=evo?2:1; w.cd=clamp(.85-lv*.05,.45,.85)*st.cdMul*(evo?1.15:1);
   for(let i=0;i<n;i++){ const s=satPos(i,n,p), t=near(s.x,s.y,420); if(!t)continue; const d=(28+12*lv)*(evo?1.2:1);
     A().push({k:"laser",x:s.x,y:s.y,tx:t.x,ty:t.y-t.r*.5,t:0,ttl:evo?.3:.22,evo});
     damageEnemy(t,d,{color:"#bfefff"}); hitAround(t.x,t.y,(evo?75:62)*st.area,e=>{ if(e!==t)damageEnemy(e,d*(evo?.4:.6),{noCrit:true,color:"#bfefff"}); }); }
   AudioSys.play("beam"); },
};
function satPos(i,n,p){ const a=G.time*1.1+i*TAU/n; return {x:p.x+Math.cos(a)*150,y:p.y-20+Math.sin(a)*96}; }
function start(){ G.arms=[]; G.auraR=0; }
function update(dt){ const L=A(); if(!L)return; const st=pStat();
 if(!G.weapons.aura)G.auraR=0;
 for(const b of L){ b.t+=dt;
   if(b.k==="needle"){ b.x+=b.vx*dt; b.y+=b.vy*dt; if(!onScreen(b.x,b.y,40))b.t=b.ttl;
     for(const e of GRID.around(b.x,b.y,b.r+60)){ if(e.dead||e.fade||b.hit.has(e))continue; if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){ b.hit.add(e); damageEnemy(e,b.dmg,{kb:90,ang:Math.atan2(b.vy,b.vx),color:"#bfefff"}); if(--b.pierce<0){ b.t=b.ttl; break; } } } }
   else if(b.k==="ball"){ b.x+=b.vx*dt; b.y+=b.vy*dt;
     if(b.x<VIEW.x0+b.r&&b.vx<0||b.x>VIEW.x1-b.r&&b.vx>0)b.vx*=-1; if(b.y<VIEW.y0+b.r&&b.vy<0||b.y>VIEW.y1-b.r&&b.vy>0)b.vy*=-1;
     for(const [e,c] of b.cool)if(c<=b.t)b.cool.delete(e);
     for(const e of GRID.around(b.x,b.y,b.r+60))if(!e.dead&&!e.fade&&!b.cool.has(e)&&Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){ b.cool.set(e,b.t+.45); damageEnemy(e,b.dmg,{kb:140,ang:Math.atan2(b.vy,b.vx),color:"#ffd6ec"}); }
     if(Math.random()<.4)G.particles.push({x:b.x,y:b.y,vx:rand(-30,30),vy:rand(-30,30),t:0,ttl:.3,color:b.evo?"#bfefff":"#ff8fc7",size:3.4,grav:0}); }
   else if(b.k==="rock"){ b.vy+=b.g*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.spin+=dt*9;
     if(b.vy>0)for(const e of GRID.around(b.x,b.y,b.r+60).slice()){ if(e.dead||e.fade||b.hit.has(e))continue; if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){ b.hit.add(e); damageEnemy(e,b.dmg,{kb:160,ang:Math.PI/2,color:"#ffb03a"}); } }
     if(Math.random()<.6)G.particles.push({x:b.x,y:b.y,vx:rand(-40,40),vy:rand(-20,40),t:0,ttl:.35,color:b.evo?"#ffe27a":"#ff9a4a",size:rand(3,6),grav:0});
     if(b.y>VIEW.y1+80)b.t=b.ttl; } }
 G.arms=L.filter(b=>b.t<b.ttl); }
/* ground: crackling static of the aura (a soft glow and small sparks, no ring line) */
function under(c,t){ if(!(G.auraR>0))return; const p=G.player, r=G.auraR, evo=G.auraEvo;
 drawGlow(c,evo?"#f5d65a":"#7cc7ff",p.x,p.y+10,r*1.05,.34);
 const n=quality.lite?8:14; c.lineWidth=3; c.strokeStyle=evo?"#fff2a8":"#bfefff";
 for(let i=0;i<n;i++){ const s=Math.floor(t*9)+i*7, a=(s*2.39)%TAU, d=r*(.25+((s*.618)%1)*.7), x=p.x+Math.cos(a)*d, y=p.y+10+Math.sin(a)*d*.7;
   c.beginPath(); c.moveTo(x-7,y); c.lineTo(x-2,y-5); c.lineTo(x+2,y+2); c.lineTo(x+7,y-3); c.stroke(); } }
/* beams of the satellites (effect layer) */
function fx(c,t){ const L=A(); if(!L)return;
 for(const b of L)if(b.k==="laser"){ const a=1-b.t/b.ttl; c.globalAlpha=a; c.lineCap="round";
   c.strokeStyle=b.evo?"rgba(245,214,90,.75)":"rgba(124,199,255,.75)"; c.lineWidth=b.evo?11:8; c.beginPath(); c.moveTo(b.x,b.y); c.lineTo(b.tx,b.ty); c.stroke();
   c.strokeStyle="#ffffff"; c.lineWidth=b.evo?4:3; c.beginPath(); c.moveTo(b.x,b.y); c.lineTo(b.tx,b.ty); c.stroke(); c.globalAlpha=1; } }
/* sprites over the monsters */
function draw(c,t){ const L=A(); if(!L)return; const p=G.player;
 for(const b of L){ if(b.k==="laser"||!onScreen(b.x,b.y,40))continue;
   const fr=sprite(b.k==="needle"?(b.evo?"needleEvo":"needle"):b.k==="ball"?(b.evo?"ballEvo":"ball"):(b.evo?"rockEvo":"rock"));
   const ang=b.k==="needle"?Math.atan2(b.vy,b.vx):b.k==="rock"?b.spin:0, k=b.k==="rock"&&b.r>30?2:1;
   if(b.k!=="needle")drawGlow(c,b.k==="ball"?(b.evo?"#7cc7ff":"#ff8fc7"):"#ff9a4a",b.x,b.y,b.r*2.2,.55);
   if(!ang){ blitPx(c,fr,b.x,b.y+fr.height*PXS/2); continue; }
   const w=fr.width*PXS*k, h=fr.height*PXS*k; c.save(); c.translate(Math.round(b.x/PXS)*PXS,Math.round(b.y/PXS)*PXS); c.rotate(Math.round(ang/(Math.PI/8))*(Math.PI/8)); dImg(c,fr,-w/2,-h/2,w,h); c.restore(); }
 const sw=G.weapons.satellite; if(sw){ const n=sw.evo?2:1; for(let i=0;i<n;i++){ const s=satPos(i,n,p), fr=sprite(sw.evo?"satEvo":"sat"); drawGlow(c,sw.evo?"#f5d65a":"#7cc7ff",s.x,s.y,40,.5); blitPx(c,fr,s.x,s.y+fr.height*PXS/2+Math.round(Math.sin(t*3+i)*2)*PXS); } } }
window.Arms={FIRE,start,update,under,fx,draw,ICON};
})();
