/* SD 서바이버 · 일반 몬스터 24종 도트 (모두 오른쪽을 보는 그림, 왼쪽은 반전)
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
function bat(f,ramp){
 const s=new PX.Spr(26,18), wi=[0,1,2,1][f], dy=[0,1,1,0][f], cx=13, B=ramp||R.bat;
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

/* ================= monsters that belong to one chapter (2장 ~ 최종장) ================= */

/* ---------- volt: light bulb, always in pairs with a wire of electricity between them ---------- */
function volt(f){
 const s=new PX.Spr(18,22), dy=[0,1,1,0][f], G=["#8a5a1a","#d8a83a","#f5d65a","#fff2a8","#ffffff"], M=R.metal;
 s.ball(9,8+dy,6,6,G,{bias:.3});
 s.rect(6,14+dy,6,1,M[4]); s.rect(6,15+dy,6,1,M[2]); s.rect(6,16+dy,6,1,M[4]); s.rect(7,17+dy,4,1,M[2]); s.rect(8,18+dy,2,1,M[1]);
 const k=[[6,11],[5,12],[6,11],[7,10]][f]; s.line(k[0],12+dy,9,9+dy,"#e0702a"); s.line(9,9+dy,k[1],12+dy,"#e0702a"); // glowing wire
 s.on(8,6+dy,OUT); s.on(8,7+dy,OUT); s.on(12,6+dy,OUT); s.on(12,7+dy,OUT); s.on(7,5+dy,OUT); s.on(13,5+dy,OUT); s.on(5,4+dy,W); s.on(5,5+dy,W);
 const z=[[1,5],[16,9],[2,11],[16,3]][f]; s.set(z[0],z[1],"#ff9ec4"); s.set(z[0]+(z[0]<9?-1:1),z[1]+1,"#ff5470"); s.set(z[0],z[1]+2,"#ff9ec4");
 return finish(s);
}

/* ---------- snail: spiked shell, leaves an acid trail ---------- */
function snail(f){
 const s=new PX.Spr(30,24), st=[0,1,2,1][f], B=["#4a5a1a","#7a8a2a","#b0b83a","#d8dc6a","#f2f4b0"], C=R.purple;
 s.ball(14,20,11+st*.5,3,B,{bias:.2,clip:(x,y)=>y>21}); s.ball(23+st*.5,15,3.6,4.6,B,{bias:.25});
 s.line(22+st*.5,11,21+st*.5,6,B[2]); s.line(25+st*.5,11,27+st*.5,7,B[3]); s.rect(20+st*.5,4,3,3,W); s.rect(26+st*.5,5,3,3,W); s.set(22+st*.5,5,OUT); s.set(28+st*.5,6,OUT);
 for(const [x,y] of [[4,5],[9,1],[15,3]]){ s.set(x,y,"#efdcaa"); s.set(x,y+1,"#efdcaa"); s.set(x+1,y+1,"#d2b87e"); s.set(x,y+2,"#d2b87e"); }
 s.ball(11,12,8.2,7.6,C.slice(1),{bias:.2});
 for(let i=0;i<26;i++){ const a=i*.5+.4, q=7-i*.26; s.on(11+Math.cos(a)*q,12+Math.sin(a)*q*.92,i<15?C[1]:C[2]); } s.on(7,7,C[5]); s.on(8,7,C[5]); s.on(7,8,C[5]);
 s.on(26+st*.5,17,OUT); s.on(25+st*.5,18,OUT);
 s.set(1,21,"#d9f5a2"); s.set(3-st%2,20,"#93d36a");
 return finish(s);
}

/* ---------- icer: cluster of ice on two feet, bursts into splinters ---------- */
function icer(f){
 const s=new PX.Spr(24,26), b=[0,1,0,1][f], I=R.ice;
 s.set(8,24-(f===1?1:0),I[1]); s.set(9,24-(f===1?1:0),I[1]); s.set(15,24-(f===3?1:0),I[1]); s.set(16,24-(f===3?1:0),I[1]); s.rect(8,22,2,2,I[0]); s.rect(15,22,2,2,I[0]);
 s.shard(6,20+b,6,12,-3,I); s.shard(18,20+b,6,13,3,I); s.shard(12,18+b,8,17,0,I);
 s.ball(12,17+b,7.4,5.2,I.slice(1),{bias:.3});
 s.on(10,15+b,OUT); s.on(10,16+b,OUT); s.on(15,15+b,OUT); s.on(15,16+b,OUT); s.on(9,14+b,OUT); s.on(16,14+b,OUT); s.on(11,15+b,"#3a6a8f");
 s.on(11,19+b,OUT); s.on(12,18+b,OUT); s.on(13,18+b,OUT); s.on(14,19+b,OUT); s.on(12,19+b,W); s.on(13,19+b,W); s.on(7,14+b,W);
 return finish(s);
}

