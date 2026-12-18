/* SD 서바이버 · 일반 몬스터 12종 도트 (모두 오른쪽을 보는 그림, 왼쪽은 반전)
   PX.mon(type) -> { move:[canvas x4], charge?:canvas } · 발(또는 몸 아래)이 캔버스 바닥 */
(function(){
"use strict";
const PX=window.PX, OUT=PX.OUT, R=PX.R, W="#ffffff";

function eyes2(s,x,y,gap,col){ // 2x2 eyes with a shine, painted only on the body
 [[x,y],[x+gap,y]].forEach(([ex,ey])=>{ s.on(ex,ey,W); s.on(ex+1,ey,col||OUT); s.on(ex,ey+1,col||OUT); s.on(ex+1,ey+1,col||OUT); });
}
function finish(s){ return PX.toCanvas(s.outline()); }

/* ---------- hopping jellies: slime / mini / splitter ---------- */
function jelly(f,o){
 const s=new PX.Spr(o.W,o.H);
 const k=[[1,1,0],[1.18,.8,0],[.88,1.16,o.hop],[1.08,.92,Math.ceil(o.hop/3)]][f];
 const rx=o.rx*k[0], ry=o.ry*k[1], air=k[2];
 const base=o.H-2-air, cx=o.W/2, cy=base-ry*.78, ramp=o.ramp;
 s.ball(cx,cy,rx,ry,ramp.slice(1),{clip:(x,y)=>y+.5>base,bias:.25});
 for(let x=0;x<o.W;x++)s.on(x,base-1,ramp[1]);
 if(o.nucleus){ s.oval(cx-1,cy+.5,rx*.38,ry*.42,(x,y)=>s.get(x,y)?ramp[2]:null); s.on(Math.round(cx-2),Math.round(cy-.5),ramp[3]);
   for(let y=Math.round(cy-ry);y<base;y++)s.on(Math.round(cx+rx*.15),y,ramp[4]); }
 if(o.small){ const ey=Math.round(cy-ry*.1), ex=Math.round(cx);
   s.on(ex-1,ey,OUT); s.on(ex+2,ey,OUT); s.on(ex-1,ey-1,W); s.on(ex+2,ey-1,W); s.on(ex,ey+2,OUT); s.on(ex+1,ey+2,OUT); }
 else { const ey=Math.round(cy-ry*.2), ex1=Math.round(cx-rx*.2), ex2=ex1+4;
   eyes2(s,ex1,ey,4); s.on(ex1,ey-1,OUT); s.on(ex2+1,ey-1,OUT); s.on(ex1+1,ey-1,ramp[2]); s.on(ex2,ey-1,ramp[2]);
   s.on(ex1+2,ey+2,OUT); s.on(ex1+3,ey+2,OUT); s.on(ex1+3,ey+3,ramp[5]); }
 s.on(Math.round(cx-rx*.55),Math.round(cy-ry*.45),W); s.on(Math.round(cx-rx*.55)+1,Math.round(cy-ry*.45),ramp[5]);
 s.on(Math.round(cx-rx*.3),Math.round(cy+ry*.25),ramp[4]);
 return finish(s);
}

/* ---------- spitter: pink toad with an acid sac on its back ---------- */
function spitter(f,charge){
 const s=new PX.Spr(22,20), air=[0,0,2,1][f], sq=[0,1,-1,0][f], base=18-air, P=R.pink;
 const sac=charge?5.2:4; // acid sac swells before the shot
 s.ball(8,base-7-(charge?1:0),sac,sac,["#22503f","#357a47","#5aa84f","#93d36a","#d9f5a2"],{bias:.3});
 s.ball(11,base-5+sq*.5,7.4+sq*.4,5.4-sq*.4,P.slice(1),{clip:(x,y)=>y+.5>base,bias:.2});
 for(let x=0;x<22;x++)s.on(x,base-1,P[1]);
 // front nozzle mouth
 s.rect(17,base-6,3,3,P[2]); s.set(20,base-6,P[1]); s.set(20,base-5,OUT); s.set(20,base-4,P[1]);
 s.set(19,base-5,charge?"#d9f5a2":P[1]);
 eyes2(s,12,base-9,3); s.on(11,base-10,OUT); s.on(16,base-10,OUT);
 // feet
 s.set(7,base,P[2]); s.set(8,base,P[2]); s.set(14,base,P[2]); s.set(15,base,P[2]);
 if(charge){ s.on(6,base-10,W); s.on(9,base-6,"#d9f5a2"); }
 else s.on(6,base-9,W);
 return finish(s);
}

/* ---------- shroom: angry toadstool waddling on tiny feet ---------- */
function shroom(f){
 const s=new PX.Spr(20,20), bob=[0,1,0,1][f], C=R.red;
 // stem
 s.ball(10,13+bob,4.6,4.6,["#8f744c","#b39762","#d2b87e","#efdcaa"],{bias:.2});
 // cap
 s.ball(10,8+bob,8.6,5.6,C.slice(1),{clip:(x,y)=>y>9+bob,bias:.1});
 for(let x=1;x<19;x++)s.on(x,9+bob,C[1]);
 [[6,5],[11,4],[14,7],[8,8],[3,8]].forEach(([x,y])=>{ s.on(x,y+bob,"#f4f3f8"); s.on(x+1,y+bob,"#dcdae6"); });
 s.on(5,4+bob,"#ff9aa2");
 // face on the stem
 s.on(10,12+bob,OUT); s.on(13,12+bob,OUT); s.on(10,11+bob,"#6b553a"); s.on(13,11+bob,"#6b553a");
 s.on(11,14+bob,OUT); s.on(12,14+bob,OUT);
 // feet alternate
 const fl=[[7,18],[12,18]], step=f%2?[0,-1]:[-1,0];
 s.set(fl[0][0],fl[0][1]+step[0],"#6b553a"); s.set(fl[0][0]+1,fl[0][1]+step[0],"#8f744c");
 s.set(fl[1][0],fl[1][1]+step[1],"#6b553a"); s.set(fl[1][0]+1,fl[1][1]+step[1],"#8f744c");
 return finish(s);
}

/* ---------- bat ---------- */
const BAT_WINGS=[
 [[13,8],[15,4],[18,1],[22,0],[23,3],[21,4],[20,6],[18,6],[16,9]],
 [[13,8],[17,5],[21,5],[23,7],[21,9],[19,8],[17,10]],
 [[13,8],[16,9],[20,11],[22,14],[19,13],[17,14],[15,12]],
];
function bat(f){
 const s=new PX.Spr(26,18), wi=[0,1,2,1][f], dy=[0,1,1,0][f], cx=13, B=R.bat;
 for(const side of[1,-1]){
   const pts=BAT_WINGS[wi].map(([x,y])=>[side>0?x:2*cx-x,y+dy]);
   s.poly(pts,(x,y)=>Math.hypot(x-cx,y-8-dy)<5?B[2]:B[1]);
   const tip=pts.reduce((a,b)=>Math.abs(b[0]-cx)>Math.abs(a[0]-cx)?b:a);
   s.line(cx+side*2,8+dy,tip[0]-side,tip[1],B[3]);
 }
 s.ball(cx,9+dy,4.3,4.4,B.slice(1),{bias:.2});
 s.set(cx,11+dy,B[4]);
 [[11,5],[11,4],[15,5],[15,4]].forEach(([x,y])=>s.set(x,y+dy,B[3]));
 s.set(12,9+dy,"#f5d65a"); s.set(14,9+dy,"#f5d65a");
 s.set(12,11+dy,W); s.set(14,11+dy,W);
 return finish(s);
}

/* ---------- bee ---------- */
function bee(f){
 const s=new PX.Spr(20,16), dy=[0,1,0,1][f], up=f%2===0, Y=R.bee;
 // wings (pale, behind)
 const wy=up?4:6;
 s.oval(8,wy+dy,3,2.2,"#dcecf8"); s.oval(11,wy+dy+1,2.6,2,"#b8d4ec");
 s.ball(9,10+dy,6.2,4.3,Y.slice(1),{bias:.2});
 for(const x of[6,9])for(let y=5;y<15;y++)s.on(x,y+dy,(y+x)%5===0?Y[1]:"#2a1e1e");
 s.set(3,11+dy,"#2a1e1e"); s.set(2,11+dy,"#6b4a14"); // stinger
 s.ball(15,9+dy,3,3,["#2a1e1e","#3d2a26","#563a30"],{bias:.3});
 s.set(16,8+dy,W); s.set(17,9+dy,"#ef5a6a");
 s.set(15,5+dy,"#2a1e1e"); s.set(16,4+dy,"#2a1e1e"); s.set(17,4+dy,"#f5d65a");
 return finish(s);
}

/* ---------- drone ---------- */
function drone(f){
 const s=new PX.Spr(20,20), cx=10, cy=12, M=R.metal;
 const blade=[[3,16],[6,13],[4,15],[8,11]][f];
 for(let x=blade[0];x<=blade[1];x++)s.set(x,2,(x===blade[0]||x===blade[1])?M[3]:M[4]);
 s.set(10,3,M[2]); s.set(10,4,M[3]);
 s.ball(cx,cy,6.2,5.4,M.slice(1),{bias:.2});
 for(let x=0;x<20;x++)s.on(x,cy+1,M[1]);
 for(let x=0;x<20;x++)if(x%3===0)s.on(x,cy+2,M[3]);
 const lx=[12,13,13,12][f];
 s.on(lx,cy-1,"#a8323a"); s.on(lx+1,cy-1,"#d9573b"); s.on(lx+2,cy-1,"#a8323a");
 s.on(lx,cy,"#6e2337"); s.on(lx+1,cy,"#ffc87a"); s.on(lx+2,cy,"#6e2337");
 s.set(3,cy+1,M[2]); s.set(17,cy+1,M[2]); s.set(7,cy+6,M[2]); s.set(13,cy+6,M[2]);
 return finish(s);
}

/* ---------- ghost ---------- */
function ghost(f){
 const s=new PX.Spr(18,20), G=["#3a2a5e","#5a4a8a","#8a7ab8","#b8acdc","#e2dcf4","#ffffff"];
 s.ball(9,8,6.4,6.6,G.slice(1),{clip:(x,y)=>y>9,bias:.3});
 for(let y=9;y<16;y++)for(let x=3;x<15;x++){
   const wave=Math.sin((x+f*1.6)*1.25)*1.4;
   if(y<15+wave){ const lx=(x-9)/6.4; s.set(x,y,lx<-.35?G[3]:lx<.45?G[2]:G[1]); } }
 // big hollow eyes + little "o" mouth
 s.rect(8,6,2,3,OUT); s.rect(12,6,2,3,OUT); s.set(8,6,"#8a7ab8"); s.set(12,6,"#8a7ab8");
 s.on(10,11,OUT); s.on(11,11,OUT); s.on(10,12,OUT); s.on(11,12,OUT);
 s.on(7,10,"#f0b8d8"); s.on(14,10,"#f0b8d8");
 s.on(5,4,W); s.on(6,4,G[4]); s.on(5,5,G[4]);
 s.set(15,10+(f%2),G[2]); s.set(16,10+(f%2),G[2]);
 return finish(s);
}

/* ---------- brute: horned ogre in stone gauntlets ---------- */
function brute(f){
 const s=new PX.Spr(30,30), bob=[0,1,0,1][f], O=["#2e1a14","#5a2e1c","#8a4a26","#b8723a","#d99a58","#f0c48a"], S=R.stone;
 // legs + feet (stomp: one foot lifts)
 s.rect(9,22,5,5,O[1]); s.rect(16,22,5,5,O[1]);
 s.rect(8,27-(f===1?1:0),6,2,O[2]); s.rect(16,27-(f===3?1:0),6,2,O[2]);
 // body + lighter chest fur
 s.ball(15,16+bob,10,8.6,O.slice(1),{bias:.15});
 s.oval(16,14+bob,4.4,3.4,(x,y)=>s.get(x,y)?O[4]:null); s.on(14,13+bob,O[5]);
 // belt + buckle
 for(let x=0;x<30;x++){ s.on(x,20+bob,"#3d2a26"); s.on(x,21+bob,"#563a30"); }
 s.on(15,20+bob,"#d8a83a"); s.on(16,20+bob,"#f5d65a"); s.on(15,21+bob,"#a8782a"); s.on(16,21+bob,"#d8a83a");
 // stone shoulder pads
 s.ball(6,10+bob,3.8,3,S.slice(1),{bias:.25}); s.ball(24,10+bob,3.8,3,S.slice(1),{bias:.25});
 s.set(5,7+bob,S[4]); s.set(24,7+bob,S[4]);
 // arms + stone gauntlets swing opposite
 const fa=f<2?1:-1;
 s.ball(4,17+bob+fa,2.8,3.4,O.slice(1),{bias:.2}); s.ball(26,17+bob-fa,2.8,3.4,O.slice(1),{bias:.2});
 s.ball(4,21+bob+fa,3.4,2.8,S.slice(1),{bias:.2}); s.ball(26,21+bob-fa,3.6,2.8,S.slice(1),{bias:.2});
 // head + curved horns
 s.ball(17,7+bob,5.2,4.4,O.slice(1),{bias:.2});
 [[12,4],[12,3],[11,2],[11,1]].forEach(([x,y],i)=>s.set(x,y+bob,i<2?"#efdcaa":"#d2b87e"));
 [[22,4],[22,3],[23,2],[23,1]].forEach(([x,y],i)=>s.set(x,y+bob,i<2?"#efdcaa":"#d2b87e"));
 // angry glowing eyes + tusks
 s.on(16,6+bob,OUT); s.on(17,7+bob,"#fff2a8"); s.on(16,7+bob,OUT);
 s.on(20,6+bob,OUT); s.on(20,7+bob,"#fff2a8"); s.on(21,7+bob,OUT);
 s.on(17,10+bob,W); s.on(20,10+bob,W); s.on(18,10+bob,OUT); s.on(19,10+bob,OUT);
 return finish(s);
}

/* ---------- runner: red raptor lizard sprinting ---------- */
function runner(f){
 const s=new PX.Spr(26,20), bob=[0,1,0,1][f], C=R.red;
 // tail
 s.poly([[2,8+bob],[9,9+bob],[10,12+bob],[3,10+bob]],(x)=>x<5?C[3]:C[2]);
 // legs (4-frame gait)
 const legs=[[[9,14],[7,18],[15,14],[18,18]],[[10,14],[10,18],[15,14],[15,18]],[[10,14],[13,18],[15,14],[12,18]],[[10,14],[10,17],[15,14],[16,18]]][f];
 s.line(legs[0][0],legs[0][1]+bob,legs[1][0],legs[1][1],C[1]); s.set(legs[1][0]+1,legs[1][1],C[1]);
 // body
 s.ball(13,11+bob,6.6,4.4,C.slice(1),{bias:.2});
 s.ball(13,13+bob,4,1.8,["#c49a7a","#e0bc96","#f4dcb8"],{bias:.4});
 s.line(legs[2][0],legs[2][1]+bob,legs[3][0],legs[3][1],C[2]); s.set(legs[3][0]+1,legs[3][1],C[2]);
 // neck + head
 s.ball(20,6+bob,4.4,3.4,C.slice(1),{bias:.2});
 s.rect(22,7+bob,3,2,C[3]); s.set(24,8+bob,C[2]);
 s.on(21,5+bob,"#fff2a8"); s.on(22,5+bob,OUT);
 s.on(23,8+bob,W);
 // back spikes
 [[10,6],[13,6],[16,6],[19,2]].forEach(([x,y])=>{ s.set(x,y+bob,"#f5d65a"); s.set(x,y+1+bob,"#d8a83a"); });
 // arm
 s.set(18,11+bob,C[2]); s.set(19,12+bob,C[2]);
 return finish(s);
}

/* ---------- spider: arched legs, scuttling ---------- */
function spider(f){
 const s=new PX.Spr(28,20), K=["#1c1626","#2a2236","#3e3448","#5a4e64","#7a6e84","#9a8ea4"];
 const KN=[-8,-4,3,7], FT=[-2,-1,1,2];
 const leg=(i,near)=>{ const lift=((i+f+(near?1:0))%2)?1:0;
   const jx=12+i*1.4+(near?1:-1), jy=11, kx=jx+KN[i]+(near?0:-1), ky=4-lift+(near?0:1),
         fx=kx+FT[i], fy=(near?18:16)-lift;
   s.line(jx,jy,kx,ky,near?K[3]:K[2]); s.line(kx,ky,fx,fy,near?K[3]:K[2]); s.set(kx,ky,near?K[4]:K[3]); };
 for(let i=0;i<4;i++)leg(i,false);
 s.ball(10,11,6.2,4.8,K.slice(1),{bias:.2});
 [[7,9],[10,8],[12,10]].forEach(([x,y])=>s.on(x,y,"#a8323a")); s.on(8,8,K[5]);
 s.ball(18,12,3.8,3.3,K.slice(1),{bias:.2});
 for(let i=0;i<4;i++)leg(i,true);
 s.set(19,11,"#ef5a6a"); s.set(20,11,"#ef5a6a"); s.set(19,12,"#ff9aa2"); s.set(21,12,"#c4304a");
 s.set(20,14,W); s.set(21,14,W);
 return finish(s);
}

const GEN={
 slime:f=>jelly(f,{W:22,H:18,rx:7,ry:5.4,hop:3,ramp:R.slime}),
 mini:f=>jelly(f,{W:14,H:13,rx:4.6,ry:3.7,hop:2,ramp:R.cyan,small:true}),
 splitter:f=>jelly(f,{W:24,H:20,rx:8.4,ry:6.4,hop:3,ramp:R.cyan,nucleus:true}),
 spitter:f=>spitter(f,false),
 shroom, bat, bee, drone, ghost, brute, runner, spider,
};
PX.monTypes=Object.keys(GEN);
PX.mon=function(type){
 return PX.cache("mon:"+type,()=>{
   const g=GEN[type]||GEN.slime, o={move:[0,1,2,3].map(g)};
   if(type==="spitter")o.charge=spitter(0,true);
   return o;
 });
};
})();
