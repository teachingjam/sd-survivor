/* SD 서바이버 · 맵 12종 (바닥 + 장식물 + 장애물)
   PX.floor(i)       -> {canvas, size, artR}  경기장 바닥 전체(도트 1칸 = 월드 3px)
   PX.stageProps(i)  -> [{id, frames, block, r, n}]  세워진 물체(깊이 정렬해서 그림)
   작은 장식(풀·돌·균열·웅덩이)은 바닥에 미리 구워 넣는다. */
(function(){
"use strict";
const PX=window.PX, R=PX.R, OUT=PX.OUT, W="#ffffff", FB=PX.FB, Spr=PX.Spr;
const ART_R=500, PAD=70, SIZE=(ART_R+PAD)*2;

/* ---------- noise ---------- */
function hash(x,y,s){ let h=(x*374761393+y*668265263+s*1442695041)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
function vnoise(x,y,s){ const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm(x,y,s){ return vnoise(x,y,s)*.6+vnoise(x*2.1,y*2.1,s+7)*.28+vnoise(x*4.3,y*4.3,s+13)*.12; }
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]].map(r=>r.map(v=>(v+.5)/16-.5));
const pick=(ramp,v,x,y,dith=.9)=>{ let i=Math.floor(v*ramp.length+BAYER[y&3][x&3]*dith); return ramp[i<0?0:i>=ramp.length?ramp.length-1:i]; };

/* ---------- small baked decals ---------- */
function tuft(r,ramp){ const s=new Spr(7,6), c=ramp;
 [[1,5,1,2],[3,5,3,0],[5,5,6,2],[2,5,2,1],[4,5,4,1]].forEach(([x0,y0,x1,y1],i)=>s.line(x0,y0,x1,y1,c[i%2?c.length-1:c.length-2]));
 return s; }
function flower(col){ const s=new Spr(3,4); s.set(1,0,col); s.set(0,1,col); s.set(2,1,col); s.set(1,1,"#fff2a8"); s.set(1,2,"#447a42"); s.set(1,3,"#2d5e3a"); return s; }
function pebble(ramp,big){ const s=new Spr(big?6:4,big?4:3); s.oval(big?3:2,big?2:1.5,big?2.6:1.6,big?1.6:1.1,(x,y,nx,ny)=>ny<-.2&&nx<.3?ramp[3]:ny>.3?ramp[1]:ramp[2]); return s.outline(ramp[0]); }
function puddle(ramp,rx,ry,r){ const s=new Spr(rx*2+4,ry*2+4);
 s.oval(rx+2,ry+2,rx,ry,(x,y,nx,ny)=>{ const d=Math.hypot(nx,ny)+(r()-.5)*.18; return d>.82?ramp[1]:d>.5?ramp[2]:(nx<-.2&&ny<-.1?ramp[4]:ramp[3]); });
 return s; }
function crack(len,c,c2,r){ const s=new Spr(len+4,len+4); let x=2,y=2+r()*3|0;
 for(let i=0;i<len;i++){ s.set(x,y,c); if(c2)s.set(x,y+1,c2); x++; if(r()<.45)y+=r()<.5?1:-1; if(y<1)y=1; } return s; }
function bones(){ const s=new Spr(9,5),b="#d6d0c0",d="#8a8478";
 s.line(1,1,7,3,b); s.set(0,0,b); s.set(0,2,b); s.set(8,2,b); s.set(8,4,b); s.set(1,2,d); s.set(7,4,d);
 s.set(3,4,b); s.set(4,4,b); s.set(5,4,d); return s.outline("#2a2430"); }
function leaf(c1,c2){ const s=new Spr(4,3); s.set(0,1,c1); s.set(1,0,c1); s.set(1,1,c2); s.set(2,1,c2); s.set(2,2,c1); s.set(3,2,c2); return s; }
function sparkleDot(c){ const s=new Spr(3,3); s.set(1,0,c); s.set(0,1,c); s.set(2,1,c); s.set(1,2,c); s.set(1,1,W); return s; }

/* ---------- plate / tile helpers ---------- */
function plates(fb,x,y,size,cols,rnd,inside,detail){
 for(let py=0;py<SIZE;py+=size)for(let px=0;px<SIZE;px+=size){
   const t=cols.tints[rnd()*cols.tints.length|0];
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){ const X=px+i,Y=py+j; if(!inside(X,Y))continue;
     let c=t[1]; const n=hash(X,Y,3);
     if(n<.05)c=t[0]; else if(n>.95)c=t[2];
     if(i===0||j===0)c=cols.seam; else if(i===1||j===1)c=cols.lit; else if(i===size-1||j===size-1)c=cols.shade;
     fb.set(X,Y,c); }
   if(detail)detail(px,py,rnd);
 }
}

/* ---------- prop sprites ---------- */
function P(spr){ return PX.toCanvas(spr.outline()); }
function canister(f,liq){ const s=new Spr(12,22), M=R.metal;
 s.rect(1,0,10,1,M[4]); s.rect(1,1,10,1,M[3]); s.rect(1,2,10,1,M[2]);
 const top=6+(f%2);
 for(let y=3;y<17;y++)for(let x=1;x<11;x++)s.set(x,y,y<top?(x===3?"#5c6a8a":"#2a3048"):y===top?liq[5]:liq[[1,2,3,3,4,4,3,2,1,0][x-1]]);
 for(let y=4;y<16;y++)s.set(3,y,y>=top+1?liq[5]:"#6a7898");
 [[6,14-(f*3)%8],[8,12-(f*2)%6]].forEach(([x,y])=>{ if(y>top)s.set(x,y,liq[5]); });
 s.rect(0,17,12,1,M[4]); s.rect(0,18,12,1,M[3]); s.rect(0,19,12,2,M[2]);
 s.set(5,19,f%2?"#ffd27a":"#d9573b"); return P(s); }
function crate(ramp){ const s=new Spr(16,15), w=ramp||R.wood;
 for(let y=0;y<15;y++)for(let x=0;x<16;x++){ let c=y<5?(y===0?w[4]:(x%5===0?w[2]:w[3])):((y===5||(y-6)%3===2)?w[1]:w[2]);
   if((x<2||x>13)&&(y<2||y>12))c=R.metal[3]; s.set(x,y,c); }
 s.line(2,6,13,13,w[3]); return P(s); }
function crystals(ramp,glowF){ const s=new Spr(18,19), C=ramp;
 s.shard(3,17,4,9,-1,C); s.shard(14,17,4,12,1,C); s.shard(8.5,18,6,17,0,C);
 if(glowF!=null){ s.on(8,3+glowF%2,W); }
 return P(s); }
function rock(ramp,w,h,seed){ const s=new Spr(w+2,h+2), r=PX.rng(seed);
 s.ball(w/2+1,h/2+1.5,w/2,h/2,ramp.slice(1),{bias:.2});
 for(let i=0;i<4;i++){ const x=2+r()*(w-3)|0, y=2+r()*(h-3)|0; s.on(x,y,ramp[1]); s.on(x+1,y,ramp[ramp.length-1]); }
 return P(s); }
function deadTree(bark,seed){ const s=new Spr(26,34), r=PX.rng(seed), b=bark;
 s.capsule(13,33,13,14,3.4,2.2,b.slice(1));
 s.capsule(13,20,5,10,1.8,1,b.slice(1)); s.capsule(5,10,3,4,1,.8,b.slice(1));
 s.capsule(13,17,21,8,1.8,1,b.slice(1)); s.capsule(21,8,24,3,1,.7,b.slice(1));
 s.capsule(13,14,14,2,1.4,.7,b.slice(1));
 s.rect(8,32,11,2,b[1]); s.set(7,33,b[2]); s.set(19,33,b[2]);
 return P(s); }
function bigShroom(cap,f){ const s=new Spr(26,30), C=cap;
 s.capsule(13,29,13,15,3.6,3,["#8f744c","#b39762","#d2b87e","#efdcaa"]);
 s.ball(13,13,12,7.5,C.slice(1),{clip:(x,y)=>y>15,bias:.1});
 for(let x=0;x<26;x++){ s.on(x,15,C[1]); }
 [[7,10],[13,8],[18,11],[10,13]].forEach(([x,y],i)=>{ s.on(x,y,(i+f)%3===0?"#fffbe0":"#f4f3f8"); s.on(x+1,y,"#dcdae6"); });
 return P(s); }
function shroomCluster(cap){ const s=new Spr(14,10);
 [[3,9,3],[8,9,4],[11,9,2.5]].forEach(([x,y,r])=>{ s.rect(x,y-r,1,r,"#d2b87e"); s.ball(x+.5,y-r-.5,r,r*.7,cap.slice(1),{clip:(xx,yy)=>yy>y-r,bias:.1}); });
 return P(s); }
function stump(){ const s=new Spr(18,14), w=R.wood;
 s.rect(2,4,14,9,w[2]); for(let x=2;x<16;x+=3)s.rect(x,5,1,8,w[1]);
 s.oval(9,4,7,2.6,(x,y,nx,ny)=>Math.hypot(nx,ny)>.7?w[3]:Math.hypot(nx,ny)>.35?w[4]:w[3]);
 s.set(9,4,w[2]); s.rect(0,12,4,2,w[2]); s.rect(14,12,4,2,w[2]); return P(s); }
function log(){ const s=new Spr(28,11), w=R.wood;
 s.capsule(4,6,23,6,4.2,4.2,w.slice(1)); for(let x=6;x<22;x+=4)s.on(x,4,w[1]);
 s.oval(24,6,3.2,4.2,(x,y,nx,ny)=>Math.hypot(nx,ny)>.6?w[3]:w[4]); s.set(24,6,w[2]);
 s.set(10,2,"#64984a"); s.set(11,1,"#93ba62"); s.set(16,2,"#64984a"); return P(s); }
function bush(g,berry){ const s=new Spr(18,13);
 s.ball(6,8,5.5,4.5,g.slice(1),{bias:.2}); s.ball(12,8,5.5,4.5,g.slice(1),{bias:.2}); s.ball(9,5,5,4,g.slice(1),{bias:.25});
 if(berry)[[5,6],[11,4],[13,9],[7,10]].forEach(([x,y])=>s.on(x,y,berry)); return P(s); }
function barrel(body,band,f,liquid){ const s=new Spr(14,18), b=body;
 for(let y=1;y<17;y++)for(let x=1;x<13;x++){ const nx=(x-6.5)/6; s.set(x,y,nx<-.55?b[1]:nx<-.1?b[3]:nx<.5?b[2]:b[1]); }
 s.rect(1,4,12,1,band); s.rect(1,12,12,1,band);
 s.oval(7,1.5,5.8,1.6,liquid?(x,y,nx)=>nx<0?liquid[4]:liquid[3]:b[4]);
 if(liquid&&f%2)s.set(5+(f%3),1,liquid[5]);
 return P(s); }
function lamp(glow,f){ const s=new Spr(12,36), M=R.metal;
 s.rect(5,8,2,26,M[2]); s.rect(5,8,1,26,M[3]); s.rect(3,33,6,2,M[2]);
 s.rect(2,4,8,4,M[1]); s.rect(3,7,6,1,f%4===3?glow[3]:glow[5]); s.rect(4,8,4,1,f%4===3?glow[2]:glow[4]);
 s.rect(3,3,6,1,M[3]); return P(s); }
function tesla(f){ const s=new Spr(14,34), M=R.metal, Y=R.gold;
 s.rect(3,26,8,7,M[2]); s.rect(3,26,8,1,M[4]); s.set(6,29,"#ef5a6a");
 for(let y=10;y<26;y++)s.rect(5,y,4,1,y%3===0?"#b8782a":"#d8a83a");
 s.ball(7,7,5,4.5,M.slice(2),{bias:.3});
 if(f%2){ s.line(2,4,0,1,Y[5]); s.line(11,6,13,3,Y[4]); } else { s.line(10,2,12,0,Y[5]); s.line(3,8,1,10,Y[4]); }
 return P(s); }
function powerBox(){ const s=new Spr(16,18), M=R.metal;
 s.rect(1,2,14,15,M[2]); s.rect(1,2,14,1,M[4]); s.rect(1,16,14,1,M[1]); s.rect(2,3,1,13,M[3]);
 s.rect(5,6,6,6,"#f5d65a"); s.line(8,7,7,9,"#2a2a3a"); s.line(7,9,9,9,"#2a2a3a"); s.line(9,9,8,11,"#2a2a3a");
 s.rect(3,0,3,2,M[1]); s.rect(10,0,3,2,M[1]); return P(s); }
function cone(){ const s=new Spr(10,12);
 s.poly([[5,0],[8,10],[2,10]],(x,y)=>y%4<2?"#f08f4f":"#f4f3f8"); s.rect(0,10,10,2,"#d9573b"); return P(s); }
function stalagmite(ramp,h,seed){ const s=new Spr(14,h+2);
 s.shard(7,h+1,10,h,0,ramp); s.shard(3,h+1,4,h*.5,-1,ramp); s.shard(11,h+1,4,h*.6,1,ramp); return P(s); }
function snowPile(){ const s=new Spr(20,9); const Wh=R.white;
 s.ball(7,7,6,4,Wh.slice(2),{clip:(x,y)=>y>7,bias:.3}); s.ball(13,7,6,5,Wh.slice(2),{clip:(x,y)=>y>7,bias:.3}); return P(s); }
function lavaVent(f){ const s=new Spr(22,16), B=["#151016","#221a22","#34282e","#4a3a3e","#625052"], L=R.lava;
 s.ball(11,11,10,5,B.slice(1),{bias:.2}); s.oval(11,9,5,2,L[f%2?4:3]); s.oval(11,9,3,1,L[5]);
 s.set(10,5-(f%3),L[4]); s.set(12,3-(f%2),L[5]); s.set(9,7,L[4]); return P(s); }
function pillar(ramp,broken,seed){ const s=new Spr(16,broken?22:38), h=broken?22:38, c=ramp;
 for(let y=4;y<h-3;y++)for(let x=3;x<13;x++){ const nx=(x-7.5)/5; s.set(x,y,(x===5||x===9)?c[2]:nx<-.5?c[2]:nx<.3?c[4]:c[3]); }
 s.rect(1,h-4,14,4,c[3]); s.rect(1,h-4,14,1,c[4]);
 if(broken){ const r=PX.rng(seed); for(let x=3;x<13;x++){ const t=4+(r()*4|0); for(let y=0;y<t;y++)s.set(x,y,null); } s.rect(0,h-2,3,2,c[2]); s.rect(14,h-1,2,1,c[2]); }
 else { s.rect(1,0,14,4,c[3]); s.rect(1,0,14,1,c[4]); }
 return P(s); }
function statue(f){ const s=new Spr(18,36), M=R.white, G=R.gold;
 s.rect(2,28,14,7,M[2]); s.rect(2,28,14,1,M[4]); s.rect(3,31,12,1,G[2]);
 s.ball(9,19,5,8,M.slice(1),{bias:.2}); s.ball(9,9,3.6,3.6,M.slice(1),{bias:.2});
 s.capsule(5,15,2,7,1.4,1.2,M.slice(1)); s.shard(2,7,4,6,0,["#2f4a85","#3f74b8","#5fa8e0","#9fd8f4","#eefaff","#fff"]);
 s.ball(13,15,4,2.4,M.slice(2),{bias:.2});
 s.set(1,1+(f%2),W); return P(s); }
function brazier(f){ const s=new Spr(14,26), G=R.gold, F=R.fire;
 s.rect(6,12,2,12,G[1]); s.rect(3,23,8,2,G[2]); s.oval(7,11,5,2,G[3]); s.rect(2,10,10,2,G[2]);
 const fl=[[7,1],[5,4],[9,3]];
 s.poly([[3,10],[5,3+(f%2)],[7,0+(f%3)],[9,4-(f%2)],[11,10]],(x,y)=>y<5?F[5]:y<8?F[4]:F[3]);
 s.set(6,7,W); return P(s); }
function prismPedestal(f){ const s=new Spr(14,24), M=R.white;
 s.rect(2,15,10,8,M[2]); s.rect(2,15,10,1,M[4]); s.rect(1,22,12,2,M[3]);
 const rb=["#ef5a6a","#f5d65a","#5aa84f","#3f74b8","#7244a0"];
 s.poly([[7,1],[12,8],[7,14],[2,8]],(x,y)=>rb[Math.abs(Math.floor((x+y+f)/2))%5]); s.line(7,2,7,13,W); return P(s); }
function riftCrystal(f){ const s=new Spr(16,26), C=["#1e1230","#4f2f78","#7244a0","#c060a0","#ff9ec4","#ffe6f2"];
 s.shard(8,25,8,24,0,C); s.shard(3,25,3,10,-1,C); s.shard(13,25,4,13,2,C); s.set(8,4+(f%3)*2,W); return P(s); }
function floatRock(f){ const s=new Spr(18,20), C=["#1e1230","#2c1e40","#3e2c58","#56407a","#7a5ea0"];
 const y=f%2; s.ball(9,8+y,8,5,C.slice(1),{bias:.2}); s.poly([[2,9+y],[16,9+y],[9,17+y]],(x)=>x<9?C[2]:C[1]);
 s.set(6,6+y,"#ff9ec4"); s.set(12,8+y,"#ff9ec4"); s.rect(7,19,4,1,"#2a1838"); return P(s); }
function eyeStalk(f){ const s=new Spr(10,18); const F=["#2a1030","#4a1a4a","#7a2a6a","#b0407e","#e06a9a"];
 s.capsule(5,17,5+(f%2?1:-1),6,2,1.4,F.slice(1)); s.ball(5+(f%2?1:-1),5,3.6,3.6,["#8a87a0","#c8c4d8","#ffffff"],{bias:.3});
 s.set(6+(f%2?1:-1),5,OUT); s.set(6+(f%2?1:-1),4,OUT); return P(s); }
function pylon(f){ const s=new Spr(16,38), M=["#1e0a12","#2a1420","#3e1e2c","#5a2a3a","#7a3a4a"], L=R.lava;
 s.rect(2,31,12,6,M[2]); s.rect(2,31,12,1,M[4]);
 for(let y=6;y<31;y++){ const w=y<10?3:4; s.rect(8-w,y,w*2,1,y%6===0?M[1]:M[3]); s.set(8-w,y,M[2]); }
 for(let y=10;y<30;y+=4)s.rect(7,y,2,2,(y/4+f)%3<1?L[5]:L[3]);
 s.ball(8,4,4,4,L.slice(2),{bias:.4}); s.set(7,3,W); return P(s); }
function serverRack(f){ const s=new Spr(14,26), M=R.steel;
 s.rect(1,1,12,24,M[1]); s.rect(1,1,12,1,M[4]); s.rect(1,1,1,24,M[3]);
 for(let y=3;y<23;y+=3){ s.rect(3,y,8,2,M[2]); s.set(10,y,(y+f*3)%7<3?"#ef5a6a":"#5aa84f"); s.set(9,y,(y*3+f)%5<2?"#f5d65a":M[3]); }
 return P(s); }
function gearMachine(f){ const s=new Spr(24,24), M=R.metal;
 s.rect(2,10,20,13,M[2]); s.rect(2,10,20,1,M[4]); s.rect(2,22,20,1,M[1]);
 const g=(cx,cy,r,ph,c)=>{ s.ball(cx,cy,r,r,c,{bias:.3}); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+ph; s.set(Math.round(cx+Math.cos(a)*(r+1)),Math.round(cy+Math.sin(a)*(r+1)),c[c.length-1]); } s.set(Math.round(cx),Math.round(cy),M[0]); };
 g(8,9,5,f*.4,["#6b4a1f","#a8782a","#d8a83a","#f5d65a"]); g(17,12,3.5,-f*.6,M.slice(2));
 for(let x=3;x<21;x+=2)s.set(x,19,(x>>1)%2?"#f5d65a":"#2a2a3a");
 s.rect(18,2,3,8,M[2]); if(f%2)s.set(19,0,"#c8c4d8"); else s.set(20,1,"#c8c4d8");
 return P(s); }
