/* SD 서바이버 · 드롭템 · 투사체 · 숫자 폰트 도트 */
(function(){
"use strict";
const PX=window.PX, R=PX.R, OUT=PX.OUT, W="#ffffff", Spr=PX.Spr;
const fin=s=>PX.toCanvas(s.outline());

/* ---------- XP gems (3 sizes) ---------- */
function gem(ramp,w,h,shine){ const s=new Spr(w,h), cx=(w-1)/2;
 s.poly([[cx+.5,0],[w,h*.45],[cx+.5,h],[0,h*.45]],(x,y)=>x<cx?(y<h*.45?ramp[4]:ramp[3]):(y<h*.45?ramp[3]:ramp[2]));
 s.set(Math.floor(cx)-1,Math.floor(h*.3),ramp[5]); if(shine)s.set(Math.floor(cx),1,W);
 return fin(s.pad()); }
const GEMS={
 s:[0,1].map(f=>gem(R.cyan,5,7,f)),
 m:[0,1].map(f=>gem(["#1a3a1a","#22503f","#357a47","#5aa84f","#93d36a","#e0ffd0"],7,9,f)),
 l:[0,1].map(f=>gem(R.gold,9,11,f)),
};
PX.gem=(val,f)=>(val>=8?GEMS.l:val>=3?GEMS.m:GEMS.s)[f&1];

/* ---------- pickups ---------- */
function heart(f){ const s=new Spr(11,10), P=["#5a1a2a","#a8323a","#d9475a","#ef5a6a","#ff9aa2"];
 s.oval(3,3,3,3,"#ef5a6a"); s.oval(7,3,3,3,"#ef5a6a"); s.poly([[0,3.5],[11,3.5],[5.5,10]],"#ef5a6a");
 for(const i in s.p){ if(!s.p[i])continue; const x=i%11, y=i/11|0; s.p[i]=y>6||x>8?P[1]:(x+y<5?P[4]:P[3]); }
 s.set(2,2,W); if(f)s.set(3,2,W); return fin(s); }
function pouch(){ const s=new Spr(12,12), G=R.gold, B=R.wood;
 s.ball(6,7.5,5,4.2,B.slice(1),{bias:.2}); s.rect(4,2,4,2,B[3]); s.rect(3,4,6,1,B[1]);
 s.rect(5,6,3,3,G[3]); s.set(5,6,G[4]); s.set(7,8,G[2]); s.set(2,5,W); return fin(s); }
function magnet(){ const s=new Spr(12,12);
 for(let a=0;a<=Math.PI;a+=.05){ for(let r=3;r<=5.4;r+=.5){ const x=6+Math.cos(a)*r, y=5-Math.sin(a)*r*-1;
   s.set(x,y+1,r<4.2?"#a8323a":"#ef5a6a"); } }
 s.rect(0,1,3,4,"#ef5a6a"); s.rect(9,1,3,4,"#ef5a6a"); s.rect(0,0,3,2,"#d6dee9"); s.rect(9,0,3,2,"#d6dee9");
 s.set(1,0,W); s.set(10,0,W); return fin(s); }
function bomb(f){ const s=new Spr(12,13);
 s.ball(6,8,5,5,["#1c1626","#2e2440","#4a3a5e","#6a5a80"],{bias:.25}); s.set(4,6,"#9a8ab0");
 s.rect(5,2,3,2,"#5a5670"); s.line(7,2,9,0,"#d6a46a");
 s.set(10,0,f?"#fff2a8":"#f08f4f"); s.set(11,1,f?"#f5d65a":"#d9573b"); if(f)s.set(9,0,W);
 return fin(s); }
function chest(f){ const s=new Spr(16,14), Wd=R.wood, G=R.gold;
 s.rect(1,6,14,7,Wd[2]); s.rect(1,6,14,1,Wd[1]);
 s.rect(1,1,14,5,Wd[3]); s.rect(1,1,14,1,Wd[4]); s.rect(2,0,12,1,Wd[3]);
 [1,7,13].forEach(x=>{ s.rect(x,0,2,13,G[2]); s.rect(x,0,1,13,G[3]); });
 s.rect(6,5,4,4,G[3]); s.rect(7,6,2,2,"#3a2420"); s.set(6,5,G[5]);
 if(f){ s.set(3,1,W); s.set(12,3,W); } return fin(s); }
function equip(slot){ const s=new Spr(12,12), M=R.metal, G=R.gold;
 if(slot==="weapon"){ s.line(2,9,9,2,M[5]); s.line(3,9,9,3,M[3]); s.line(1,8,4,11,G[3]); s.set(2,10,"#5c3a2c"); s.set(1,11,"#5c3a2c"); s.set(9,2,W); }
 else if(slot==="armor"){ s.poly([[1,1],[11,1],[10,7],[6,11],[2,7]],(x,y)=>x<6?M[4]:M[3]); s.line(6,2,6,9,G[3]); s.rect(3,3,6,1,G[3]); }
 else if(slot==="boots"){ s.rect(2,1,4,8,"#87573a"); s.rect(2,8,8,3,"#5c3a2c"); s.rect(2,1,4,1,"#d6a46a"); s.rect(2,5,4,1,G[3]); s.set(9,9,"#b07a4c"); }
 else if(slot==="amulet"){ s.line(2,0,6,5,G[2]); s.line(10,0,6,5,G[2]); s.ball(6,7.5,3.4,3.4,R.crystal.slice(2),{bias:.3}); s.set(5,6,W); }
 else { s.oval(6,7,4,4,(x,y,nx,ny)=>Math.hypot(nx,ny)>.55?(nx<0?G[4]:G[2]):null); s.ball(6,3,2.2,2,["#8f2238","#c4304a","#ef5a6a","#ff9aa2"],{bias:.3}); s.set(5,2,W); }
 return fin(s); }
const PICK={heart:[0,1].map(heart),coin:[pouch(),pouch()],magnet:[magnet(),magnet()],bomb:[0,1].map(bomb),chest:[0,1].map(chest)};
const EQUIP={}; ["weapon","armor","boots","amulet","ring"].forEach(k=>EQUIP[k]=equip(k));
PX.pickup=(kind,f)=>(PICK[kind]||PICK.coin)[f&1];
PX.equipIcon=slot=>EQUIP[slot]||EQUIP.ring;

/* ---------- projectiles ---------- */
function orb(ramp,r,size){ const s=new Spr(size,size), c=(size-1)/2+.5;
 s.ball(c,c,r,r,ramp,{bias:.4}); s.set(Math.round(c-r*.4),Math.round(c-r*.4),W); return s; }
const PROJ={
 fire:[0,1,2].map(f=>{ const s=orb(R.fire.slice(1),3.6+f*.4,11); return PX.toCanvas(s.outline("#5a1a2a")); }),
 enemy:[0,1].map(f=>{ const s=orb(["#5a0a1a","#a8142e","#e8304a","#ff7a8a","#ffd0d6"],2.6+f*.3,8); return PX.toCanvas(s.outline("#2a0008")); }),
 enemyBig:[0,1].map(f=>{ const s=orb(["#5a0a1a","#a8142e","#e8304a","#ff7a8a","#ffd0d6"],4.4+f*.4,13); return PX.toCanvas(s.outline("#2a0008")); }),
 // thrown black hole: pitch-black core, bright accretion ring that spins
 gravity:[0,1,2,3].map(f=>{ const s=new Spr(19,19), P=R.purple;
   s.oval(9.5,9.5,7.2,7.2,(x,y,nx,ny)=>{ const d=Math.hypot(nx,ny), a=Math.atan2(ny,nx)+f*Math.PI/4+d*2; return d>.62?(Math.sin(a*2)>.25?"#f0dcff":P[5]):d>.5?P[4]:"#07030f"; });
   s.line(0,11-f%2,5,10,"#f0dcff"); s.line(13,8,18,7+f%2,"#f0dcff"); s.set(8,8,P[3]); return PX.toCanvas(s.outline("#2a1150")); }),
 orbit:[0,1].map(f=>{ const s=orb(R.crystal.slice(1),3.4+f*.3,10); return PX.toCanvas(s.outline("#1f2a4f")); }),
 // Erlenmeyer flask with bubbling green acid (thrown, so it is drawn rotating)
 acid:[0,1].map(f=>{ const s=new Spr(15,17), g="#cfeee6", gd="#8fc4bc";
   s.rect(5,0,5,2,"#e8fff8"); s.rect(6,2,3,4,g); s.rect(6,2,1,4,W);
   s.poly([[6,5],[9,5],[14.5,15.5],[.5,15.5]],(x,y)=>y>=9+((x+f)%4===0?1:0)?(y===9+f?"#dcffb0":x<5?"#93e05a":x>10?"#2f9a3c":"#58c848"):(x<7?g:gd));
   s.rect(1,15,13,1,"#2c7d38"); s.set(5,8,W); s.set(4,10,W); s.set(4,11,W);
   s.set(f?8:6,12,"#e8ffc8"); s.set(f?10:9,11+f,"#e8ffc8"); s.set(7,10-f,"#e8ffc8");
   return PX.toCanvas(s.outline("#0f2414")); }),
 meteor:[0,1].map(f=>{ const s=new Spr(15,15);
   s.ball(7.5,7.5,6.4,6.4,["#5a2a4a","#8f4468","#d06a90","#ffa0c0","#ffe0ee"],{bias:.3}); s.oval(5.5,9,1.6,1.3,"#8f4468"); s.oval(10,6.5,1.3,1.1,"#8f4468"); s.set(5,4,W); if(f)s.set(6,3,W);
   return PX.toCanvas(s.outline("#3a1228")); }),
 meteorFoe:[0,1].map(f=>{ const s=new Spr(15,15);
   s.ball(7.5,7.5,6.4,6.4,["#3a0a12","#7a1a1e","#c43a2a","#ff7a3a","#ffd08a"],{bias:.3}); s.oval(5.5,9,1.6,1.3,"#7a1a1e"); s.oval(10,6.5,1.3,1.1,"#7a1a1e"); s.set(5,4,W); if(f)s.set(6,3,W);
   return PX.toCanvas(s.outline("#26060a")); }),
 missile:(()=>{ const s=new Spr(20,11), M=R.metal;
   s.poly([[0,0],[6,3],[3,4]],"#ef5a6a"); s.poly([[0,11],[6,8],[3,7]],"#c4304a");
   s.rect(3,3,11,5,M[5]); s.rect(3,3,11,1,W); s.rect(3,6,11,2,M[3]); s.rect(5,3,2,5,"#f5d65a");
   s.poly([[14,2.5],[20,5.5],[14,8.5]],(x,y)=>y<5?"#ff8a94":"#e0384e"); s.rect(9,4,3,3,"#2f4a85"); s.set(9,4,"#9fd8f4");
   return PX.toCanvas(s.outline("#140e1e")); })(),
 blade:(()=>{ const s=new Spr(15,15), G=["#2a4a1a","#447a2a","#74b04a","#a8e06a","#e0ffc0"];
   for(let i=0;i<3;i++){ const a=i/3*Math.PI*2; const tx=7+Math.cos(a)*7, ty=7+Math.sin(a)*7, sx=7+Math.cos(a+.9)*4, sy=7+Math.sin(a+.9)*4;
     s.poly([[7,7],[tx,ty],[sx,sy]],(x,y)=>Math.hypot(x-7,y-7)>4.5?G[4]:G[2]); }
   s.ball(7.5,7.5,2,2,["#a8782a","#d8a83a","#f5d65a"]); return fin(s); })(),
};
PX.proj=(k,f)=>{ const p=PROJ[k]; return Array.isArray(p)?p[(f|0)%p.length]:p; };

/* ---------- puddles: acid weapon pools / enemy toxic pools ----------
   rArt = radius in art pixels. 4 frames of bubbles rising and popping. */
const PUD={acid:{ramp:["#10261a","#1d4f2a","#2c7d38","#46b046","#86e066","#dcffb0"],rim:"#0b1d12"},
 toxic:{ramp:["#26081c","#521036","#861c4a","#bc2c5a","#ec5a7a","#ffc6d2"],rim:"#16040e"}};
const pudCache={};
PX.puddle=function(kind,rArt,f){
 rArt=Math.max(6,Math.round(rArt/2)*2); f&=3; const key=kind+rArt+"/"+f; if(pudCache[key])return pudCache[key];
 const P=PUD[kind]||PUD.acid, C=P.ramp, n=rArt*2+3, c=(n-1)/2, s=new Spr(n,n), rnd=PX.rng(rArt*7+(kind==="acid"?1:2));
 const l0=rnd()*6.28, l1=rnd()*6.28;
 const edge=a=>rArt*(.93+.035*Math.sin(a*3+l0)+.025*Math.sin(a*5+l1));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const dx=x-c, dy=y-c, d=Math.hypot(dx,dy), e=edge(Math.atan2(dy,dx)); if(d>e)continue;
   const t=d/e; let col;
   const ripple=Math.sin(d*.9-Math.atan2(dy,dx)*2+l0);
   if(t>.9)col=C[1];
   else if(t>.8)col=((x+y)&1)?C[1]:C[2];
   else col=ripple>.75&&((x+y)&1)?C[3]:C[2];
   s.set(x,y,col); }
 for(let i=0;i<rArt;i++){ const a=rnd()*6.28, r=rnd()*rArt*.75; s.set(Math.round(c+Math.cos(a)*r),Math.round(c+Math.sin(a)*r),C[3]); }
 for(let i=0;i<7;i++){ const a=rnd()*6.28, r=rnd()*rArt*.62, bx=Math.round(c+Math.cos(a)*r), by=Math.round(c+Math.sin(a)*r), ph=(i+f)%4;
   if(ph===0)s.set(bx,by,C[4]);
   else if(ph===1){ s.set(bx,by,C[5]); s.set(bx+1,by,C[4]); s.set(bx,by+1,C[4]); s.set(bx+1,by+1,C[4]); }
   else if(ph===2){ s.set(bx,by-1,C[5]); s.set(bx-1,by,C[4]); s.set(bx+1,by,C[4]); s.set(bx,by+1,C[4]); s.set(bx,by,C[2]); }
   else { s.set(bx-1,by-1,C[4]); s.set(bx+1,by-1,C[4]); s.set(bx-1,by+1,C[3]); s.set(bx+1,by+1,C[3]); } }
 return pudCache[key]=PX.toCanvas(s.outline(P.rim));
};

/* ---------- boiling acid: a thin see-through film, a broken rim and bubbles, so the ground stays visible ----------
   8 frames; every bubble swells, pops and leaves a little ring of drops. */
/* a square picture painted pixel by pixel in memory (a 2D canvas is far too slow for that) */
function penOf(n){ const cv=document.createElement("canvas"); cv.width=cv.height=n; const g=cv.getContext("2d"), im=g.createImageData(n,n), D=im.data;
 return {px(x,y,col){ x=Math.round(x); y=Math.round(y); if(x<0||y<0||x>=n||y>=n)return; const c=PX.rgba(col), i=(y*n+x)*4, a=c[3]/255, b=D[i+3]/255, o=a+b*(1-a); if(!o)return;
   for(let k=0;k<3;k++)D[i+k]=(c[k]*a+D[i+k]*b*(1-a))/o; D[i+3]=o*255; }, done(){ g.putImageData(im,0,0); return cv; }}; }
const FOE_BOIL={"rgba(147,224,90,.62)":"rgba(240,110,230,.8)","rgba(88,200,72,.30)":"rgba(176,36,190,.46)","rgba(88,200,72,.17)":"rgba(140,24,160,.34)","rgba(190,245,140,.9)":"rgba(255,170,240,.95)",
 "rgba(147,224,90,.9)":"rgba(255,90,170,.95)","rgba(147,224,90,.92)":"rgba(255,70,130,.98)","rgba(210,255,160,.85)":"rgba(255,200,210,.9)","#f2ffe0":"#ffe6ec"};
const LAVA_BOIL={"rgba(147,224,90,.62)":"rgba(255,150,60,.85)","rgba(88,200,72,.30)":"rgba(226,60,20,.55)","rgba(88,200,72,.17)":"rgba(190,36,16,.42)","rgba(190,245,140,.9)":"rgba(255,224,130,.95)",
 "rgba(147,224,90,.9)":"rgba(255,120,50,.95)","rgba(147,224,90,.92)":"rgba(255,80,60,.98)","rgba(210,255,160,.85)":"rgba(255,236,170,.9)","#f2ffe0":"#fff6d0"};
const boilCache={}, EVO_BOIL={"rgba(147,224,90,.62)":"rgba(208,124,240,.7)","rgba(88,200,72,.30)":"rgba(150,70,210,.32)","rgba(88,200,72,.17)":"rgba(150,70,210,.2)","rgba(190,245,140,.9)":"rgba(245,214,90,.95)",
 "rgba(147,224,90,.9)":"rgba(245,214,90,.9)","rgba(147,224,90,.92)":"rgba(224,160,255,.92)","rgba(210,255,160,.85)":"rgba(255,242,168,.9)"};
PX.boil=function(rArt,f,evo){ // evo: violet film with golden bubbles
 rArt=Math.max(8,Math.round(rArt/4)*4); f&=7; const key=rArt+"/"+f+(evo||""); if(boilCache[key])return boilCache[key];
 const n=rArt*2+5, c=(n-1)/2, pen=penOf(n), rnd=PX.rng(rArt*13+5);
 const px=(x,y,col)=>pen.px(x,y,evo==="lava"?LAVA_BOIL[col]||col:evo==="foe"?FOE_BOIL[col]||col:evo?EVO_BOIL[col]||col:col);
 const l0=rnd()*6.28, l1=rnd()*6.28, edge=a=>rArt*(.92+.04*Math.sin(a*3+l0)+.03*Math.sin(a*7+l1));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const dx=x-c, dy=y-c, d=Math.hypot(dx,dy), a=Math.atan2(dy,dx), t=d/edge(a); if(t>1)continue;
   if(d>edge(a)-1.2){ if(Math.sin(a*9+l1+f*.785)>-.35)px(x,y,"rgba(147,224,90,.62)"); }
   else px(x,y,((x+y)&1)&&t>.72?"rgba(88,200,72,.30)":"rgba(88,200,72,.17)"); }
 const count=Math.round(rArt*rArt/42)+4;
 for(let i=0;i<count;i++){ const a=rnd()*6.28, r=Math.sqrt(rnd())*rArt*.84, bx=Math.round(c+Math.cos(a)*r), by=Math.round(c+Math.sin(a)*r), big=rnd()<.4, ph=(f+(rnd()*8|0))%8;
   if(ph<2)px(bx,by,"rgba(190,245,140,.9)");
   else if(ph<4||(ph<6&&!big)){ for(const [ox,oy] of [[0,-1],[-1,0],[1,0],[0,1]])px(bx+ox,by+oy,"rgba(147,224,90,.9)"); px(bx,by-1,"#f2ffe0"); }
   else if(ph<6){ for(const [ox,oy] of [[-1,-2],[0,-2],[1,-2],[-2,-1],[-2,0],[-2,1],[2,-1],[2,0],[2,1],[-1,2],[0,2],[1,2]])px(bx+ox,by+oy,"rgba(147,224,90,.92)"); px(bx-1,by-1,"#f2ffe0"); px(bx,by-1,"rgba(242,255,224,.7)"); }
   else if(ph===6){ for(const [ox,oy] of [[-2,-3],[2,-3],[-3,0],[3,0],[0,-4]])px(bx+ox,by+oy,"rgba(210,255,160,.85)"); } }
 return boilCache[key]=pen.done();
};