/* ---------- drummer: toadstool with a war drum ---------- */
function drummer(f,hit){
 const s=new PX.Spr(28,26), b=[0,1,0,1][f], C=R.fire;
 s.rect(8,22,3,2,"#6b553a"); s.rect(14,22,3,2,"#8f744c");
 s.ball(12,16+b,5.2,5.4,["#8f744c","#b39762","#d2b87e","#efdcaa"],{bias:.2});
 s.ball(12,9+b,10,7,C.slice(1),{clip:(x,y)=>y>10+b,bias:.1}); for(let x=1;x<24;x++)s.on(x,10+b,C[1]);
 for(const [x,y] of [[6,6],[12,3],[17,6],[10,8],[3,9],[19,9]]){ s.on(x,y+b,"#fff2a8"); s.on(x+1,y+b,"#ffd27a"); s.on(x,y+1+b,"#ffd27a"); }
 s.on(12,14+b,OUT); s.on(15,14+b,OUT); s.on(12,15+b,OUT); s.on(15,15+b,OUT); s.on(11,13+b,OUT); s.on(16,13+b,OUT);
 s.rect(17,16+b,9,6,R.red[2]); s.rect(17,15+b,9,2,"#f4f3f8"); s.rect(17,21+b,9,1,"#d8a83a"); for(let i=0;i<4;i++)s.line(18+i*2,17+b,19+i*2,20+b,"#f5d65a");
 const up=hit?0:f%2?5:2, u2=hit?0:f%2?2:5; s.line(13,17+b,19,14+b-up,"#d6a46a"); s.set(20,13+b-up,W); s.set(20,14+b-up,"#f0d09a"); s.line(15,18+b,24,14+b-u2,"#b07a4c"); s.set(25,13+b-u2,W); s.set(25,14+b-u2,"#f0d09a");
 return finish(s);
}

/* ---------- toybox: wind-up chest that throws gears ---------- */
function toybox(f,open){
 const s=new PX.Spr(30,28), b=[0,1,0,1][f], M=R.metal, G=R.gold, T=open?5:0;
 s.rect(7,24,4,2,M[1]); s.rect(18,24,4,2,M[1]);
 if(open)s.rect(6,9+b,18,6,"#2a1418");
 s.rect(5,13+b,20,11,M[2]); s.rect(5,13+b,20,1,M[4]); s.rect(5,23+b,20,1,M[1]); s.rect(5,13+b,2,11,G[2]); s.rect(23,13+b,2,11,G[1]);
 s.rect(4,9+b-T,22,4,M[3]); s.rect(4,9+b-T,22,1,M[5]); s.rect(4,12+b-T,22,1,M[1]); s.rect(4,9+b-T,2,4,G[3]); s.rect(24,9+b-T,2,4,G[2]);
 s.rect(10,16+b,3,3,"#ffc87a"); s.rect(17,16+b,3,3,"#ffc87a"); s.rect(11,17+b,2,2,"#c4304a"); s.rect(18,17+b,2,2,"#c4304a"); s.line(9,15+b,12,16+b,OUT); s.line(20,15+b,17,16+b,OUT);
 for(let i=0;i<5;i++)s.set(11+i*2,21+b,W); s.rect(10,20+b,10,1,OUT);
 const k=[[0,4],[1,2],[0,0],[1,2]][f]; s.rect(2,17+b,3,2,G[1]); s.rect(0+k[0],18+b-(k[1]>>1),2,1+k[1],G[3]);
 if(open){ s.ball(15,9+b,3,3,G.slice(1),{bias:.3}); s.set(15,9+b,OUT); }
 return finish(s);
}

/* ---------- cog: little gear rolling by itself ---------- */
function cog(f){
 const s=new PX.Spr(17,17), M=R.gold, a0=f*Math.PI/16;
 for(let i=0;i<8;i++){ const a=a0+i*Math.PI/4; s.rect(Math.round(8+Math.cos(a)*6-1),Math.round(8+Math.sin(a)*6-1),2,2,Math.sin(a)+Math.cos(a)<0?M[3]:M[1]); }
 s.ball(8,8,5.6,5.6,M.slice(0,5),{bias:.2}); s.oval(8,8,2.8,2.8,"#2e2440"); s.oval(8.5,8,1.8,1.8,"#ef5a6a"); s.set(8,7,W);
 return finish(s);
}