function console_(f){ const s=new Spr(20,18), M=R.metal;
 s.poly([[1,6],[19,6],[19,17],[1,17]],M[2]); s.rect(1,6,18,1,M[4]);
 s.poly([[3,0],[17,0],[19,6],[1,6]],M[3]); s.rect(5,1,10,4,"#123a4a");
 for(let x=6;x<14;x++)s.set(x,2+((x+f)%3===0?1:0),"#3ac0c0"); s.set(5+f%8,4,"#7ee8e0");
 [[4,10,"#ef5a6a"],[8,10,"#5aa84f"],[12,10,"#f5d65a"]].forEach(([x,y,c])=>s.rect(x,y,2,2,c));
 return P(s); }
function cloudPuff(){ const s=new Spr(22,10); const Wc=["#a8b4d8","#c8d2ee","#e8eefa","#ffffff"];
 s.ball(6,6,5,3.6,Wc,{bias:.3}); s.ball(12,5,6,4.4,Wc,{bias:.3}); s.ball(17,6,4.4,3.4,Wc,{bias:.3}); return P(s); }
function rod(f){ const s=new Spr(10,36), M=R.metal, Y=R.gold;
 s.rect(4,4,2,30,M[3]); s.rect(4,4,1,30,M[4]); s.rect(2,33,6,2,M[2]); s.set(5,2,Y[4]); s.set(5,3,Y[3]);
 if(f%3===0){ s.line(5,1,2,0,Y[5]); s.line(5,1,8,0,Y[5]); } return P(s); }