/* ---------- sticky web a spider leaves where it lands ---------- */
const webCache={};
PX.web=function(rArt){ rArt=Math.round(rArt); if(webCache[rArt])return webCache[rArt]; const n=rArt*2+3, c=(n-1)/2, pen=penOf(n), rnd=PX.rng(rArt*5), sp=[]; let a=rnd(); for(let i=0;i<9;i++){ sp.push(a); a+=Math.PI*2/9*(.85+rnd()*.3); }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(Math.hypot(x-c,y-c)<rArt*.93)pen.px(x,y,((x+y)&1)?"rgba(235,70,110,.24)":"rgba(160,30,70,.20)");
 const line=(x0,y0,x1,y1,col)=>{ const m=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))); for(let i=0;i<=m;i++)pen.px(x0+(x1-x0)*i/m,y0+(y1-y0)*i/m,col); };
 for(let k=1;k<=4;k++)for(let i=0;i<9;i++){ const q=rArt*(k/4.2), A=sp[i], B=sp[(i+1)%9], m=(A+(B<A?B+Math.PI*2:B))/2; line(c+Math.cos(A)*q,c+Math.sin(A)*q,c+Math.cos(m)*q*.84,c+Math.sin(m)*q*.84,"rgba(255,225,232,.8)"); line(c+Math.cos(m)*q*.84,c+Math.sin(m)*q*.84,c+Math.cos(B)*q,c+Math.sin(B)*q,"rgba(255,225,232,.8)"); }
 for(const A of sp)line(c,c,c+Math.cos(A)*rArt*.98,c+Math.sin(A)*rArt*.98,"#fff4f6");
 return webCache[rArt]=pen.done(); };