/* ---------- worm: lava worm standing out of the ground; alt = the mound while it digs ---------- */
function worm(f){
 const s=new PX.Spr(28,32), w=[0,1,0,-1][f], L=R.lava;
 s.oval(13,29,11,2.4,"#3d2a26"); s.oval(13,28.6,8,1.6,"#2a1418");
 for(const [x,y,q] of [[12,26,6],[12+w*.5,21,5.8],[13+w,16,5.6],[15+w*1.5,11,6]])s.ball(x,y,q,4.4,L.slice(1),{bias:.2});
 for(const [x,y] of [[12,24],[12+w*.5,19],[13+w,14]])for(let i=-5;i<=5;i++)s.on(x+i,y+(i*i>12?-1:0),"#4a1c1c");
 const hx=17+w*1.5; s.ball(hx,8,6.4,6,L.slice(1),{bias:.25}); s.oval(hx+2.5,10,3.6,3.2,"#2a1418"); s.oval(hx+3,10.6,2,1.6,"#ffd27a");
 for(const [x,y] of [[-1,9],[1,7],[4,7],[6,9],[0,12],[3,13],[5,12]])s.set(hx+x,y,W);
 s.on(hx-2,4,"#fff2a8"); s.on(hx-1,4,OUT); s.on(hx+2,3,"#fff2a8"); s.on(hx+3,3,OUT);
 for(const [x,y] of [[2,27],[22,26],[24,28],[4,25]])s.set(x,y-(f%2),y%2?"#74503c":"#94704e");
 return finish(s);
}
function mound(f){ const s=new PX.Spr(26,12), L=R.lava;
 s.ball(13,11,10,[6,7,6,5][f],["#2a1e1e","#3d2a26","#563a30","#74503c"],{bias:.2,clip:(x,y)=>y>10}); for(const [x,y] of [[8,7],[9,8],[10,8],[12,6],[13,7],[14,7],[16,8],[17,9],[7,9]])s.on(x,y,(x+f)%3?L[3]:L[5]);
 for(const [x,y] of [[2,8],[5,4],[19,4],[23,7]])s.set(x,y-([0,1,2,1][(f+x)%4]),"#74503c"); return finish(s); }

/* ---------- mortar: fat toad with a cannon on its back ---------- */
function mortar(f,charge){
 const s=new PX.Spr(30,26), sq=[0,1,0,-1][f], T=R.moss, M=R.steel;
 s.capsule(9,15,charge?6:4,charge?4:5,4,charge?5:4.4,M.slice(1)); s.oval(charge?6:4,charge?3:4,3,1.8,"#1c1626"); if(charge)s.oval(6,3,2,1.2,"#ff8a3a");
 s.ball(15,18+sq*.5,10.4,6.6-sq*.5,T.slice(1),{bias:.2,clip:(x,y)=>y>23}); s.ball(20,20,6,3.6,["#8a8f48","#b8b868","#dcdc98"],{bias:.3,clip:(x,y)=>y>23});
 s.ball(17,11+sq*.5,3,3,T.slice(1),{bias:.3}); s.ball(24,12+sq*.5,3,3,T.slice(1),{bias:.3}); s.rect(17,10+sq*.5,3,2,"#f5d65a"); s.rect(24,11+sq*.5,3,2,"#f5d65a"); s.set(18,11+sq*.5,OUT); s.set(25,12+sq*.5,OUT);
 for(let x=15;x<27;x++)s.on(x,17+(x>24?-1:0),T[0]); for(const [x,y] of [[9,16],[12,20],[7,19]]){ s.on(x,y,"#b8b868"); s.on(x+1,y,"#b8b868"); }
 s.rect(6,23,5,2,T[2]); s.rect(19,23,5,2,T[3]);
 return finish(s);
}