function reeds(){ const s=new Spr(12,16);
 [[2,15,1,4],[5,15,5,1],[8,15,9,3],[10,15,11,7]].forEach(([a,b,c,d],i)=>{ s.line(a,b,c,d,i%2?"#64984a":"#447a42"); });
 s.rect(5,1,1,3,"#74503c"); s.rect(1,4,1,3,"#74503c"); return P(s); }
function toadstools(){ return shroomCluster(R.purple); }
function bonePile(){ const s=new Spr(14,9), b="#d6d0c0", d="#8a8478";
 s.ball(4,5,3,2.6,[d,"#b8b2a4",b,"#f0ecdc"],{bias:.3}); s.set(3,4,OUT); s.set(5,4,OUT);
 s.line(7,7,13,4,b); s.line(6,4,12,8,d); return P(s); }
const anim=(fn,n=4)=>[...Array(n)].map((_,f)=>fn(f));

/* ---------- themes ---------- */
const THEMES=[
/* 0 열 실험실 */ {
 void:["#0a0c16","#121525"], wall:R.metal,
 ground(fb,r,inside){ plates(fb,0,0,32,{seam:"#1a1d2e",lit:"#454d6c",shade:"#262a3f",
   tints:[["#2d3249","#343a54","#3c4360"],["#2f344c","#363d58","#3f4664"],["#2b2f45","#323750","#3a405b"]]},r,inside,(px,py,r)=>{
     [[3,3],[28,3],[3,28],[28,28]].forEach(([x,y])=>{ fb.set(px+x,py+y,"#5c6686"); fb.set(px+x+1,py+y+1,"#20233a"); });
     const v=r(); if(v<.1)for(let y=9;y<=21;y+=3){ fb.rect(px+8,py+y,16,2,"#15172a"); fb.rect(px+8,py+y+2,16,1,"#4a5272"); }
     else if(v<.16){ fb.rect(px+7,py+7,18,18,"#262a3f"); fb.rect(px+8,py+8,16,16,"#3f4664"); fb.rect(px+8,py+15,16,2,"#1a1d2e"); } }); },
 decals:[[()=>puddle(R.slime,5,3,PX.rng(1)),60],[()=>crack(14,"#191b2b","#424a68",PX.rng(2)),120],[()=>pebble(R.metal),160]],
 props:[{id:"canister",fr:anim(f=>canister(f,R.slime)),block:1,r:20,n:14},{id:"crate",fr:[crate()],block:1,r:24,n:12},
   {id:"crystal",fr:[crystals(R.crystal)],block:1,r:22,n:12},{id:"console",fr:anim(console_),block:1,r:26,n:8}]},
/* 1 전기 도시 */ {
 void:["#08081a","#10102a"], wall:R.steel,
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/38,y/38,11); fb.set(x,y,pick(["#1a1a30","#20203a","#262644","#2c2c4c"],n,x,y)); }
   // road markings: dashed lanes on a grid
   for(let k=-400;k<=400;k+=160){ for(let t=0;t<SIZE;t++){ const on=(t%24)<12;
     if(on){ fb.set(SIZE/2+k,t,"#b8962e"); fb.set(SIZE/2+k+1,t,"#8a7020"); fb.set(t,SIZE/2+k,"#b8962e"); fb.set(t,SIZE/2+k+1,"#8a7020"); } } } },
 decals:[[()=>puddle(["#141428","#1f2a4f","#3a3a8a","#7a5ec8","#c890ff","#fff"],6,3,PX.rng(3)),70],[()=>crack(12,"#121224","#34345a",PX.rng(4)),140],
   [()=>{ const s=new Spr(12,12); s.oval(6,6,5,5,(x,y,nx,ny)=>Math.hypot(nx,ny)>.75?"#3a3a5a":((x+y)%2?"#2a2a44":"#34345a")); return s; },26]],
 props:[{id:"lamp",fr:anim(f=>lamp(["#1a3a4a","#228a94","#3ac0c0","#7ee8e0","#c0fff8","#ffffff"],f)),block:1,r:14,n:16},
   {id:"tesla",fr:anim(tesla),block:1,r:18,n:10},{id:"powerbox",fr:[powerBox()],block:1,r:22,n:12},{id:"cone",fr:[cone()],block:0,r:10,n:16}]},