/* ---------- where a weapon hurts: the same thin film as the acid pool, in each weapon's own colours ----------
   No outline: the rim crumbles into loose pixels. One still picture per size; the moving specks are drawn in the game. */
const FILM={ // [body, body 2, rim, light specks]
 star:["205,120,235","120,100,235","255,170,230",["#ffffff","#ffd0e4","#fff2a8"]],
 star0:["255,120,190","190,110,235","255,180,225",["#ffffff","#ffd0e4","#fff2a8"]],
 star1:["110,170,255","130,120,240","170,215,255",["#ffffff","#cfe6ff","#fff2a8"]],
 star2:["240,190,80","220,140,70","255,226,140",["#ffffff","#fff2a8","#ffd34d"]],
 star3:["90,210,180","90,160,230","170,245,220",["#ffffff","#d0fff6","#fff2a8"]],
 star4:["170,120,255","120,90,230","215,190,255",["#ffffff","#e6d0ff","#fff2a8"]],
 fire:["240,150,50","150,90,50","255,200,100",["#fff2a8","#ffd34d","#ffb03a"]],
 rocket:["190,170,140","110,100,110","255,205,120",["#fff2a8","#ffd34d","#d6dee9"]],
 plasma:["90,180,245","60,120,210","175,230,255",["#ffffff","#9fe8ff","#7cd4ff"]],
 heat:["255,150,50","255,110,50","255,225,130",["#ffffff","#fff2a8","#ffd34d"]], // hero skills: brighter than the weapon films, they last under a second
 light:["190,240,255","170,190,255","255,252,215",["#ffffff","#fff2a8","#d8f4ff"]],
 ice:["150,215,245","110,170,225","225,248,255",["#ffffff","#d8f4ff","#9fd8f4"]],
 sound:["70,210,200","60,150,190","170,250,240",["#d0fff6","#7ee8e0","#f5d65a"]],
 void:["110,60,190","60,30,120","190,150,255",["#e6d0ff","#c08cff","#ffffff"]]};