/* ---------- cloud: thundercloud with a bad mood ---------- */
function cloud(f,charge){
 const s=new PX.Spr(30,24), dy=[0,1,1,0][f], C=charge?["#3a2a4a","#5a3a5e","#8a4a6e","#c46a86","#ffb8c8"]:["#2b3044","#3e465e","#596480","#8592ad","#c2cddd"];
 s.ball(8,11+dy,6,5,C); s.ball(22,11+dy,6,5,C); s.ball(14,7+dy,7,6,C,{bias:.25}); s.ball(15,12+dy,9,4.6,C,{bias:.1});
 s.rect(10,9+dy,3,3,W); s.rect(18,9+dy,3,3,W); s.rect(11,10+dy,2,2,OUT); s.rect(19,10+dy,2,2,OUT); s.line(9,7+dy,13,9+dy,OUT); s.line(21,7+dy,17,9+dy,OUT); s.rect(13,14+dy,5,1,OUT); s.set(12,15+dy,OUT); s.set(18,15+dy,OUT);
 const z=f%2?[8,20]:[10,22]; for(const x of z){ s.set(x,17+dy,"#fff2a8"); s.set(x-1,18+dy,"#f5d65a"); s.set(x,19+dy,"#fff2a8"); s.set(x-1,20+dy,"#f5d65a"); }
 return finish(s);
}

/* ---------- mirror: fairy in a looking glass ---------- */
function mirror(f){
 const s=new PX.Spr(28,28), dy=[0,1,1,0][f], w=[0,2,4,2][f], P=R.pink, G=R.gold;
 for(const d of [1,-1]){ s.poly([[14+d*5,12+dy],[14+d*12,5+dy+w],[14+d*13,11+dy+w*.5],[14+d*6,16+dy]],(x,y)=>(x+y)%4?"#c6ecf5":"#f4fdff"); s.poly([[14+d*5,15+dy],[14+d*10,17+dy+w*.5],[14+d*9,21+dy],[14+d*4,18+dy]],"#9fd8f4"); }
 s.oval(14,12+dy,7.6,9,G[2]); s.oval(13.5,11.5+dy,6.8,8.2,G[3]); s.oval(14,12+dy,5.6,7.2,(x,y)=>((x-y*.6+40)%9)<2.4?"#f4fdff":"#8fcbe0");
 s.ball(14,12+dy,3.8,4,P.slice(2),{bias:.35}); s.on(13,12+dy,OUT); s.on(16,12+dy,OUT); s.on(13,11+dy,OUT); s.on(16,11+dy,OUT); s.on(14,14+dy,"#7a2a5a"); s.on(15,14+dy,"#7a2a5a");
 s.rect(13,21+dy,3,4,G[2]); s.rect(13,25+dy,3,1,G[1]); s.set(14,2+dy,"#ff5470"); s.set(13,2+dy,"#ff9ec4"); s.set(14,1+dy,W);
 return finish(s);
}

/* ---------- bones: skeleton that gets up once more; alt = the heap ---------- */
function bones(f){
 const s=new PX.Spr(22,26), b=[0,1,0,1][f], B=["#6a5a7e","#a89cb8","#d8d0e0","#f4f0f8"], st=[[8,12],[9,11],[12,8],[11,9]][f];
 s.line(10,18+b,st[0]-1,23,B[1]); s.rect(st[0]-1,23,3,1,B[2]); s.line(12,18+b,st[1]+1,23,B[2]); s.rect(st[1]+1,23,3,1,B[3]);
 s.line(11,12+b,11,18+b,B[2]); for(const y of [13,15])s.rect(8,y+b,7,1,B[y===13?3:2]); s.rect(9,18+b,5,1,B[1]);
 s.line(8,13+b,4,16+b-(f%2)*2,B[1]); s.line(14,13+b,18,14+b+(f%2)*2,B[2]); s.set(19,13+b+(f%2)*2,B[3]); s.set(19,15+b+(f%2)*2,B[3]); s.set(3,17+b-(f%2)*2,B[2]);
 s.ball(11,6+b,6,5.2,B,{bias:.3}); s.rect(8,10+b,7,2,B[2]); for(const x of [9,11,13])s.on(x,11+b,OUT);
 s.rect(9,5+b,3,3,OUT); s.rect(14,5+b,2,3,OUT); s.set(10,6+b,"#ff5fa2"); s.set(14,6+b,"#ff5fa2"); s.set(10,5+b,"#ffb8d6"); s.on(12,9+b,OUT);
 return finish(s);
}
function heap(f){ const s=new PX.Spr(26,14), B=["#6a5a7e","#a89cb8","#d8d0e0","#f4f0f8"], j=[0,1,0,-1][f];
 s.line(3,12,11,9,B[1]); s.line(13,12,23,10,B[2]); s.line(5,9,10,12,B[3]); s.line(17,8,22,12,B[1]); s.rect(2,11,2,2,B[3]); s.rect(22,9,2,2,B[3]);
 s.ball(13+j*.5,7,4.8,4.2,B,{bias:.3}); s.rect(11+j*.5,6,2,2,OUT); s.rect(15+j*.5,6,2,2,OUT); if(f%2){ s.set(11+j*.5,6,"#ff5fa2"); s.set(15+j*.5,6,"#ff5fa2"); } return finish(s); }