/* 2 산성 늪지 */ {
 void:["#06120e","#0c1c16"], wall:R.moss,
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/46,y/46,21), m=fbm(x/22,y/22,22);
   if(n<.36) fb.set(x,y,pick(["#173332","#1f4a3a","#2a6a44"],m,x,y)); // acid-soaked mud
   else fb.set(x,y,pick(["#1c2a20","#24382a","#2e4632","#3a5a3a"],m,x,y)); } },
 decals:[[()=>puddle(R.slime,9,5,PX.rng(5)),70],[()=>tuft(0,R.grass),420],[()=>leaf("#357a47","#5aa84f"),160],[()=>pebble(R.moss),120]],
 props:[{id:"deadtree",fr:[deadTree(["#1a1410","#2e2418","#4a3a26","#6a5436","#8a7048"],1)],block:1,r:16,n:12},
   {id:"rock",fr:[rock(["#14201a","#1f3426","#2e4a34","#456a48","#64884e"],22,14,3)],block:1,r:24,n:14},
   {id:"barrel",fr:anim(f=>barrel(["#1a1d2e","#2f344c","#454d68","#66718f","#97a3bd"],"#5aa84f",f,R.slime)),block:1,r:18,n:8},
   {id:"reeds",fr:[reeds()],block:0,r:10,n:30}]},