const filmCache={};
PX.filmSpecks=k=>FILM[k][3];
PX.film=function(kind,rArt){
 rArt=Math.max(8,Math.round(rArt/4)*4); const key=kind+rArt; if(filmCache[key])return filmCache[key];
 const K=FILM[kind], n=rArt*2+5, c=(n-1)/2, cv=document.createElement("canvas"); cv.width=cv.height=n; const g=cv.getContext("2d"), im=g.createImageData(n,n), D=im.data, B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const [A,A2,E]=K.slice(0,3).map(s=>s.split(",").map(Number)), l=PX.rng(rArt*7+kind.length*31)()*6.28, ice=kind==="ice", snd=kind==="sound", vd=kind==="void";
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const dx=x-c, dy=y-c, d=Math.hypot(dx,dy); if(d>rArt*1.02)continue; const a=Math.atan2(dy,dx), t=d/(rArt*(.95+.035*Math.sin(a*3+l)+.025*Math.sin(a*7-l))); if(t>1)continue;
  const b=(B[(y&3)*4+(x&3)]+.5)/16; if(t>.84&&1-b<(t-.84)/.16)continue; // the rim falls apart into pixels
  const cloud=Math.sin(x*.21+Math.sin(y*.17+l)*1.7)+Math.sin(y*.23+Math.sin(x*.13-l)*1.9), sw=vd?Math.sin(a*3+d*.16):snd?Math.sin(d*.42+Math.sin(a*5)*.8):ice?Math.sin(a*6+l)*1.2:0, v=cloud*.5+sw;
  let C=A, o=.31; if(v>.75&&b>.35){ C=E; o=.42; } else if(v<-.45){ C=A2; o=.36; } if(b<(t-.45)*.62){ C=E; o=.44; } // lighter towards the rim, pixel by pixel: no ring
  const i=(y*n+x)*4; D[i]=C[0]; D[i+1]=C[1]; D[i+2]=C[2]; D[i+3]=o*(kind==="heat"||kind==="light"?1.6:1)*255; }
 g.putImageData(im,0,0); return filmCache[key]=cv; };