/* ---------- sentinel: core guard with four cannons ---------- */
function sentinel(f,charge){
 const s=new PX.Spr(36,36), dy=[0,1,1,0][f], M=["#241a33","#3a2a4e","#5a4470","#8a6ca0","#c0a4d0"], c=17.5, y=17+dy;
 for(const [x,yy,w,h] of [[14,1,8,6],[14,28,8,6],[1,14,6,8],[29,14,6,8]]){ s.rect(x,yy+dy*(1),w,h,M[2]); s.rect(x,yy+dy,w,1,M[4]); s.rect(x,yy+dy+h-1,w,1,M[0]); }
 s.rect(16,0+dy,4,3,M[1]); s.rect(16,32+dy,4,3,M[1]); s.rect(0,16+dy,3,4,M[1]); s.rect(33,16+dy,3,4,M[1]);
 s.poly([[11,5+dy],[25,5+dy],[31,11+dy],[31,24+dy],[25,30+dy],[11,30+dy],[5,24+dy],[5,11+dy]],(x,yy)=>x+yy-dy<26?M[4]:x+yy-dy<40?M[3]:M[2]);
 s.oval(c+.5,y+.5,8.5,8.5,M[0]); s.ball(c+.5,y+.5,6.6,6.6,charge?["#ff5470","#ff9ec4","#ffd6e6","#ffffff"]:["#5a1a2a","#8f2238","#c4304a","#ff5470","#ff9aa2"],{bias:.3});
 s.rect(17,14+dy,3,8,charge?W:"#2e0f1a"); s.set(14,13+dy,W); s.set(15,13+dy,W);
 for(const [x,yy] of [[9,9],[26,9],[9,25],[26,25]])s.rect(x,yy+dy,2,2,"#f5d65a");
 return finish(s);
}

/* the same jelly and bat in the colours of each chapter */
const SKINS=[["slime","bat"],["gold","cyan"],["bee","red"],["ice","purple"],["pink","fire"],["metal","gold"],["lava","stone"],["purple","slime"],["crystal","gold"],["white","crystal"],["red","pink"],["purple","red"]];

const GEN={
 slime:(f,skin)=>jelly(f,{W:22,H:18,rx:7,ry:5.4,hop:3,ramp:R[skin||"slime"]}),
 mini:f=>jelly(f,{W:14,H:13,rx:4.6,ry:3.7,hop:2,ramp:R.cyan,small:true}),
 splitter:f=>jelly(f,{W:24,H:20,rx:8.4,ry:6.4,hop:3,ramp:R.cyan,nucleus:true}),
 spitter:f=>spitter(f,false),
 bat:(f,skin)=>bat(f,R[skin||"bat"]),
 volt, snail, icer, cog, worm, mirror, bones,
 drummer:f=>drummer(f), toybox:f=>toybox(f), mortar:f=>mortar(f), cloud:f=>cloud(f), sentinel:f=>sentinel(f),
 shroom, bee, drone, ghost, brute, runner, spider,
};
PX.monTypes=Object.keys(GEN);
const CHARGE={spitter:()=>spitter(0,true),drummer:()=>drummer(0,true),toybox:()=>toybox(0,true),mortar:()=>mortar(0,true),cloud:()=>cloud(0,true),sentinel:()=>sentinel(0,true)}, ALT={worm:mound,bones:heap};
PX.mon=function(type,stage){
 const skin=stage>0&&(type==="slime"||type==="bat")?SKINS[stage][type==="slime"?0:1]:"";
 return PX.cache("mon:"+type+skin,()=>{
   const g=GEN[type]||GEN.slime, o={move:[0,1,2,3].map(f=>g(f,skin))};
   if(CHARGE[type])o.charge=CHARGE[type]();
   if(ALT[type])o.alt=[0,1,2,3].map(f=>ALT[type](f));
   return o;
 });
};
})();