/* 3 서리 동굴 */ {
 void:["#060c18","#0c1628"], wall:R.ice,
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/40,y/40,31), m=fbm(x/14,y/14,32);
   if(n>.66) fb.set(x,y,pick(["#5a7896","#6a88a6","#7c9ab4","#90acc2"],m,x,y)); // snow drifts
   else fb.set(x,y,pick(["#1e2c44","#26385a","#2e4468","#3a5478"],m*.7+n*.3,x,y)); } },
 decals:[[()=>crack(16,"#142038","#5d9cc0",PX.rng(6)),160],[()=>puddle(R.ice,8,4,PX.rng(7)),60],[()=>pebble(R.stone),140],[()=>sparkleDot("#c6ecf5"),140]],
 props:[{id:"icecrystal",fr:[crystals(R.ice)],block:1,r:22,n:14},{id:"stalagmite",fr:[stalagmite(["#1e2236","#2e3550","#465074","#64709a","#8c98bc","#bcc6e0"],26,4)],block:1,r:18,n:14},
   {id:"snowpile",fr:[snowPile()],block:0,r:20,n:18},{id:"rock",fr:[rock(STONE_ICE(),20,13,8)],block:1,r:22,n:8}]},
/* 4 버섯 숲 */ {
 void:["#08140a","#0e1c10"], wall:R.wood,
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/50,y/50,41), m=fbm(x/12,y/12,42);
   if(n<.33) fb.set(x,y,pick(R.dirt.slice(1,5),m,x,y));        // dirt paths
   else fb.set(x,y,pick(["#1f4532","#2d5e3a","#3a6e40","#447a42"],m,x,y)); } },
 decals:[[()=>tuft(0,R.grass),700],[()=>flower("#ff9ec4"),140],[()=>flower("#f5d65a"),120],[()=>flower("#9fd8f4"),80],[()=>pebble(R.dirt),100],[()=>shroomTiny(),80]],
 props:[{id:"bigshroom",fr:anim(f=>bigShroom(R.red,f)),block:1,r:20,n:14},{id:"bigshroom2",fr:anim(f=>bigShroom(R.purple,f)),block:1,r:20,n:8},
   {id:"stump",fr:[stump()],block:1,r:20,n:10},{id:"log",fr:[log()],block:1,r:30,n:6},{id:"bush",fr:[bush(R.grass,"#ef5a6a")],block:0,r:18,n:22}]},
