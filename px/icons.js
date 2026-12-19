/* SD 서바이버 · UI 아이콘 (16x16 도트 + 외곽선 = 18x18)
   PX.icon(name) -> canvas · PX.iconUrl(name) -> data URL (메뉴용) */
(function(){
"use strict";
const PX=window.PX, R=PX.R, W="#ffffff", OUT=PX.OUT, Spr=PX.Spr;
const S=()=>new Spr(16,16);
const fin=s=>PX.toCanvas(s.outline());
const F=R.fire, G=R.gold, M=R.metal, C=R.cyan, P=R.purple, Rd=R.red, Gr=R.grass, I=R.ice, Wd=R.wood, Wh=R.white, K=R.crystal;

function ring(s,cx,cy,r,w,c){ for(let y=0;y<16;y++)for(let x=0;x<16;x++){ const d=Math.hypot(x+.5-cx,y+.5-cy); if(d<=r&&d>r-w)s.set(x,y,typeof c==="function"?c(x,y):c); } return s; }
function star(s,cx,cy,ro,ri,col,rot=-Math.PI/2){ const pts=[]; for(let i=0;i<10;i++){ const a=rot+i*Math.PI/5, r=i%2?ri:ro; pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]); } s.poly(pts,col); return s; }
function heartShape(s,ramp,ox=0,oy=0,sc=1){
 const cx=8+ox, cy=7+oy, inside=(x,y)=>{ const X=(x-cx)/sc, Y=(y-cy)/sc;
   return Math.hypot(X+3.4,Y+1.6)<=4.1||Math.hypot(X-3.4,Y+1.6)<=4.1||(Y>=-1.2&&Y<=7.5&&Math.abs(X)<=7.4-(Y+1.2)*.85); };
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){ if(!inside(x+.5,y+.5))continue; const X=(x+.5-cx)/sc, Y=(y+.5-cy)/sc;
   s.set(x,y, (X>2.5&&Y>0)||Y>4?ramp[2]:(Math.hypot(X+3.6,Y+2.4)<1.6?ramp[5]:ramp[4])); }
 s.set(Math.round(cx-4*sc),Math.round(cy-3*sc),W);
 return s; }
function plusBadge(s,x,y,c,cd){ s.rect(x+1,y,2,4,c); s.rect(x,y+1,4,2,c); s.set(x+1,y+3,cd); s.set(x+2,y+3,cd); return s; }