/* ---------- 3x5 pixel digits ---------- */
const FONT={"0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001",
 "5":"111100111001111","6":"111100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001111",
 "-":"000000111000000","+":"000010111010000","!":"010010010000010","x":"000101010101000"};
const glyphCache={};
PX.glyph=function(ch,color){ const k=ch+color; if(glyphCache[k])return glyphCache[k];
 const bits=FONT[ch]; if(!bits)return null;
 const s=new Spr(5,7); for(let i=0;i<15;i++)if(bits[i]==="1")s.set(1+i%3,1+(i/3|0),color);
 // shade the bottom row for depth
 return glyphCache[k]=PX.toCanvas(s.outline("#140e1e")); };

PX.fxGallery=()=>[["gems",[...GEMS.s,...GEMS.m,...GEMS.l]],["pickups",[...PICK.heart,PICK.coin[0],PICK.magnet[0],...PICK.bomb,...PICK.chest]],
 ["equip",Object.values(EQUIP)],["proj",[...PROJ.fire,...PROJ.enemy,...PROJ.enemyBig,...PROJ.gravity,...PROJ.orbit,...PROJ.acid,...PROJ.meteor,...PROJ.meteorFoe,PROJ.missile,PROJ.blade]],
 ["puddle",[0,1,2,3].map(f=>PX.puddle("acid",24,f)).concat([0,1].map(f=>PX.puddle("toxic",20,f)))],
 ["font",[..."0123456789-+"].map(c=>PX.glyph(c,"#ffffff"))]];
})();