/* 5 그림자 공장 */ {
 void:["#0a080e","#141018"], wall:R.metal,
 ground(fb,r,inside){ plates(fb,0,0,24,{seam:"#121018",lit:"#3a3444",shade:"#1c1822",
   tints:[["#221e2a","#28232f","#2e2836"],["#24202c","#2a2532","#302a38"]]},r,inside,(px,py,r)=>{
     if(r()<.22){ for(let y=4;y<20;y+=2)for(let x=4;x<20;x+=2)fb.set(px+x,py+y,"#141018"); } });
   // conveyor belts
   for(const cy of[-220,40,300]){ const Y=SIZE/2+cy; for(let x=0;x<SIZE;x++){ if(!inside(x,Y))continue;
     fb.set(x,Y,"#3a3444"); for(let k=1;k<10;k++)fb.set(x,Y+k,(x+k)%6<3?"#1c1822":"#2a2532"); fb.set(x,Y+10,"#3a3444"); } } },
 decals:[[()=>puddle(["#06040a","#0e0a14","#18121e","#241c2c","#4a3a5e","#7a6a9a"],7,4,PX.rng(9)),90],[()=>crack(12,"#0e0c14","#3a3444",PX.rng(10)),120],
   [()=>{ const s=new Spr(16,4); for(let x=0;x<16;x++)s.set(x,0,((x>>1)%2)?"#d8a83a":"#2a2a3a"); for(let x=0;x<16;x++)s.set(x,1,((x>>1)%2)?"#a8782a":"#1c1822"); return s; },30]],
 props:[{id:"gear",fr:anim(gearMachine),block:1,r:28,n:12},{id:"barrel",fr:[barrel(["#3a1c10","#6b3416","#a8561e","#d9802a","#f5ac4a"],"#2a2a3a",0)],block:1,r:18,n:14},
   {id:"crate",fr:[crate(["#2a2420","#3e342c","#56483a","#706048","#8a785a"])],block:1,r:24,n:10},{id:"console",fr:anim(console_),block:1,r:26,n:6}]},
/* 6 용암 화산 */ {
 void:["#120606","#1e0a08"], wall:["#151016","#221a22","#34282e","#4a3a3e","#625052","#7e6a6a"],
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/34,y/34,61), m=fbm(x/10,y/10,62), crackv=Math.abs(fbm(x/52,y/52,63)-.5)+(fbm(x/90,y/90,64)>.55?.05:0);
   if(crackv<.005) fb.set(x,y,"#f09a3a"); else if(crackv<.012) fb.set(x,y,"#b8381e"); else if(crackv<.02) fb.set(x,y,"#4a1814");
   else fb.set(x,y,pick(["#161012","#1e1618","#281e20","#32262a"],m*.6+n*.4,x,y)); } },
 decals:[[()=>puddle(R.lava,8,4,PX.rng(11)),50],[()=>pebble(["#151016","#221a22","#34282e","#4a3a3e"]),220],[()=>sparkleDot("#ff8a3a"),90]],
 props:[{id:"lavarock",fr:[rock(["#151016","#221a22","#34282e","#4a3a3e","#625052"],22,15,12)],block:1,r:24,n:16},
   {id:"vent",fr:anim(lavaVent),block:1,r:22,n:10},{id:"obsidian",fr:[stalagmite(["#0e0a14","#1a1424","#2a2038","#3e3052","#6a5a8a","#a89ad0"],24,13)],block:1,r:16,n:12},
   {id:"bones",fr:[bonePile()],block:0,r:12,n:12}]},
