/* SD 서바이버 · 보스 12종 도트 (오른쪽을 보는 그림)
   PX.boss(i) -> { move:[canvas x4], attack:canvas, name } · 몸 아래가 캔버스 바닥 */
(function(){
"use strict";
const PX=window.PX, OUT=PX.OUT, R=PX.R, W="#ffffff";
const fin=s=>PX.toCanvas(s.outline());
const STONE_B=["#1e2236","#2e3550","#465074","#64709a","#8c98bc","#bcc6e0"];
const STORM=["#141a33","#1f2a4f","#2f4a85","#3f74b8","#5fa8e0","#9fd8f4"];
const BASALT=["#151016","#221a22","#34282e","#4a3a3e","#625052","#7e6a6a"];
const FLESH=["#2a1030","#4a1a4a","#7a2a6a","#b0407e","#e06a9a","#ffa6c4"];
const CRIMSON=["#1e0a12","#3e1020","#6a1a2a","#9a2634","#c83c3c","#f0705a"];
const TOAD=["#1a2412","#2a3a1a","#405424","#5e7030","#82903e","#a8b058"];

function eye(s,x,y,col,big){ s.set(x,y,col); if(big){ s.set(x+1,y,col); s.set(x,y-1,W); } }
function crown(s,x,y){ const G=R.gold;
 s.rect(x,y,9,3,G[3]); s.rect(x,y+2,9,1,G[1]);
 [0,4,8].forEach(i=>{ s.set(x+i,y-1,G[3]); s.set(x+i,y-2,G[4]); });
 s.set(x+2,y-1,G[2]); s.set(x+6,y-1,G[2]);
 s.set(x+4,y+1,"#ef5a6a"); s.set(x+1,y+1,"#5fa8e0"); s.set(x+7,y+1,"#5fa8e0"); s.set(x+1,y,G[5]); }

/* 0 · crystal golem ------------------------------------------------------ */
function golem(f,atk,pal){
 const P=pal||{st:STONE_B,cr:R.crystal,eye:"#9fd8f4"}, s=new PX.Spr(62,60), bob=atk?0:[0,1,0,1][f], sw=atk?0:[1,0,-1,0][f];
 // legs
 s.capsule(22,44,21+(f===1?1:0),55-(f===1?1:0),4.5,4,P.st.slice(1));
 s.capsule(38,44,39-(f===3?1:0),55-(f===3?1:0),4.5,4,P.st.slice(1));
 s.rect(16,55-(f===1?1:0),11,3,P.st[2]); s.rect(34,55-(f===3?1:0),11,3,P.st[2]);
 // back crystals
 s.shard(20,22+bob,6,14,-2,P.cr); s.shard(29,18+bob,7,17,1,P.cr); s.shard(39,22+bob,6,13,2,P.cr);
 // torso
 s.ball(30,35+bob,15,12,P.st.slice(1),{bias:.15});
 // cracks
 [[22,32],[23,33],[24,33],[36,38],[37,39],[38,39],[27,42]].forEach(([x,y])=>s.on(x,y+bob,P.st[1]));
 // glowing core
 s.ball(31,35+bob,4.4,4.4,P.cr.slice(2),{bias:.5}); s.on(30,34+bob,W); s.on(31,34+bob,W); s.on(30,35+bob,W);
 // head
 s.ball(32,22+bob,7,5.6,P.st.slice(1),{bias:.2});
 s.rect(31,21+bob,7,2,P.st[1]); eye(s,33,21+bob,P.eye); eye(s,36,21+bob,P.eye); s.set(34,21+bob,P.eye);
 // arms
 const ay=atk?-14:0;
 const lf=[11,44+sw+bob+ay], rf=[50,44-sw+bob+ay];
 s.capsule(17,28+bob,lf[0]+1,lf[1]-4,4.2,4.6,P.st.slice(1)); s.capsule(43,28+bob,rf[0]-1,rf[1]-4,4.2,4.6,P.st.slice(1));
 s.ball(lf[0],lf[1],6,5,P.st.slice(1),{bias:.2}); s.ball(rf[0],rf[1],6.2,5,P.st.slice(1),{bias:.2});
 s.shard(lf[0]-1,lf[1]-3,3,6,-1,P.cr); s.shard(rf[0]+1,rf[1]-3,3,6,1,P.cr);
 // shoulder crystals
 s.shard(15,27+bob,6,11,-3,P.cr); s.shard(45,27+bob,6,11,3,P.cr);
 return fin(s);
}

/* 1 · drone queen (mothership) ------------------------------------------- */
function queen(f,atk){
 const s=new PX.Spr(64,44), M=R.metal, P=R.purple, y=f%2;
 // rotor arms + blades
 [[8,12],[56,12],[16,6],[48,6]].forEach(([x,yy],i)=>{
   s.line(32,20,x,yy+4,M[2]); s.rect(x-1,yy+2,3,3,M[3]);
   const L=[[7,3],[3,7],[6,4],[2,6]][(f+i)%4][0];
   for(let k=-L;k<=L;k++)s.set(x+k,yy+1,Math.abs(k)===L?M[3]:M[4]); });
 // hull
 s.ball(32,26,24,9,M.slice(1),{bias:.2});
 for(let x=0;x<64;x++){ s.on(x,27,M[1]); }
 // running lights ring
 for(let i=0;i<9;i++){ const x=12+i*5; s.on(x,29,(i+f)%3===0?"#ff9ec4":"#b8407a"); }
 // glass dome
 s.ball(32,19,11,7.5,P.slice(1),{clip:(x,yy)=>yy>22,bias:.3});
 s.on(27,15,W); s.on(28,14,P[5]);
 // crown spikes on dome
 [26,32,38].forEach((x,i)=>{ s.set(x,11-(i===1?2:0),R.gold[3]); s.set(x,12-(i===1?2:0),R.gold[2]); });
 // under-eye
 s.ball(32,34,5,3.2,M.slice(0,4),{bias:.3});
 const ex=32+[0,1,0,-1][f];
 s.set(ex,34,atk?"#ffffff":"#ef5a6a"); s.set(ex-1,34,"#c4304a"); s.set(ex+1,34,"#c4304a"); s.set(ex,35,"#8f2238");
 // dangling claws
 [22,42].forEach((x,i)=>{ s.line(x,34,x+(i?2:-2),40+y,M[2]); s.set(x+(i?3:-3),40+y,M[3]); s.set(x+(i?1:-1),41+y,M[3]); });
 return fin(s);
}

/* 2 · acid slime king ----------------------------------------------------- */
function slimeking(f,atk){
 const s=new PX.Spr(60,52), k=atk?[1.25,.7,0]:[[1,1,0],[1.15,.84,0],[.9,1.14,6],[1.06,.94,2]][f];
 const rx=22*k[0], ry=17*k[1], base=50-k[2], cx=30, cy=base-ry*.8, G=R.slime;
 s.ball(cx,cy,rx,ry,G.slice(1),{clip:(x,y)=>y+.5>base,bias:.25});
 for(let x=0;x<60;x++)s.on(x,base-1,G[1]);
 // drips
 [[cx-rx*.7,base-1],[cx+rx*.5,base-1]].forEach(([x,y])=>{ s.set(Math.round(x),y+1,G[2]); });
 // inner bubbles
 [[-8,4],[6,7],[-2,-2],[10,-4]].forEach(([dx,dy],i)=>s.on(Math.round(cx+dx*k[0]),Math.round(cy+dy*k[1]),G[i%2?4:5]));
 // face
 const ey=Math.round(cy-ry*.12), ex=Math.round(cx+rx*.05);
 s.rect(ex-5,ey,3,4,OUT); s.rect(ex+4,ey,3,4,OUT); s.on(ex-5,ey,W); s.on(ex+4,ey,W);
 s.line(ex-7,ey-3,ex-3,ey-1,OUT); s.line(ex+8,ey-3,ex+4,ey-1,OUT);
 s.rect(ex-3,ey+6,8,2,OUT); s.on(ex-2,ey+7,G[5]); s.on(ex+3,ey+7,G[5]);
 s.on(Math.round(cx-rx*.6),Math.round(cy-ry*.5),W); s.on(Math.round(cx-rx*.6)+1,Math.round(cy-ry*.5),G[5]); s.on(Math.round(cx-rx*.6),Math.round(cy-ry*.5)+1,G[5]);
 crown(s,cx-4,Math.round(cy-ry)-2);
 return fin(s);
}

/* 3 · frost beast king (yeti) -------------------------------------------- */
function yeti(f,atk){
 const s=new PX.Spr(62,60), Wh=R.white, I=R.ice, bob=atk?0:[0,1,0,1][f], sw=atk?0:[1,0,-1,0][f];
 s.capsule(23,46,22,55-(f===1?1:0),5,4.5,Wh.slice(1)); s.capsule(37,46,38,55-(f===3?1:0),5,4.5,Wh.slice(1));
 s.rect(16,55-(f===1?1:0),11,3,I[2]); s.rect(33,55-(f===3?1:0),11,3,I[2]);
 // ice spikes on the back
 s.shard(16,32+bob,6,12,-4,I); s.shard(22,25+bob,6,13,-3,I); s.shard(30,22+bob,5,10,-1,I);
 s.ball(30,37+bob,15,13,Wh.slice(1),{bias:.1});
 // fur tufts
 for(let i=0;i<14;i++){ const x=17+i*2, y=48+bob+(i%2); s.set(x,y,Wh[2]); }
 // face
 s.ball(37,26+bob,7.5,6,["#26405e","#3a6a8f","#5d9cc0","#8fcbe0"],{bias:.3});
 eye(s,36,25+bob,"#f4fdff",true); eye(s,41,25+bob,"#f4fdff",true);
 s.on(35,24+bob,OUT); s.on(42,24+bob,OUT);
 s.rect(36,29+bob,6,2,OUT); s.on(36,29+bob,W); s.on(41,29+bob,W);
 // ice horns
 s.shard(31,22+bob,3,9,-4,I); s.shard(43,22+bob,3,9,4,I);
 // arms
 const ay=atk?-16:0, lf=[13,46+sw+bob+ay], rf=[50,46-sw+bob+ay];
 s.capsule(19,31+bob,lf[0],lf[1]-3,5,5.5,Wh.slice(1)); s.capsule(44,31+bob,rf[0],rf[1]-3,5,5.5,Wh.slice(1));
 [[lf[0]-3,lf[1]+1],[lf[0],lf[1]+2],[lf[0]+3,lf[1]+1]].forEach(([x,y])=>{ s.set(x,y,I[4]); s.set(x,y+1,I[3]); });
 [[rf[0]-3,rf[1]+1],[rf[0],rf[1]+2],[rf[0]+3,rf[1]+1]].forEach(([x,y])=>{ s.set(x,y,I[4]); s.set(x,y+1,I[3]); });
 return fin(s);
}

/* 4 · spore mushroom king ------------------------------------------------- */
function mushking(f,atk){
 const s=new PX.Spr(62,58), k=atk?[1.1,.85]:[[1,1],[1.06,.92],[.95,1.06],[1.03,.96]][f], C=R.purple, bob=Math.round((1-k[1])*8);
 // stem + face
 s.ball(31,42+bob,12*k[0],13,["#6b553a","#8f744c","#b39762","#d2b87e","#efdcaa"],{bias:.2});
 // cap
 s.ball(31,25+bob,26*k[0],15*k[1],C.slice(1),{clip:(x,y)=>y>29+bob,bias:.1});
 for(let x=0;x<62;x++){ s.on(x,29+bob,C[1]); s.on(x,30+bob,C[0]); }
 // glowing spots
 [[18,22],[30,15],[42,20],[24,27],[38,27],[50,26],[12,27]].forEach(([x,y],i)=>{
   const yy=Math.round(25+bob+(y-25)*k[1]), xx=Math.round(31+(x-31)*k[0]);
   s.on(xx,yy,"#c8f07a"); s.on(xx+1,yy,"#93d36a"); s.on(xx,yy+1,"#93d36a"); if(i%2)s.on(xx+1,yy+1,"#5aa84f"); });
 // face
 eye(s,30,41+bob,OUT); s.set(30,40+bob,OUT); eye(s,36,41+bob,OUT); s.set(36,40+bob,OUT);
 s.on(31,40+bob,W); s.on(37,40+bob,W);
 s.line(28,38+bob,31,39+bob,"#6b553a"); s.line(38,38+bob,35,39+bob,"#6b553a");
 s.rect(31,45+bob,5,2,OUT); s.on(32,46+bob,"#c4304a"); s.on(33,46+bob,"#c4304a");
 // arms
 s.capsule(20,44+bob,14,48+(f%2),2.4,2.6,["#8f744c","#b39762","#d2b87e"]);
 s.capsule(42,44+bob,49,47-(f%2),2.4,2.6,["#8f744c","#b39762","#d2b87e"]);
 // feet
 s.rect(23,55,6,3,"#6b553a"); s.rect(34,55,6,3,"#6b553a");
 crown(s,27,Math.round(25+bob-15*k[1])-2);
 // drifting spores
 for(let i=0;i<6;i++){ const x=6+i*10+(f*3+i*5)%7, y=(8+i*7+f*5)%22+2; s.set(x,y,i%2?"#c8f07a":"#93d36a"); }
 return fin(s);
}

/* 5 · saw-spider foreman ------------------------------------------------- */
function sawspider(f,atk){
 const s=new PX.Spr(66,52), M=R.metal, lift=[[1,0,1,0],[0,1,0,1]][f%2];
 const leg=(i,near)=>{ const jx=20+i*7, jy=28, up=lift[i]^(near?1:0), kx=jx+[-11,-5,5,11][i], ky=17-up*2+(near?0:2);
   const fx=kx+[-4,-2,2,4][i], fy=(near?49:46)-up*2, c=near?M.slice(2):M.slice(1,4);
   s.capsule(jx,jy,kx,ky,2.6,2,c); s.capsule(kx,ky,fx,fy,2,1.2,c); s.set(kx,ky,M[5]); };
 for(let i=0;i<4;i++)leg(i,false);
 // body
 s.ball(28,30,16,10,M.slice(1),{bias:.2});
 // hazard stripe band
 for(let x=12;x<45;x++)for(let y=30;y<33;y++)s.on(x,y,((x+y)>>1)%2?"#f5d65a":"#2a2a3a");
 // exhaust stacks
 s.rect(18,15,3,6,M[2]); s.rect(24,13,3,8,M[3]); s.set(25,12,(f%2)?"#4a4554":"#857e8e"); s.set(19,14,(f%2)?"#857e8e":"#4a4554");
 // head
 s.ball(45,30,7,6,M.slice(1),{bias:.25});
 s.set(48,28,"#ef5a6a"); s.set(49,28,"#ff9aa2"); s.set(48,29,"#c4304a"); s.set(46,28,"#ef5a6a");
 for(let i=0;i<4;i++)leg(i,true);
 // saw blade (spinning teeth)
 const cx=56, cy=atk?22:28, r=9;
 s.ball(cx,cy,r,r,R.steel.slice(1),{bias:.3});
 for(let i=0;i<12;i++){ const a=i/12*Math.PI*2+f*.26; const tx=Math.round(cx+Math.cos(a)*(r+1)),ty=Math.round(cy+Math.sin(a)*(r+1)); s.set(tx,ty,R.steel[5]); s.set(Math.round(cx+Math.cos(a+.12)*(r+2)),Math.round(cy+Math.sin(a+.12)*(r+2)),R.steel[4]); }
 for(let i=0;i<4;i++){ const a=i/4*Math.PI*2+f*.4; s.line(cx,cy,Math.round(cx+Math.cos(a)*(r-2)),Math.round(cy+Math.sin(a)*(r-2)),R.steel[2]); }
 s.ball(cx,cy,2,2,["#a8782a","#d8a83a","#f5d65a"]);
 s.capsule(48,31,cx-2,cy,1.6,1.6,M.slice(2));
 return fin(s);
}

/* 6 · lava turtle king --------------------------------------------------- */
function turtle(f,atk){
 const s=new PX.Spr(66,48), Sk=["#2a1418","#4a2420","#6e3a2a","#94583a","#b87a4e"], L=R.lava, bob=[0,1,0,1][f];
 // legs
 [[14,40],[26,42],[40,42],[50,40]].forEach(([x,y],i)=>{ const up=(i+f)%2; s.capsule(x,y-4+bob,x+(i<2?-1:1),y+2-up,4,3.6,Sk.slice(1)); });
 // head
 const hx=atk?58:56, hy=34+bob;
 s.capsule(46,34+bob,hx-3,hy,4.5,4,Sk.slice(1));
 s.ball(hx,hy-1,6,5,Sk.slice(1),{bias:.25});
 s.set(hx+1,hy-3,"#ffd27a"); s.set(hx+2,hy-3,"#ff8a3a"); s.set(hx,hy-3,OUT);
 s.line(hx-1,hy+2,hx+5,hy+1,OUT); if(atk){ s.set(hx+5,hy+2,L[4]); s.set(hx+6,hy+1,L[5]); }
 // shell
 s.ball(30,30+bob,22,14,BASALT.slice(1),{clip:(x,y)=>y>36+bob,bias:.1});
 for(let x=0;x<66;x++){ s.on(x,36+bob,"#4a2420"); s.on(x,35+bob,"#6e3a2a"); }
 // glowing lava plates
 const cells=[[18,26],[30,22],[42,26],[24,32],[36,32],[12,32],[48,32]];
 cells.forEach(([x,y],i)=>{ for(let a=0;a<6;a++){ const ang=a/6*Math.PI*2;
   s.on(Math.round(x+Math.cos(ang)*4.2),Math.round(y+bob+Math.sin(ang)*2.6),(a+f+i)%3===0?L[5]:L[4]); } });
 cells.forEach(([x,y])=>s.on(x,y+bob,L[3]));
 // volcano vent on top
 s.rect(27,15+bob,7,3,BASALT[3]); s.rect(28,14+bob,5,1,L[4]); s.set(30,13+bob,L[5]); s.set(29+(f%3),12+bob-(f%2),L[4]);
 return fin(s);
}

/* 7 · poison toad king --------------------------------------------------- */
function toad(f,atk){
 const s=new PX.Spr(64,50), k=atk?[1.08,.9]:[[1,1],[1.08,.88],[.94,1.1],[1.03,.96]][f], T=TOAD;
 const base=[48,48,43,46][atk?0:f], cy=base-11*k[1];
 // back legs
 s.ball(16,base-5,8,5,T.slice(1),{bias:.2}); s.rect(8,base-2,9,2,T[2]);
 // body
 s.ball(30,cy,21*k[0],13*k[1],T.slice(1),{clip:(x,y)=>y+.5>base,bias:.15});
 // throat sac (pulses)
 const sac=atk?6:[4,4.5,3.5,4][f];
 s.ball(44,cy+5,sac+2,sac,["#8a8f48","#b8b868","#e0dc90","#f4f0c0"],{bias:.3});
 // warts
 [[18,cy-6],[24,cy-9],[14,cy-1],[30,cy-6],[22,cy+2]].forEach(([x,y])=>{ s.on(x,Math.round(y),T[1]); s.on(x+1,Math.round(y),T[4]); });
 // purple poison spots
 [[26,cy-2],[34,cy-8],[17,cy+4]].forEach(([x,y])=>{ s.on(x,Math.round(y),"#9a6cc4"); s.on(x+1,Math.round(y),"#7244a0"); });
 // eyes on top
 [[36,cy-11],[45,cy-10]].forEach(([x,y])=>{ s.ball(x,Math.round(y),3.6,3.4,T.slice(2),{bias:.3});
   s.set(x,Math.round(y),"#f5d65a"); s.set(x+1,Math.round(y),OUT); s.set(x+1,Math.round(y)+1,OUT); s.set(x-1,Math.round(y)-1,W); });
 // mouth
 s.line(34,Math.round(cy+1),53,Math.round(cy-1),OUT); if(atk){ s.rect(40,Math.round(cy+1),10,2,"#c4304a"); }
 // front leg
 s.capsule(42,cy+6,46,base-1,3,2.8,T.slice(1)); s.rect(44,base-2,6,2,T[2]);
 crown(s,37,Math.round(cy-16));
 return fin(s);
}

/* 8 · lightning wyvern --------------------------------------------------- */
function wyvern(f,atk){
 const s=new PX.Spr(70,56), Y=R.gold, wy=[-12,-2,10,-2][f];
 const wing=(side)=>{ const bx=side?36:28, by=26, tipx=bx+(side?24:-22), tipy=by+wy;
   const pts=[[bx,by],[tipx,tipy-6],[tipx+(side?4:-4),tipy],[bx+(side?14:-12),by+12+wy*.3],[bx+(side?4:-2),by+8]];
   s.poly(pts,(x,y)=>((x+y)%9===0)?STORM[1]:STORM[side?3:2]);
   s.line(bx,by,tipx,tipy-6,STORM[4]); s.line(tipx,tipy-6,bx+(side?14:-12),by+12+wy*.3,Y[3]); };
 wing(false);
 // tail with lightning tip
 s.capsule(24,34,6,44,4,1.6,STORM.slice(1)); s.poly([[2,40],[7,42],[4,44],[8,48],[1,44],[4,43]],Y[3]);
 // body
 s.ball(32,34,12,8,STORM.slice(1),{bias:.2});
 s.ball(33,37,7,4,["#3a6a8f","#5d9cc0","#8fcbe0"],{bias:.3});
 // legs
 s.capsule(28,40,26,48,2.6,2,STORM.slice(1)); s.capsule(38,40,40,48,2.6,2,STORM.slice(1));
 s.set(25,49,Y[3]); s.set(27,49,Y[3]); s.set(39,49,Y[3]); s.set(41,49,Y[3]);
 // neck + head
 s.capsule(40,30,52,20,4.6,3.6,STORM.slice(1));
 s.ball(55,18,6,4.6,STORM.slice(1),{bias:.25}); s.rect(58,19,6,3,STORM[3]); s.set(63,20,STORM[2]);
 s.set(56,16,Y[4]); s.set(57,16,Y[3]); s.set(55,16,OUT);
 s.line(52,14,48,8,Y[3]); s.line(55,14,54,8,Y[3]);
 if(atk){ s.line(64,20,69,18,Y[5]); s.line(64,21,69,23,Y[4]); }
 // spine bolts
 [[26,26],[31,25],[36,25],[44,23]].forEach(([x,y])=>{ s.set(x,y,Y[3]); s.set(x+1,y-1,Y[4]); });
 wing(true);
 return fin(s);
}

/* 9 · prism guardian knight (floating armour) ---------------------------- */
function knight(f,atk){
 const s=new PX.Spr(58,62), Wh=R.white, G=R.gold, P=R.purple, h=[0,1,1,0][f];
 // cape
 for(let y=22;y<56;y++){ const wave=Math.round(Math.sin(y*.3+f*1.5)*1.5);
   for(let x=14+wave-(y-22)*.2;x<30;x++)s.set(Math.round(x),y+h,x<18+wave?P[2]:P[3]); }
 // halo
 for(let a=0;a<20;a++){ const ang=a/20*Math.PI*2; s.set(Math.round(31+Math.cos(ang)*8),Math.round(4+h+Math.sin(ang)*2),a%3===f%3?G[5]:G[3]); }
 // body armour
 s.ball(31,32+h,11,10,Wh.slice(1),{bias:.15});
 s.rect(22,31+h,19,2,G[2]); s.set(31,31+h,"#5fa8e0"); s.set(32,31+h,"#9fd8f4");
 s.line(31,24+h,31,40+h,Wh[2]); s.line(24,36+h,38,36+h,Wh[2]);
 s.ball(22,25+h,5,4,G.slice(1),{bias:.25}); s.ball(40,25+h,5,4,G.slice(1),{bias:.25});
 // floating gauntlet / sword
 const sy=atk?-12:0;
 s.capsule(42,30+h,47,36+h+sy,3,3.4,Wh.slice(1));
 s.line(48,40+h+sy,48,14+h+sy,"#c8f0ff"); s.line(49,40+h+sy,49,14+h+sy,"#7ee8e0"); s.set(48,13+h+sy,W);
 s.rect(45,40+h+sy,7,2,G[3]);
 // legs fade into light
 for(let y=42;y<54;y++){ const w=Math.max(0,8-(y-42)*.6);
   for(let x=31-w;x<31+w;x++)if((x+y)%2===0||y<47)s.set(Math.round(x),y+h,y<47?Wh[2]:"#c8f0ff"); }
 // helmet
 s.ball(32,17+h,7,7,Wh.slice(1),{bias:.2});
 s.rect(32,16+h,7,2,"#1c1626"); s.rect(35,16+h,2,5,"#1c1626"); s.set(33,16+h,"#7ee8e0"); s.set(37,16+h,"#d0fff6"); s.set(38,16+h,"#7ee8e0");
 s.line(26,17+h,30,10+h,G[3]); s.line(25,18+h,28,12+h,G[2]);
 s.shard(30,11+h,3,7,-1,G);
 // prism shield (rainbow facets)
 const rb=["#ef5a6a","#f08f4f","#f5d65a","#5aa84f","#3f74b8","#7244a0"];
 const sx=15, sy2=32+h;
 s.poly([[sx-8,sy2-6],[sx,sy2-12],[sx+8,sy2-6],[sx+6,sy2+8],[sx,sy2+13],[sx-6,sy2+8]],(x,y)=>rb[Math.abs(Math.floor((x-y*.5+f)/2.2))%6]);
 s.line(sx,sy2-11,sx,sy2+12,W); s.set(sx-3,sy2-5,W);
 return fin(s);
}

/* 10 · chaos eye --------------------------------------------------------- */
function chaoseye(f,atk){
 const s=new PX.Spr(60,60), F=FLESH;
 // tentacles
 for(let i=0;i<6;i++){ const bx=16+i*5.6, ph=f*1.4+i;
   let x=bx, y=38;
   for(let k=0;k<6;k++){ const nx=bx+Math.sin(ph+k*.9)*(2+k*.6), ny=38+k*3.4;
     s.capsule(x,y,nx,ny,2.8-k*.35,2.4-k*.35,F.slice(1)); x=nx; y=ny; }
   s.set(Math.round(x),Math.round(y)+1,F[4]); }
 // spikes ring
 for(let i=0;i<10;i++){ const a=i/10*Math.PI*2-Math.PI/2, r=20+(i+f)%2;
   s.shard(Math.round(30+Math.cos(a)*16),Math.round(26+Math.sin(a)*16),4,Math.max(4,7+Math.sin(a)*2),Math.round(Math.cos(a)*4),[F[0],F[1],F[2],F[3],F[4]]); }
 // eyeball
 s.ball(30,26,17,17,["#4a3a5e","#8a87a0","#c8c4d8","#ece8f4","#ffffff"],{bias:.2});
 // veins
 [[16,20,22,24],[44,18,39,23],[18,36,24,31],[42,36,37,31]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#d06080"));
 // iris + pupil looking around
 const lx=[2,3,2,0][f]+(atk?0:0), ly=[0,1,2,1][f];
 s.ball(32+lx,26+ly,8.5,8.5,F.slice(2),{bias:.2});
 const pc=atk?"#ffffff":OUT;
 s.rect(31+lx,19+ly,3,15,pc); s.rect(30+lx,22+ly,5,9,pc);
 s.set(28+lx,22+ly,W); s.set(29+lx,21+ly,W); s.set(28+lx,21+ly,F[5]);
 return fin(s);
}

/* 11 · final core dragon ------------------------------------------------- */
function dragon(f,atk){
 const s=new PX.Spr(72,62), C=CRIMSON, L=R.lava, wy=[-12,-3,9,-3][f];
 const wing=(side)=>{ const bx=side?38:30, by=28, tx=bx+(side?26:-24), ty=by+wy-4;
   const pts=[[bx,by],[tx,ty-6],[tx+(side?6:-6),ty+2],[bx+(side?18:-16),by+16+wy*.3],[bx+(side?6:-4),by+10]];
   s.poly(pts,(x,y)=>((x*3+y)%11===0)?C[1]:C[side?3:2]);
   s.line(bx,by,tx,ty-6,C[4]); s.line(tx,ty-6,bx+(side?10:-8),by+15+wy*.3,C[1]); s.line(tx,ty-6,bx+(side?18:-16),by+16+wy*.3,C[1]); };
 wing(false);
 // tail
 s.capsule(26,42,10,50,5,2,C.slice(1)); s.capsule(10,50,3,44,2,1.4,C.slice(1)); s.shard(3,44,4,6,-1,[C[0],C[2],C[4],L[4],L[5]]);
 // body + legs
 s.ball(34,40,13,10,C.slice(1),{bias:.15});
 s.capsule(28,46,26,57,3.4,3,C.slice(1)); s.capsule(42,46,44,57,3.4,3,C.slice(1));
 [[24,58],[27,58],[42,58],[45,58]].forEach(([x,y])=>s.set(x,y,"#efdcaa"));
 // glowing core in the chest (pulses)
 const pr=atk?5.4:[3.6,4,4.4,4][f];
 s.ball(38,40,pr,pr,L.slice(2),{bias:.6}); s.set(37,39,W);
 for(let a=0;a<8;a++){ const ang=a/8*Math.PI*2+f*.4; s.on(Math.round(38+Math.cos(ang)*(pr+2)),Math.round(40+Math.sin(ang)*(pr+2)),L[4]); }
 // neck + head
 s.capsule(42,34,54,22,5,4,C.slice(1));
 s.ball(58,20,7,5.6,C.slice(1),{bias:.25}); s.rect(61,21,8,4,C[3]); s.rect(62,24,6,1,C[1]);
 s.set(59,17,"#ffd27a"); s.set(60,17,L[4]); s.set(58,17,OUT);
 s.shard(55,15,3,9,-5,["#3a2a1a","#6b553a","#b39762","#d2b87e","#efdcaa"]);
 s.shard(59,15,3,7,-3,["#3a2a1a","#6b553a","#b39762","#d2b87e","#efdcaa"]);
 if(atk){ s.rect(68,21,4,4,L[4]); s.set(70,22,L[5]); s.set(69,23,W); }
 // back spikes
 [[28,30],[33,29],[38,29],[46,27]].forEach(([x,y])=>s.shard(x,y+1,3,5,-1,[C[0],C[2],C[4],"#efdcaa","#fff"]));
 wing(true);
 return fin(s);
}

const GOLEM_FROST={st:["#26405e","#3a6a8f","#5d9cc0","#8fcbe0","#c6ecf5","#f4fdff"],cr:R.ice,eye:"#f4fdff"};
const BOSSES=[
 {name:"크리스탈 골렘",gen:golem},
 {name:"드론 퀸",gen:queen},
 {name:"산성 슬라임 킹",gen:slimeking},
 {name:"서리 야수왕",gen:yeti},
 {name:"포자 버섯 대왕",gen:mushking},
 {name:"톱니 거미 공장장",gen:sawspider},
 {name:"용암 거북 대왕",gen:turtle},
 {name:"독 두꺼비 대왕",gen:toad},
 {name:"번개 와이번",gen:wyvern},
 {name:"프리즘 수호기사",gen:knight},
 {name:"혼돈의 눈",gen:chaoseye},
 {name:"최종 코어 드래곤",gen:dragon},
];
PX.boss=function(i){
 i=((i|0)%12+12)%12;
 return PX.cache("boss:"+i,()=>{ const b=BOSSES[i];
   return {name:b.name,move:[0,1,2,3].map(f=>b.gen(f,false)),attack:b.gen(0,true)}; });
};
})();