const DEF={
 heat(){ const s=S(); s.ball(8,10,5.6,5.2,F.slice(1),{bias:.25}); s.poly([[3,9],[6,3],[7,6],[9,0],[12,6],[13,9]],(x,y)=>y<4?F[4]:F[3]);
   s.ball(8,11,2.8,2.8,[F[4],F[5],W],{bias:.4}); return s; },
 arc(){ const s=S(); s.poly([[10,0],[3,9],[7.5,9],[5,16],[13.5,6],[9,6],[12,0]],(x,y)=>x<7?G[5]:x<10?G[4]:G[3]); s.line(9,2,6,7,W); return s; },
 acid(){ const s=S(); s.rect(6,1,4,1,M[4]); s.rect(6,2,4,4,"#6a7898"); s.rect(7,2,1,4,"#b8c4dc");
   s.ball(8,10.5,6,5.2,["#2a3048","#3a4462","#56648a"],{bias:.3});
   for(let y=8;y<16;y++)for(let x=0;x<16;x++)if(s.get(x,y))s.set(x,y,y===8?R.slime[5]:x<6?R.slime[4]:x<10?R.slime[3]:R.slime[2]);
   s.set(5,11,R.slime[5]); s.set(9,13,W); s.set(4,7,"#c8d4ec"); return s; },
 area(){ const s=S(); ring(s,8,8,7.5,1.6,(x,y)=>x+y<14?C[4]:C[3]); s.ball(8,8,2.6,2.6,C.slice(2),{bias:.3});
   [[1,1,4,4],[14,1,11,4],[1,14,4,11],[14,14,11,11]].forEach(([a,b,c,d])=>s.line(a,b,c,d,C[5])); return s; },
 armor(){ const s=S(); s.poly([[1.5,1.5],[14.5,1.5],[14.5,8],[8,15.5],[1.5,8]],(x,y)=>x<8?M[4]:M[3]); s.poly([[3.5,3.5],[12.5,3.5],[12.5,7.5],[8,13],[3.5,7.5]],(x,y)=>x<8?K[3]:K[2]);
   s.rect(7,4,2,8,G[4]); s.rect(4,6,8,2,G[4]); s.set(7,4,W); return s; },
 blade(){ const s=S(), L=["#2a4a1a","#447a2a","#74b04a","#a8e06a","#e0ffc0"];
   for(let i=0;i<3;i++){ const a=i/3*Math.PI*2-Math.PI/2, tx=8+Math.cos(a)*7.5, ty=8+Math.sin(a)*7.5, sx=8+Math.cos(a+1)*4.5, sy=8+Math.sin(a+1)*4.5;
     s.poly([[8,8],[tx,ty],[sx,sy]],(x,y)=>Math.hypot(x-8,y-8)>4.6?L[4]:L[2]); }
   s.ball(8,8,2.2,2.2,[G[1],G[2],G[3],G[4]]); return s; },
 bomb(){ const s=S(); s.ball(7,10,5.6,5.4,["#1c1626","#2e2440","#4a3a5e","#6a5a80"],{bias:.25}); s.set(5,8,"#9a8ab0"); s.set(4,9,"#7a6a96");
   s.rect(6,3,3,2,M[3]); s.line(8,3,10,1,"#d6a46a"); s.set(11,0,"#fff2a8"); s.set(12,1,F[4]); s.set(11,2,F[3]); s.set(10,0,F[4]); return s; },
 chest(){ const s=S(); s.rect(1,8,14,7,Wd[2]); s.rect(1,8,14,1,Wd[1]); s.rect(1,3,14,5,Wd[3]); s.rect(1,3,14,1,Wd[4]); s.rect(2,2,12,1,Wd[3]);
   [1,7,13].forEach(x=>{ s.rect(x,2,2,13,G[2]); s.rect(x,2,1,13,G[3]); }); s.rect(6,7,4,4,G[3]); s.rect(7,8,2,2,"#3a2420"); s.set(6,7,G[5]); s.set(3,4,W); return s; },
 cooldown(){ const s=S(); s.rect(6,0,4,2,G[3]); s.rect(7,2,2,1,G[2]); s.ball(8,9.5,6.4,6.2,[G[1],G[2],G[3],G[4]],{bias:.2});
   s.ball(8,9.5,4.8,4.6,[Wh[2],Wh[3],Wh[4],Wh[5]],{bias:.4}); s.line(8,9,8,6,OUT); s.line(8,10,10,10,"#d9573b"); s.set(8,9,OUT);
   [[8,5],[12,9],[8,14],[4,9]].forEach(([x,y])=>s.on(x,y,Wh[1])); return s; },
 crit(){ const s=S(); ring(s,8,8,6.8,1.6,Rd[4]); ring(s,8,8,3.4,1.2,Rd[3]);
   s.rect(7,0,2,4,W); s.rect(7,12,2,4,W); s.rect(0,7,4,2,W); s.rect(12,7,4,2,W); s.rect(7,7,2,2,Rd[5]); return s; },
 dash(){ const s=S(); [[2,3,9],[0,7,12],[3,11,8]].forEach(([x,y,w])=>{ s.rect(x,y,w,2,C[3]); s.rect(x+w-2,y,2,2,C[5]); s.rect(x,y,2,2,C[2]); });
   s.poly([[11,3],[16,8],[11,13],[12,8]],(x,y)=>y<8?C[5]:C[4]); return s; },
 duplicate(){ const s=S(); s.ball(11,5,4.4,4.4,K.slice(1),{bias:.3}); s.ball(5,11,4.4,4.4,F.slice(1),{bias:.3}); s.set(4,8,W); s.set(9,4,W); return s; },
 endless(){ const s=S(); ring(s,4.5,8,4.2,1.8,(x,y)=>y<8?P[5]:P[4]); ring(s,11.5,8,4.2,1.8,(x,y)=>y<8?P[5]:P[3]); s.rect(7,6,2,4,P[4]); s.set(3,5,W); return s; },
 "equip-weapon"(){ const s=S(); s.line(3,12,13,2,M[5]); s.line(4,12,13,3,M[3]); s.line(2,11,5,14,G[3]); s.line(2,10,6,14,G[2]);
   s.rect(1,14,2,2,Wd[2]); s.set(0,15,Wd[1]); s.set(13,2,W); s.set(12,2,M[5]); return s; },
 "equip-armor"(){ const s=S(); s.poly([[1,3],[5,1],[11,1],[15,3],[13,7],[12,15],[4,15],[3,7]],(x,y)=>x<8?(y<6?M[5]:M[4]):(y<6?M[4]:M[3]));
   s.rect(6,1,4,2,M[2]); s.line(8,3,8,14,G[3]); s.rect(4,9,8,1,G[3]); s.set(3,3,W); return s; },
 "equip-boots"(){ const s=S(); s.rect(3,1,6,10,Wd[2]); s.rect(3,1,2,10,Wd[3]); s.rect(3,10,11,4,Wd[1]); s.rect(3,10,9,2,Wd[2]); s.rect(3,14,12,2,"#2e2440");
   s.rect(3,1,6,1,Wd[4]); s.rect(3,6,6,1,G[3]); s.set(13,11,Wd[3]); return s; },
 "equip-amulet"(){ const s=S(); s.line(2,0,7,6,G[2]); s.line(14,0,9,6,G[2]); s.line(3,0,7,5,G[4]); s.ball(8,10,4.6,4.6,[G[1],G[2],G[3],G[4]],{bias:.2});
   s.ball(8,10,3,3,K.slice(2),{bias:.4}); s.set(7,9,W); return s; },
 "equip-ring"(){ const s=S(); ring(s,8,10.5,5,2,(x,y)=>x<8?G[4]:G[2]); s.poly([[8,0],[12,3.5],[8,7],[4,3.5]],(x,y)=>x<8?Rd[5]:Rd[3]); s.set(7,2,W); return s; },
 evo(){ const s=S(); star(s,8,8.5,8,3.6,(x,y)=>x+y<14?G[5]:G[3]); s.ball(8,8.5,2.4,2.4,[G[4],G[5],W]); return s; },
 frost(){ const s=S(), c=I[4], d=I[2];
   for(let i=0;i<6;i++){ const a=i*Math.PI/3+Math.PI/2, x1=8+Math.cos(a)*7.4, y1=8+Math.sin(a)*7.4; s.line(8,8,x1,y1,c);
     const bx=8+Math.cos(a)*4.6, by=8+Math.sin(a)*4.6; s.line(bx,by,bx+Math.cos(a+.9)*2.2,by+Math.sin(a+.9)*2.2,d); s.line(bx,by,bx+Math.cos(a-.9)*2.2,by+Math.sin(a-.9)*2.2,d); }
   s.rect(7,7,2,2,W); return s; },
 gem(){ const s=S(); s.poly([[8,0],[15,6],[8,16],[1,6]],(x,y)=>x<8?(y<6?C[5]:C[3]):(y<6?C[4]:C[2])); s.line(1,6,15,6,C[5]); s.set(5,3,W); s.set(4,4,W); return s; },
 goldpouch(){ const s=S(); s.ball(8,10,6.6,5.6,Wd.slice(1),{bias:.2}); s.rect(5,2,6,3,Wd[3]); s.rect(4,1,8,1,Wd[4]); s.rect(4,5,8,1,Wd[1]);
   s.ball(8,10.5,2.6,2.6,[G[2],G[3],G[4],G[5]]); s.set(8,10,G[1]); s.set(4,8,Wd[5]); return s; },
 gravity(){ const s=S(); s.ball(8,8,6.8,6.8,["#0a0414","#1e1230","#341f52","#4f2f78","#7244a0","#9a6cc4"],{bias:-.1});
   s.ball(8,8,3,3,["#05020a","#0a0414"]); for(let x=0;x<16;x++){ const y=Math.round(8+Math.sin((x/15)*Math.PI*2)*.2+(x-8)*-.25); s.set(x,y,P[5]); } s.set(4,4,W); return s; },
 heart(){ return heartShape(S(),Rd); },
 leech(){ const s=S(); s.poly([[8,0],[13,8],[13,11],[11,14],[5,14],[3,11],[3,8]],(x,y)=>x<6?Rd[5]:x<10?Rd[4]:Rd[3]); s.ball(8,10.5,5,4,Rd.slice(2),{bias:.2});
   s.set(5,9,W); s.set(5,10,Rd[5]); s.line(10,3,13,0,Gr[4]); s.rect(12,1,3,2,Gr[5]); s.set(14,3,Gr[3]); return s; },
 luck(){ const s=S(), L=Gr;
   [[5,5],[11,5],[5,11],[11,11]].forEach(([x,y])=>s.ball(x,y,3.6,3.6,L.slice(2),{bias:.25}));
   s.rect(7,7,2,2,L[2]); s.line(9,10,13,15,L[1]); s.set(4,4,L[5]); return s; },
 magnet(){ const s=S();
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){ const d=Math.hypot(x+.5-8,y+.5-8); if(y>=8&&d<=7&&d>=3)s.set(x,y,x<8?Rd[4]:Rd[3]); }
   s.rect(1,2,4,6,Rd[4]); s.rect(11,2,4,6,Rd[3]); s.rect(1,1,4,3,M[5]); s.rect(11,1,4,3,M[4]); s.set(2,5,Rd[5]); return s; },
 maxhp(){ const s=heartShape(S(),Rd,-1,1,.85); plusBadge(s,11,0,"#7ee87a","#3a8a3a"); s.rect(12,0,2,1,"#b8f0b0"); return s; },
 medkit(){ const s=S(); s.rect(5,1,6,3,M[3]); s.rect(6,2,4,2,null); s.rect(1,4,14,11,Wh[4]); s.rect(1,4,14,1,W); s.rect(1,13,14,2,Wh[2]);
   s.rect(6,6,4,7,Rd[4]); s.rect(4,8,8,3,Rd[4]); s.rect(6,6,1,7,Rd[5]); return s; },
 meteor(){ const s=S(); s.line(0,0,8,8,F[3]); s.line(1,0,9,8,F[4]); s.line(0,2,7,9,F[2]); s.line(3,0,10,7,F[4]);
   s.ball(10.5,10.5,4.8,4.8,["#2a1418","#4a2a2a","#74403a","#a8604a","#d68a5a"],{bias:.2}); s.set(9,9,F[5]); s.set(12,12,"#3a1e1e"); return s; },
 missile(){ const s=S(); s.poly([[13,0],[16,0],[16,3],[7,12],[4,9]],(x,y)=>x+y<14?M[5]:M[4]); s.poly([[13,0],[16,0],[16,3]],Rd[4]);
   s.poly([[4,7],[1,8],[3,10]],Rd[3]); s.poly([[7,11],[6,14],[8,12]],Rd[3]); s.rect(1,12,3,3,F[3]); s.set(0,15,F[4]); s.set(2,13,F[5]); s.set(11,4,K[3]); return s; },
 orbit(){ const s=S(); ring(s,8,8,6.6,1,K[2]); s.ball(8,8,2.4,2.4,[F[3],F[4],F[5]]);
   [[8,1.6],[13.6,11],[2.4,11]].forEach(([x,y])=>s.ball(x,y,2.4,2.4,K.slice(2),{bias:.3})); return s; },
 power(){ const s=S(), Sk=R.skin; s.ball(8,7,6,5.4,Sk.slice(1),{bias:.25}); for(let x=4;x<13;x+=3)s.line(x,3,x,6,Sk[1]);
   s.rect(3,11,10,4,Rd[3]); s.rect(3,11,10,1,Rd[5]); s.rect(3,14,10,1,Rd[1]); s.line(5,8,10,8,Sk[2]); return s; },
 prism(){ const s=S(); const rb=["#ef5a6a","#f08f4f","#f5d65a","#5aa84f","#3f74b8","#7244a0"];
   rb.forEach((c,i)=>s.line(9,8,16,4+i*1.4,c)); s.line(0,9,7,8,W);
   s.poly([[7,1],[13,13],[1,13]],(x,y)=>x<6?I[5]:x<9?I[4]:I[3]); s.line(7,2,4,11,W); return s; },
 regen(){ const s=heartShape(S(),Gr,-1,1,.85); plusBadge(s,11,0,"#fff2a8","#b07a1a"); return s; },
 skull(){ const s=S(); s.ball(8,7,7,6.4,Wh.slice(1),{bias:.3}); s.rect(4,11,8,4,Wh[3]); s.rect(4,14,8,1,Wh[1]);
   s.rect(3,6,4,4,OUT); s.rect(9,6,4,4,OUT); s.set(4,7,Rd[4]); s.set(10,7,Rd[4]); s.set(7,10,OUT); s.set(8,10,OUT);
   s.set(6,13,Wh[1]); s.set(8,13,Wh[1]); s.set(10,13,Wh[1]); return s; },
 sonic(){ const s=S(); s.rect(0,6,3,4,C[3]); s.poly([[2,6],[6,2],[6,14],[2,10]],C[4]);
   [[6,4],[9,6.5],[12,9]].forEach(([r,w],i)=>{ for(let y=0;y<16;y++)for(let x=7;x<16;x++){ const d=Math.hypot(x+.5-4,y+.5-8); if(d<=r+4.5&&d>r+3.2&&Math.abs(y+.5-8)<(r+4)*.75)s.set(x,y,i===1?C[5]:C[4]); } });
   return s; },
 speed(){ const s=S(); s.rect(4,2,5,9,K[3]); s.rect(4,2,2,9,K[4]); s.rect(4,10,10,3,K[2]); s.rect(4,10,8,1,K[3]); s.rect(4,13,11,2,"#2e2440");
   s.rect(4,2,5,1,K[5]); s.poly([[0,3],[4,4],[4,8],[1,6]],W); s.poly([[0,6],[4,7],[4,9],[1,9]],Wh[3]); return s; },
 story(){ const s=S(); s.poly([[0,3],[7,4],[7,15],[0,14]],(x,y)=>x<1?Wh[2]:Wh[5]); s.poly([[9,4],[16,3],[16,14],[9,15]],(x,y)=>x>14?Wh[2]:Wh[4]);
   s.rect(7,4,2,11,Wd[2]); for(let y=6;y<13;y+=2){ s.line(2,y,5,y+.3,Wh[2]); s.line(10,y+.3,14,y,Wh[1]); } s.rect(7,1,2,4,Rd[4]); return s; },
 thorns(){ const s=S(); s.capsule(2,13,14,3,1.6,1.6,Gr.slice(1));
   [[4,10,1,8],[7,8,6,5],[10,7,13,8],[12,5,12,1],[6,11,8,14]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#d6e8a0")); s.poly([[0,3],[3,0],[3,3]],Gr[5]); return s; },
 whip(){ const s=S();
   for(let t=0;t<=1;t+=.02){ const x=1+t*14, y=13-Math.sin(t*Math.PI)*9+t*-2; s.set(x,y,t<.3?Wd[3]:Gr[3]); s.set(x,y+1,t<.3?Wd[2]:Gr[2]); }
   [[6,4],[10,3],[13,5]].forEach(([x,y])=>{ s.set(x,y,Gr[5]); s.set(x+1,y,Gr[4]); s.set(x,y-1,Gr[4]); }); s.rect(0,12,3,3,Wd[2]); return s; },
 mail(){ const s=S(); s.rect(0,3,16,11,Wh[4]); s.rect(0,12,16,2,Wh[2]); s.rect(14,3,2,11,Wh[2]);
   for(let i=0;i<8;i++){ s.set(i,3+i*.75,Wh[1]); s.set(15-i,3+i*.75,Wh[1]); } s.rect(0,3,16,1,Wh[5]);
   s.ball(12.5,4,3,3,Rd.slice(2),{bias:.3}); s.set(11,3,W); return s; },
 notice(){ const s=S(); s.poly([[1,6],[5,6],[13,1],[13,14],[5,10],[1,10]],(x,y)=>x<5?Wh[3]:y<6?G[4]:G[3]);
   s.rect(1,6,4,4,Wh[4]); s.rect(13,1,2,14,G[2]); s.rect(3,10,3,5,Wh[2]); s.set(7,5,W); s.set(9,4,G[5]); return s; },
 coupon(){ const s=S(); s.poly([[0,3],[16,3],[16,6],[14,8],[16,10],[16,13],[0,13],[0,10],[2,8],[0,6]],(x,y)=>x<6?P[4]:P[3]);
   for(let y=4;y<13;y+=2)s.set(6,y,P[1]); s.rect(8,6,6,1,W); s.rect(8,9,4,1,P[5]); s.ball(3,8,1.4,1.4,[G[3],G[4],G[5]]); return s; },
 admin(){ const s=S(); ring(s,8,8,7.4,2.4,(x,y)=>x+y<15?M[4]:M[3]);
   for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; s.rect(Math.round(8+Math.cos(a)*7)-1,Math.round(8+Math.sin(a)*7)-1,2,2,M[3]); }
   s.ball(8,8,3.2,3.2,G.slice(2),{bias:.3}); s.set(7,7,W); return s; },
 reroll(){ const s=S(); ring(s,8,8,7,2.6,(x,y)=>x+y<15?Gr[5]:Gr[3]);
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){ if((x>7&&y<8&&y>4)||(x<8&&y>7&&y<11))s.set(x,y,null); }
   s.poly([[9,8],[16,8],[12.5,12]],Gr[3]); s.poly([[0,8],[7,8],[3.5,4]],Gr[5]); return s; },
 skip(){ const s=S(); s.poly([[1,2],[7,8],[1,14]],(x,y)=>y<8?I[4]:I[2]); s.poly([[7,2],[13,8],[7,14]],(x,y)=>y<8?I[4]:I[2]); s.rect(13,2,2,12,I[3]); s.set(2,5,W); s.set(8,5,W); return s; },
 quiz(){ const s=S(); s.ball(8,8,7.6,7.6,P.slice(1),{bias:.25});
   [[5,4],[6,3],[7,3],[8,3],[9,3],[10,4],[10,5],[10,6],[9,7],[8,8],[7,9],[7,10]].forEach(([x,y])=>{ s.set(x,y,G[5]); s.set(x,y+1,G[4]); });
   s.rect(7,12,2,2,G[5]); s.set(5,5,G[4]); return s; },
 xp(){ const s=S(); star(s,8,8.5,7.6,3.4,(x,y)=>x+y<14?C[5]:C[3]); s.ball(8,8.5,2,2,[C[4],C[5],W]); return s; },
};
const cache={};
PX.icon=n=>cache[n]||(cache[n]=DEF[n]?fin(DEF[n]()):null);
PX.iconUrl=n=>{ const c=PX.icon(n); return c?PX.url("icon:"+n,c,4):null; };
PX.iconNames=Object.keys(DEF);
})();
/* 타이틀·메뉴 배경: 실험실 바닥 위에 영웅 3명과 몬스터 무리 (240x135 도트) */
(function(){
const PX=window.PX;
PX.keyArt=function(withHeroes=true){ return PX.cache("keyart"+(withHeroes?"":"-noheroes"),()=>{
 const W=240,H=135, c=document.createElement("canvas"); c.width=W; c.height=H; const g=c.getContext("2d"); g.imageSmoothingEnabled=false;
 const fl=PX.floor(0); g.drawImage(fl.canvas,fl.size/2-W/2-40,fl.size/2-H/2+10,W,H,0,0,W,H);
 const put=(cv,x,y,flip)=>{ if(!cv)return; g.save(); if(flip){ g.translate(x+cv.width/2,0); g.scale(-1,1); g.drawImage(cv,-cv.width/2|0,y-cv.height|0); } else g.drawImage(cv,x-cv.width/2|0,y-cv.height|0); g.restore(); };
 const shadow=(x,y,w)=>{ g.fillStyle="rgba(8,4,16,.4)"; for(let j=0;j<3;j++){ const hw=Math.round(w/2*Math.sqrt(1-((j-1)/1.5)**2)); g.fillRect(x-hw,y-1+j,hw*2,1); } };
 const props=PX.stageProps(0); const pr=id=>(props.find(p=>p.id===id)||props[0]).frames[0];
 [[18,52,"canister"],[226,58,"canister"],[40,128,"crate"],[206,126,"crystal"],[14,96,"crystal"],[232,98,"console"]].forEach(([x,y,id])=>{ shadow(x,y,12); put(pr(id),x,y); });
 const B=PX.boss(0).attack; shadow(120,62,40); put(B,120,62);
 const mons=[["slime",70,74],["slime",168,80],["bat",88,44],["bat",156,40],["drone",196,64],["mini",58,94],["brute",182,108],["spitter",52,116],["runner",210,90],["slime",100,90],["mini",146,92],["ghost",34,70]];
 mons.forEach(([t,x,y],i)=>{ const m=PX.mon(t); const fly=t==="bat"||t==="drone"||t==="ghost"; shadow(x,y,10); put(m.move[i%4],x,y-(fly?6:0),x>120); });
 const heroes=[["bolt",100,124],["hangyeol",120,128],["lumi",140,124]];
 if(withHeroes)heroes.forEach(([id,x,y],i)=>{ shadow(x,y,14); put(PX.hero(id).run[i*2%6],x,y,x>120); });
 // vignette
 const v=g.getImageData(0,0,W,H), d=v.data;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){ const dx=(x-W/2)/(W/2), dy=(y-H/2)/(H/2), k=Math.max(0,Math.hypot(dx*.9,dy)-.55); const f=1-Math.min(.6,k*.9); const i=(y*W+x)*4; d[i]*=f; d[i+1]*=f; d[i+2]*=f; }
 g.putImageData(v,0,0);
 return c; }); };
PX.keyArtUrl=(withHeroes=true)=>withHeroes?PX.url("keyart",PX.keyArt(),4):PX.url("keyart-noheroes",PX.keyArt(false),4);
})();