/* 7 독안개 늪 */ {
 void:["#0c0e06","#14180a"], wall:TOADW(),
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/44,y/44,71), m=fbm(x/13,y/13,72);
   if(n<.33) fb.set(x,y,pick(["#241830","#30203e","#3e2a4e"],m,x,y));         // poison sludge
   else fb.set(x,y,pick(["#22260e","#2c3214","#363e1a","#424c20"],m,x,y)); } },
 decals:[[()=>puddle(["#1e1230","#341f52","#4f2f78","#7244a0","#9a6cc4","#e0c0ff"],8,4,PX.rng(13)),80],[()=>tuft(0,R.moss),360],[()=>bones(),40],[()=>pebble(R.moss),120]],
 props:[{id:"deadtree",fr:[deadTree(["#120e10","#221a1c","#34282a","#4a3a3a","#625050"],14)],block:1,r:16,n:14},
   {id:"toadstool",fr:[toadstools()],block:0,r:12,n:22},{id:"barrel",fr:anim(f=>barrel(["#1a1d2e","#2f344c","#454d68","#66718f","#97a3bd"],"#7244a0",f,["#1e1230","#341f52","#4f2f78","#7244a0","#9a6cc4","#e0c0ff"])),block:1,r:18,n:10},
   {id:"rock",fr:[rock(R.moss,20,13,15)],block:1,r:22,n:10}]},
/* 8 번개 하늘섬 */ {
 void:["#0c1838","#18284e"], wall:R.stone,
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/48,y/48,81), m=fbm(x/12,y/12,82);
   if(n>.45) fb.set(x,y,pick(["#2d5e3a","#3a6e40","#447a42","#5a8c48"],m,x,y));
   else { const tx=x%20, ty=y%20; const seam=tx===0||ty===0;
     fb.set(x,y,seam?"#2a2834":pick(["#46424e","#524e5c","#5e5a68","#6a6676"],m,x,y)); } } },
 decals:[[()=>tuft(0,R.grass),420],[()=>flower("#f5d65a"),90],[()=>crack(12,"#2a2834","#7a7686",PX.rng(16)),120],[()=>pebble(R.stone),100]],
 props:[{id:"pillar",fr:[pillar(R.stone,false)],block:1,r:18,n:10},{id:"ruin",fr:[pillar(R.stone,true,17)],block:1,r:18,n:12},
   {id:"rod",fr:anim(rod),block:1,r:10,n:10},{id:"cloud",fr:[cloudPuff()],block:0,r:22,n:14}]},
/* 9 빛의 신전 */ {
 void:["#141228","#1e1c3a"], wall:R.gold,
 ground(fb,r,inside){ plates(fb,0,0,28,{seam:"#4a4670",lit:"#c8c4e0",shade:"#7a76a0",
   tints:[["#8e8ab4","#9c98c0","#aaa6ca"],["#9490ba","#a29ec6","#b0acd0"]]},r,inside,(px,py,r)=>{
     if(r()<.1){ fb.set(px+14,py+14,"#f5d65a"); fb.set(px+13,py+14,"#d8a83a"); fb.set(px+15,py+14,"#d8a83a"); fb.set(px+14,py+13,"#d8a83a"); fb.set(px+14,py+15,"#d8a83a"); } });
   // golden carpet cross
   for(let t=0;t<SIZE;t++)for(let k=-10;k<=10;k++){ const c=Math.abs(k)>=9?"#d8a83a":Math.abs(k)>=7?"#6a2a4a":"#8a3a5a";
     if(inside(SIZE/2+k,t))fb.set(SIZE/2+k,t,c); if(inside(t,SIZE/2+k))fb.set(t,SIZE/2+k,c); } },
 decals:[[()=>crack(10,"#6a6690","#d0ccea",PX.rng(18)),80],[()=>sparkleDot("#fff2a8"),120]],
 props:[{id:"pillar",fr:[pillar(R.white,false)],block:1,r:18,n:14},{id:"statue",fr:anim(statue),block:1,r:18,n:8},
   {id:"brazier",fr:anim(brazier),block:1,r:14,n:12},{id:"prism",fr:anim(prismPedestal),block:1,r:14,n:6}]},
/* 10 혼돈의 균열 */ {
 void:["#0a0410","#14081e"], wall:["#1e1230","#341f52","#4f2f78","#7244a0","#9a6cc4","#c8a0e6"],
 ground(fb,r,inside){ for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(!inside(x,y))continue;
   const n=fbm(x/36,y/36,101), m=fbm(x/11,y/11,102), rift=Math.abs(fbm(x/56,y/56,103)-.5)+(fbm(x/95,y/95,104)>.55?.05:0);
   if(rift<.005) fb.set(x,y,"#ffd6e6"); else if(rift<.012) fb.set(x,y,"#c8508a"); else if(rift<.02) fb.set(x,y,"#3a1430");
   else fb.set(x,y,pick(["#1a1026","#221432","#2c1a3e","#38224c"],m*.6+n*.4,x,y)); } },
 decals:[[()=>sparkleDot("#ff9ec4"),160],[()=>pebble(["#1e1230","#341f52","#4f2f78","#7244a0"]),160],[()=>puddle(["#1e0a2a","#3a1450","#6a2a80","#a040b0","#e080e0","#fff"],6,3,PX.rng(19)),50]],
 props:[{id:"riftcrystal",fr:anim(riftCrystal),block:1,r:16,n:16},{id:"floatrock",fr:anim(floatRock),block:1,r:20,n:12},
   {id:"eyestalk",fr:anim(eyeStalk),block:0,r:10,n:18}]},
/* 11 최종 코어 */ {
 void:["#0c0408","#180810"], wall:["#1e0a12","#3e1020","#6a1a2a","#9a2634","#c83c3c","#f0705a"],
 ground(fb,r,inside){ plates(fb,0,0,26,{seam:"#0e0408",lit:"#3e1a26",shade:"#160810",
   tints:[["#1c0c14","#22101a","#281420"],["#1e0e16","#24121c","#2a1622"]]},r,inside,(px,py,r)=>{
     // glowing circuit traces
     if(r()<.5){ let x=px+3+(r()*20|0), y=py+3+(r()*20|0); const len=6+(r()*14|0), dir=r()<.5;
       for(let k=0;k<len;k++){ fb.set(x,y,"#c83c3c"); if(dir)x++; else y++; if(k===len>>1)dir?y++:x++; } fb.set(x,y,"#ffb04a"); } }); },
 decals:[[()=>sparkleDot("#ff8a3a"),100],[()=>crack(12,"#0e0408","#5a2030",PX.rng(20)),100]],
 props:[{id:"pylon",fr:anim(pylon),block:1,r:18,n:14},{id:"server",fr:anim(serverRack),block:1,r:18,n:14},
   {id:"console",fr:anim(console_),block:1,r:26,n:6}]},
];
function STONE_ICE(){ return ["#1e2236","#2e3550","#465074","#64709a","#8c98bc","#bcc6e0"]; }
function TOADW(){ return ["#1a2412","#2a3a1a","#405424","#5e7030","#82903e","#a8b058"]; }
function shroomTiny(){ const s=new Spr(4,4); s.set(1,0,"#ef5a6a"); s.set(2,0,"#c4304a"); s.set(0,1,"#ef5a6a"); s.set(1,1,"#ff9aa2"); s.set(2,1,"#c4304a"); s.set(3,1,"#8f2238"); s.set(1,2,"#efdcaa"); s.set(2,2,"#d2b87e"); s.set(1,3,"#d2b87e"); return s; }

/* ---------- floor builder ---------- */
function buildFloor(i){
 const T=THEMES[i], fb=new FB(SIZE,SIZE), r=PX.rng(9000+i*131), C=SIZE/2;
 const inside=(x,y)=>{ const d=Math.hypot(x+.5-C,y+.5-C); return d<ART_R; };
 // void around the arena
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ if(inside(x,y))continue;
   fb.set(x,y,pick(T.void,fbm(x/20,y/20,500+i),x,y,1.2)); }
 T.ground(fb,r,inside);
 if(T.stripes){ for(let y=0;y<SIZE;y++)for(let k=0;k<6;k++){ const x=C+150+k; if(inside(x,y))fb.set(x,y,((k+y)>>1)%3===0?"#2a2b3c":T.stripes); } }
 // baked decals
 for(const[mk,count]of T.decals){ const proto=[mk(),mk(),mk()];
   for(let k=0;k<count;k++){ const a=r()*Math.PI*2, d=Math.sqrt(r())*(ART_R-14), x=C+Math.cos(a)*d|0, y=C+Math.sin(a)*d|0;
     fb.stamp(proto[k%3],x,y,r()<.5); } }
 // posterised light: darker rim, brighter centre clearing
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ const d=Math.hypot(x-C,y-C)/ART_R; if(d>1)continue;
   if(d>.9)fb.blend(x,y,"#000000",.28); else if(d>.8&&((x+y)&1))fb.blend(x,y,"#000000",.18);
   else if(d<.12&&((x^y)&1))fb.blend(x,y,"#ffffff",.04); }
 // arena wall ring
 const Wr=T.wall;
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ const d=Math.hypot(x+.5-C,y+.5-C); if(d<ART_R-1||d>ART_R+7)continue;
   const ang=Math.atan2(y-C,x-C), seg=Math.floor((ang+Math.PI)/(Math.PI*2)*120);
   let c; if(d<ART_R+.5)c=Wr[1]; else if(d<ART_R+2)c=Wr[4]; else if(d<ART_R+5)c=Wr[seg%2?3:2]; else c=Wr[0];
   if(d>=ART_R+2&&d<ART_R+5&&Math.abs(((ang+Math.PI)/(Math.PI*2)*120)%1-.5)>.46)c=Wr[1];
   fb.set(x,y,c); }
 // soft shadow inside the wall
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){ const d=Math.hypot(x+.5-C,y+.5-C); if(d>=ART_R-1||d<ART_R-6)continue;
   if(d>ART_R-3||((x+y)&1))fb.blend(x,y,"#000000",.3); }
 return {canvas:fb.canvas(),size:SIZE,artR:ART_R,pad:PAD,void:T.void[0]};
}
PX.buildFloor=buildFloor;
/* ask for a floor ahead of time; without a worker (opened as a file) it is simply built when it is first drawn */
let maker=null; const asked={};
PX.floorSoon=i=>{ if(asked[i]||!/^http/.test(location.protocol)||typeof Worker==="undefined")return; asked[i]=1;
 try{ if(!maker){ maker=new Worker("px/floor-worker.js"); maker.onerror=()=>{ maker=null; }; maker.onmessage=e=>{ const d=e.data; PX.cache("floor:"+d.i,()=>{ const c=document.createElement("canvas"); c.width=c.height=d.size; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(d.buf),d.size,d.size),0,0); return {canvas:c,size:d.size,artR:d.artR,pad:d.pad,void:d.void}; }); }; }
  maker.postMessage(i); }catch(e){} };
PX.floor=i=>PX.cache("floor:"+(((i|0)%12+12)%12),()=>buildFloor(((i|0)%12+12)%12));
PX.stageProps=i=>PX.cache("props:"+(((i|0)%12+12)%12),()=>THEMES[((i|0)%12+12)%12].props.map(p=>({id:p.id,frames:p.fr,block:!!p.block,r:p.r,n:p.n})));
PX.floorPreview=i=>{ const f=PX.floor(i), c=document.createElement("canvas"); c.width=200; c.height=140;
 c.getContext("2d").drawImage(f.canvas,f.size/2-100,f.size/2-70,200,140,0,0,200,140); return c; };
PX.ART_R=ART_R;
})();
