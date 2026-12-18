/* SD 서바이버 · 보스 12종 도트 (오른쪽을 보는 그림)
   PX.boss(i) -> { move:[canvas x4], attack:canvas, name } · 몸 아래가 캔버스 바닥
   보스 마감 규칙(bossFin): 왼쪽 위 테두리 빛 · 오른쪽 아래 그림자 · 표면 질감.
   빛나는 부분(눈·핵·결정)은 glow()로 표시해서 명암을 넣지 않는다. */
(function(){
"use strict";
const PX=window.PX, OUT=PX.OUT, R=PX.R, W="#ffffff";
const STONE_B=["#181a2a","#262c44","#3a4262","#566088","#7e8aae","#b0bcd8"];
const STORM=["#141a33","#1f2a4f","#2f4a85","#3f74b8","#5fa8e0","#9fd8f4"];
const BASALT=["#151016","#221a22","#34282e","#4a3a3e","#625052","#7e6a6a"];
const FLESH=["#2a1030","#4a1a4a","#7a2a6a","#b0407e","#e06a9a","#ffa6c4"];
const CRIMSON=["#1e0a12","#3e1020","#6a1a2a","#9a2634","#c83c3c","#f0705a"];
const TOAD=["#141e10","#22321a","#354a22","#4f662c","#70843a","#98a450"];
const ACID=["#0c2016","#153a26","#215e36","#358a40","#62b646","#aee468"];
const SOCKET="#100a16";

/* colours that glow are never shaded by bossFin */
const EMIT=new Set();
const glow=c=>{ EMIT.add(c); return c; };
/* finishing pass shared by every boss: rim light on edges facing the light (top-left),
   core shadow on edges facing away (bottom-right), optional surface grain, outline */
function bossFin(s,o={}){
 const w=s.w, h=s.h, src=s.p, out=src.slice(), rnd=PX.rng(o.seed||7), dark=o.dark||"#08050e", rim=o.rim||"#ffffff";
 const empty=(x,y)=>!s.get(x,y);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const c=src[y*w+x]; if(!c||c===OUT||c===SOCKET||EMIT.has(c))continue;
   let col=c;
   const far=empty(x,y+1)||empty(x+1,y), near=empty(x,y-1)||empty(x-1,y);
   if(far)col=PX.mix(col,dark,.34);
   else if(near)col=PX.mix(col,rim,.26);
   else if(o.grain&&rnd()<o.grain)col=PX.mix(col,dark,.18);
   out[y*w+x]=col; }
 s.p=out; return PX.toCanvas(s.outline());
}
/* menacing slit eye: dark socket, glowing core, one hot pixel */
function slitEye(s,x,y,len,col,hot){
 s.rect(x-1,y-1,len+2,3,SOCKET); s.rect(x,y,len,1,glow(col)); if(hot)s.set(x+len-1,y,glow(hot)); }

/* 0 · crystal golem: hunched stone brute, crystals erupting from its back -------- */
function golem(f,atk,pal){
 const P=pal||{st:STONE_B,cr:R.crystal,eye:"#9fe8ff",hot:"#f0ffff"}, s=new PX.Spr(64,60), bob=atk?0:[0,1,0,1][f], sw=atk?0:[1,0,-1,0][f];
 // legs: short, wide stance
 s.capsule(23,46,21,55-(f===1?1:0),5,4.4,P.st.slice(1)); s.capsule(40,46,42,55-(f===3?1:0),5,4.4,P.st.slice(1));
 s.rect(15,55-(f===1?1:0),12,3,P.st[2]); s.rect(37,55-(f===3?1:0),12,3,P.st[2]);
 // back crystals (big, glowing tips)
 s.shard(19,24+bob,7,16,-3,P.cr); s.shard(28,19+bob,8,21,-1,P.cr); s.shard(37,21+bob,7,17,2,P.cr); s.shard(14,30+bob,5,10,-4,P.cr);
 // torso: wide and hunched forward
 s.ball(31,36+bob,17,12.5,P.st.slice(1),{bias:.1});
 // stone plates + glowing cracks
 [[20,30],[21,31],[22,31],[23,32]].forEach(([x,y])=>s.on(x,y+bob,P.st[1]));
 [[36,40],[37,41],[38,41],[39,42],[28,44],[29,43]].forEach(([x,y])=>s.on(x,y+bob,glow(P.cr[3])));
 // core heart
 s.ball(33,36+bob,4.6,4.6,[P.cr[2],P.cr[3],glow(P.cr[4]),glow(P.cr[5])],{bias:.5}); s.on(32,35+bob,glow(P.hot));
 // head sunk between the shoulders, glowing visor slit
 s.ball(38,25+bob,7,5.4,P.st.slice(1),{bias:.2});
 s.rect(36,22+bob,8,1,P.st[1]);
 slitEye(s,37,25+bob,6,P.eye,P.hot);
 // arms: long, knuckles near the ground
 const ay=atk?-15:0, lf=[10,47+sw+bob+ay], rf=[54,46-sw+bob+ay];
 s.capsule(17,29+bob,lf[0]+1,lf[1]-5,5,4.6,P.st.slice(1)); s.capsule(46,29+bob,rf[0]-1,rf[1]-5,5,4.6,P.st.slice(1));
 s.ball(lf[0],lf[1],6.4,5.4,P.st.slice(1),{bias:.2}); s.ball(rf[0],rf[1],6.8,5.6,P.st.slice(1),{bias:.2});
 s.shard(lf[0]-1,lf[1]-3,3,6,-1,P.cr); s.shard(rf[0]+1,rf[1]-3,4,7,1,P.cr);
 // shoulder crystals
 s.shard(16,28+bob,6,12,-3,P.cr); s.shard(47,27+bob,6,12,3,P.cr);
 return bossFin(s,{seed:11,grain:.12});
}

/* 1 · drone queen (mothership) ------------------------------------------- */
function queen(f,atk){
 const s=new PX.Spr(64,46), M=R.metal, P=R.purple, y=f%2;
 // rotor arms + blades
 [[8,12],[56,12],[16,6],[48,6]].forEach(([x,yy],i)=>{
   s.line(32,20,x,yy+4,M[2]); s.rect(x-1,yy+2,3,3,M[3]);
   const L=[[7,3],[3,7],[6,4],[2,6]][(f+i)%4][0];
   for(let k=-L;k<=L;k++)s.set(x+k,yy+1,Math.abs(k)===L?M[3]:M[4]); });
 // hull with armour seams
 s.ball(32,27,25,9.5,M.slice(1),{bias:.15});
 for(let x=0;x<64;x++){ s.on(x,28,M[1]); }
 [14,24,40,50].forEach(x=>{ s.on(x,24,M[1]); s.on(x,25,M[1]); s.on(x,31,M[1]); });
 // running lights ring
 for(let i=0;i<9;i++){ const x=12+i*5; s.on(x,30,glow((i+f)%3===0?"#ff9ec4":"#b8407a")); }
 // glass dome with a dark brain-core inside
 s.ball(32,20,11,7.5,P.slice(1),{clip:(x,yy)=>yy>23,bias:.3});
 s.ball(33,20,4,3,[glow("#ff5fa2"),glow("#ff9ec4")],{clip:(x,yy)=>yy>23,bias:.4});
 s.on(27,16,W); s.on(28,15,P[5]);
 // antenna spikes
 [25,32,39].forEach((x,i)=>{ s.line(x,13,x+(i-1),9-(i===1?3:0),M[3]); s.set(x+(i-1),8-(i===1?3:0),glow("#ff5fa2")); });
 // under-eye (red sensor that tracks)
 s.ball(32,35,6,3.6,M.slice(0,4),{bias:.3});
 const ex=32+[0,1,0,-1][f];
 s.rect(ex-2,35,5,1,SOCKET); s.set(ex-1,35,glow("#c4304a")); s.set(ex,35,glow(atk?"#fff4f0":"#ff3c5a")); s.set(ex+1,35,glow("#c4304a"));
 // dangling claws
 [20,44].forEach((x,i)=>{ s.capsule(x,35,x+(i?3:-3),41+y,1.6,1.2,M.slice(2)); s.set(x+(i?4:-4),42+y,M[4]); s.set(x+(i?2:-2),43+y,M[4]); });
 return bossFin(s,{seed:12});
}

/* 2 · acid slime overlord: a toxic mass with something it swallowed inside ------ */
function slimeking(f,atk){
 const s=new PX.Spr(64,54), A=ACID, k=atk?[1.2,.76,0]:[[1,1,0],[1.12,.87,0],[.93,1.1,5],[1.05,.95,2]][f];
 const rx=24*k[0], ry=18*k[1], base=52-k[2], cx=31, cy=base-ry*.8;
 s.ball(cx,cy,rx,ry,A,{clip:(x,y)=>y+.5>base,bias:.2});
 // acid spikes crowning the top (crystallised acid, not a crown)
 [-12,-5,2,9].forEach((dx,i)=>{ const x=Math.round(cx+dx*k[0]), top=Math.round(cy-ry*Math.sqrt(Math.max(0,1-(dx*k[0]/rx)**2)));
   s.shard(x,top+3,4,Math.round([6,10,9,5][i]*k[1])+2,dx<0?-1:1,[A[1],A[2],A[3],A[4],glow("#d8ff8a")]); });
 // murky core with a swallowed skull
 s.oval(cx-8,cy+4,rx*.34,ry*.36,(x,y)=>s.get(x,y)?A[1]:null);
 const sk=PX.rows([".bbbb.","bbbbbb","bkbbkb","bbbbbb",".b.b.."],{b:"#7f8f6a",k:A[0]});
 s.blit(sk,Math.round(cx-11),Math.round(cy+1));
 s.line(Math.round(cx-6),Math.round(cy+8),Math.round(cx-2),Math.round(cy+6),"#6a7858");
 // eyes: angry glowing slits under heavy brows
 const ey=Math.round(cy-ry*.22), ex=Math.round(cx+rx*.28);
 slitEye(s,ex-5,ey,3,"#eaff6a","#ffffe0"); slitEye(s,ex+3,ey,3,"#eaff6a","#ffffe0");
 s.line(ex-7,ey-3,ex-2,ey-1,SOCKET); s.line(ex+8,ey-3,ex+3,ey-1,SOCKET);
 // jagged maw
 const my=Math.round(cy+ry*.18), mh=atk?6:3;
 s.rect(ex-6,my,15,mh,SOCKET);
 for(let i=0;i<8;i++)s.set(ex-6+i*2,my,"#e4eccc");
 for(let i=0;i<7;i++)s.set(ex-5+i*2,my+mh-1,"#b8c09c");
 if(atk)s.rect(ex-3,my+2,9,2,glow("#9cff5a"));
 // base and drips
 for(let x=0;x<64;x++)s.on(x,base-1,A[1]);
 [[cx-rx*.78,3],[cx+rx*.66,4],[cx-rx*.25,2],[cx+rx*.2,3]].forEach(([x,l],i)=>{ x=Math.round(x); const L=l+(f+i)%2;
   for(let j=0;j<L;j++)s.set(x,base-1+j,A[3]); s.set(x,base-1+L,glow("#9cff5a")); });
 // rising bubbles
 [[-15,-4],[15,-1],[8,-11],[-4,-12]].forEach(([dx,dy],i)=>{ const x=Math.round(cx+dx*k[0]), y=Math.round(cy+dy*k[1]-((f+i)%4));
   s.on(x,y,glow("#d8ff8a")); s.on(x+1,y,A[4]); s.on(x,y+1,A[4]); });
 return bossFin(s,{seed:2});
}

/* 3 · frost beast king (yeti) -------------------------------------------- */
function yeti(f,atk){
 const s=new PX.Spr(64,60), Wh=["#4a5670","#7a88a4","#a8b6cc","#cfdae8","#eef4fa","#ffffff"], I=R.ice, bob=atk?0:[0,1,0,1][f], sw=atk?0:[1,0,-1,0][f];
 s.capsule(23,46,22,55-(f===1?1:0),5.4,4.6,Wh.slice(1)); s.capsule(38,46,39,55-(f===3?1:0),5.4,4.6,Wh.slice(1));
 s.rect(15,55-(f===1?1:0),12,3,I[1]); s.rect(33,55-(f===3?1:0),12,3,I[1]);
 for(let i=0;i<4;i++){ s.set(16+i*3,55-(f===1?1:0),I[4]); s.set(34+i*3,55-(f===3?1:0),I[4]); }
 // ice spikes along the back
 s.shard(14,34+bob,6,13,-4,I); s.shard(20,27+bob,7,15,-3,I); s.shard(28,23+bob,6,12,-1,I);
 s.ball(30,38+bob,16,13.5,Wh.slice(1),{bias:.1});
 // shaggy fur fringe
 for(let i=0;i<16;i++){ const x=16+i*2, y=49+bob+(i%2); s.set(x,y,Wh[2]); s.set(x,y+1,(i%3)?null:Wh[1]); }
 [[22,32],[26,30],[20,38],[34,34]].forEach(([x,y])=>{ s.on(x,y+bob,Wh[2]); s.on(x+1,y+1+bob,Wh[2]); });
 // face: dark ice mask, glowing eyes, fangs
 s.ball(38,27+bob,8,6.4,["#142438","#1e3650","#2c5070","#3a6a8f"],{bias:.3});
 s.line(32,23+bob,45,24+bob,Wh[3]); s.line(32,22+bob,44,23+bob,Wh[4]); // heavy fur brow
 slitEye(s,34,26+bob,3,"#8ff4ff","#f0ffff"); slitEye(s,40,26+bob,3,"#8ff4ff","#f0ffff");
 s.rect(36,30+bob,8,2,SOCKET); s.set(37,31+bob,"#f4fdff"); s.set(42,31+bob,"#f4fdff"); s.set(37,32+bob,"#c6ecf5"); s.set(42,32+bob,"#c6ecf5");
 // ice horns
 s.shard(31,23+bob,3,10,-5,I); s.shard(45,23+bob,3,10,5,I);
 // arms with ice claws
 const ay=atk?-16:0, lf=[12,46+sw+bob+ay], rf=[51,46-sw+bob+ay];
 s.capsule(19,32+bob,lf[0],lf[1]-3,5.4,6,Wh.slice(1)); s.capsule(45,32+bob,rf[0],rf[1]-3,5.4,6,Wh.slice(1));
 [lf,rf].forEach(([hx,hy])=>[[hx-3,hy+1],[hx,hy+2],[hx+3,hy+1]].forEach(([x,y])=>{ s.set(x,y,I[4]); s.set(x,y+1,I[3]); s.set(x,y+2,I[2]); }));
 return bossFin(s,{seed:3,grain:.06,rim:"#e8f8ff"});
}

/* 4 · spore colossus: fungal giant, eyes glowing out of the shade of its cap ---- */
function mushking(f,atk){
 const s=new PX.Spr(64,60), C=R.purple, bob=atk?2:[0,1,0,1][f], k=atk?[1.08,.9]:[[1,1],[1.04,.95],[.97,1.04],[1.02,.98]][f];
 const ST=["#241a20","#3c2c32","#5e4848","#82685c","#a68c78","#cab49a"];
 // root legs splaying out
 // flared root base: thick roots gripping the ground
 s.poly([[21,50+bob],[43,50+bob],[49,58],[15,58]],(x,y)=>x<28?ST[3]:x<37?ST[2]:ST[1]);
 [[16,-4],[24,-2],[40,2],[48,4]].forEach(([x,d],i)=>{ const up=(i+f)%2; s.capsule(x-d*2,53+bob,x+d,57,2.6,2,ST.slice(0,5)); s.set(x+d+(d<0?-1:1),58-up,ST[1]); });
 // stalk body
 s.capsule(32,49+bob,32,30+bob,10,8,ST.slice(1));
 for(let y=33;y<48;y++)if(y%3===0){ s.on(27,y+bob,ST[1]); s.on(36,y+bob,ST[2]); s.on(30,y+1+bob,ST[2]); s.on(33,y+2+bob,ST[1]); }
 // glowing veins on the stalk
 [[29,40],[30,41],[30,42],[35,37],[35,38],[36,39]].forEach(([x,y])=>s.on(x,y+bob,glow("#b4f06a")));
 // root arms with claw tips
 const ay=atk?-11:0, sw=[1,0,-1,0][f];
 const lh=[14,45+bob+sw+ay], rh=[51,44+bob-sw+ay];
 s.capsule(24,34+bob,lh[0],lh[1],3.4,2.2,ST.slice(1,5)); s.capsule(41,34+bob,rh[0],rh[1],3.4,2.2,ST.slice(1,5));
 [lh,rh].forEach(([x,y],i)=>{ const d=i?1:-1; s.line(x,y,x+d*2,y+4,ST[2]); s.line(x,y,x-d,y+4,ST[2]); s.set(x+d*2,y+5,ST[4]); s.set(x-d,y+5,ST[4]); });
 // cap
 const cy=Math.round(24+bob), rx=28*k[0], ry=16*k[1];
 s.oval(32,cy+3,rx*.84,4.4,(x,y)=>(x%2)?"#1a1022":"#26182e"); // gills underneath
 s.ball(32,cy,rx,ry,C,{clip:(x,y)=>y>cy+1,bias:.05});
 for(let x=0;x<64;x++){ s.on(x,cy+1,C[1]); }
 // drooping cap edge
 [[6,cy+2],[12,cy+3],[52,cy+3],[58,cy+2]].forEach(([x,y])=>{ s.set(Math.round(32+(x-32)*k[0]),y,C[2]); s.set(Math.round(32+(x-32)*k[0]),y+1,C[1]); });
 // glowing spore spots
 [[18,cy-6],[30,cy-12],[43,cy-8],[25,cy-1],[39,cy-2],[51,cy-2],[12,cy-1],[35,cy-9]].forEach(([x,y],i)=>{
   const xx=Math.round(32+(x-32)*k[0]), yy=Math.round(cy+(y-cy)*k[1]);
   s.on(xx,yy,glow("#d8ff9a")); s.on(xx+1,yy,glow("#9ce06a")); s.on(xx,yy+1,glow("#9ce06a")); if(i%2)s.on(xx+1,yy+1,"#5aa84f"); });
 // shade cast by the cap onto the stalk, with eyes glowing in it
 for(let x=22;x<43;x++){ s.on(x,cy+4,"#1a1218"); s.on(x,cy+5,"#241a22"); s.on(x,cy+6,(x%2)?"#2e2028":null); }
 slitEye(s,31,cy+7,2,"#f0ff8a","#ffffe0"); slitEye(s,37,cy+7,2,"#f0ff8a","#ffffe0");
 s.line(32,cy+11,39,cy+12,SOCKET); if(atk){ s.rect(33,cy+11,6,2,SOCKET); s.set(35,cy+12,glow("#b4f06a")); }
 // drifting spores
 for(let i=0;i<7;i++){ const x=4+i*9+(f*3+i*5)%7, y=(6+i*7+f*5)%20+1; s.set(x,y,glow(i%2?"#d8ff9a":"#9ce06a")); }
 return bossFin(s,{seed:4,grain:.08});
}

/* 5 · saw-spider foreman: armoured walker with a buzz-saw arm -------------------- */
function sawspider(f,atk){
 const s=new PX.Spr(68,54), M=["#121422","#1c2032","#2c3148","#424a66","#66708e","#9ea8c2"], lift=[[1,0,1,0],[0,1,0,1]][f%2];
 const leg=(i,near)=>{ const jx=20+i*7, jy=29, up=lift[i]^(near?1:0), kx=jx+[-12,-5,5,12][i], ky=20-up*2+(near?0:2);
   const fx=kx+[-5,-2,2,5][i], fy=(near?51:48)-up*2, c=near?M.slice(1,5):M.slice(0,4);
   s.capsule(jx,jy,kx,ky,4,3.2,c); s.capsule(kx,ky,fx,fy,3.2,1.6,c);
   s.set(kx,ky-1,glow("#ffb03a")); s.set(fx,fy,M[5]); };
 for(let i=0;i<4;i++)leg(i,false);
 // armoured abdomen
 s.ball(27,31,17,11,M.slice(1),{bias:.18});
 for(let x=10;x<45;x++)for(let y=31;y<34;y++)s.on(x,y,((x+y)>>1)%2?"#f5c53a":"#1e1e2a");
 [[16,25],[22,23],[28,22],[34,23]].forEach(([x,y])=>{ s.on(x,y,M[4]); s.on(x+1,y,M[4]); s.on(x,y+1,M[1]); });
 // exhaust stacks puffing
 s.rect(17,14,3,7,M[2]); s.rect(23,12,4,9,M[3]); s.set(24,11,(f%2)?"#5a5670":"#8a87a0"); s.set(18,13,(f%2)?"#8a87a0":"#5a5670");
 s.set(25-(f%2),9-(f%2),"#4a4554");
 // head with a cluster of red eyes and mandibles
 s.ball(46,31,8,6.6,M.slice(1),{bias:.25});
 [[47,28],[50,28],[49,30],[52,30]].forEach(([x,y],i)=>{ s.set(x,y,glow(i<2?"#ff3c5a":"#ff7a8a")); s.set(x-1,y,SOCKET); });
 s.line(52,34,55,36,M[4]); s.line(50,35,52,38,M[4]); s.set(55,37,M[5]); s.set(52,39,M[5]);
 for(let i=0;i<4;i++)leg(i,true);
 // saw blade (spinning teeth)
 const cx=58, cy=atk?22:29, r=9;
 s.capsule(50,32,cx-2,cy,2,2,M.slice(2));
 s.ball(cx,cy,r,r,R.steel.slice(1),{bias:.3});
 for(let i=0;i<12;i++){ const a=i/12*Math.PI*2+f*.26; s.set(Math.round(cx+Math.cos(a)*(r+1)),Math.round(cy+Math.sin(a)*(r+1)),R.steel[5]); s.set(Math.round(cx+Math.cos(a+.12)*(r+2)),Math.round(cy+Math.sin(a+.12)*(r+2)),R.steel[4]); }
 for(let i=0;i<4;i++){ const a=i/4*Math.PI*2+f*.4; s.line(cx,cy,Math.round(cx+Math.cos(a)*(r-2)),Math.round(cy+Math.sin(a)*(r-2)),R.steel[2]); }
 s.ball(cx,cy,2,2,["#a8782a","#d8a83a","#f5d65a"]);
 if(atk)[[cx+r+3,cy-2],[cx+r+2,cy+3],[cx+r+4,cy]].forEach(([x,y])=>s.set(x,y,glow("#ffd34d")));
 return bossFin(s,{seed:5,grain:.05});
}

/* 6 · lava turtle king --------------------------------------------------- */
function turtle(f,atk){
 const s=new PX.Spr(68,50), Sk=["#2a1418","#4a2420","#6e3a2a","#94583a","#b87a4e"], L=R.lava, bob=[0,1,0,1][f];
 // legs: thick pillars with claws
 [[14,42],[26,44],[42,44],[52,42]].forEach(([x,y],i)=>{ const up=(i+f)%2; s.capsule(x,y-5+bob,x+(i<2?-1:1),y+2-up,5,4.4,Sk.slice(1));
   s.set(x-2,y+3-up,"#efdcaa"); s.set(x+1,y+3-up,"#efdcaa"); });
 // head: beaked, angry
 const hx=atk?60:58, hy=34+bob;
 s.capsule(47,35+bob,hx-3,hy,5,4.4,Sk.slice(1));
 s.ball(hx,hy-1,6.4,5.4,Sk.slice(1),{bias:.25});
 s.poly([[hx+3,hy-1],[hx+8,hy],[hx+4,hy+3]],Sk[1]);
 slitEye(s,hx-1,hy-3,3,"#ffb03a","#fff0c0");
 s.line(hx-3,hy-5,hx+3,hy-4,Sk[0]);
 if(atk){ s.rect(hx+5,hy,3,2,glow(L[4])); s.set(hx+8,hy,glow(L[5])); }
 // basalt shell, split into plates by glowing lava seams
 s.ball(31,30+bob,24,15,BASALT.slice(1),{clip:(x,y)=>y>37+bob,bias:.1});
 for(let x=0;x<68;x++){ s.on(x,37+bob,"#3a1c18"); s.on(x,36+bob,"#5a2c22"); }
 const seams=[[[10,33],[16,27],[22,26],[28,21]],[[28,21],[34,26],[42,26],[48,32]],[[22,26],[24,33]],[[34,26],[36,34]],[[42,26],[50,25]],[[16,27],[13,22]]];
 seams.forEach(pts=>{ for(let i=1;i<pts.length;i++){ const [x0,y0]=pts[i-1],[x1,y1]=pts[i], n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
   for(let j=0;j<=n;j++){ const x=Math.round(x0+(x1-x0)*j/n), y=Math.round(y0+(y1-y0)*j/n)+bob; s.on(x,y,glow((j+f)%4===0?L[5]:L[4])); s.on(x,y+1,L[2]); } } });
 // volcano vent on top
 s.rect(27,14+bob,8,3,BASALT[3]); s.rect(28,13+bob,6,1,glow(L[4])); s.set(31,12+bob,glow(L[5])); s.set(30+(f%3),11+bob-(f%2),glow(L[4]));
 if(f%2)s.set(32,9+bob,"#4a3a3e");
 return bossFin(s,{seed:6,grain:.1});
}

/* 7 · poison toad king: bloated, horned, glowing poison glands ------------------ */
function toad(f,atk){
 const s=new PX.Spr(66,52), k=atk?[1.08,.9]:[[1,1],[1.08,.88],[.94,1.1],[1.03,.96]][f], T=TOAD;
 const base=[50,50,45,48][atk?0:f], cy=base-12*k[1];
 // back legs
 s.ball(15,base-5,9,5.4,T.slice(1),{bias:.2}); s.rect(6,base-2,10,2,T[2]);
 // body
 s.ball(30,cy,22*k[0],14*k[1],T.slice(1),{clip:(x,y)=>y+.5>base,bias:.12});
 // bony horn ridge along the back
 [[16,-9],[21,-12],[27,-13],[33,-12]].forEach(([x,dy],i)=>s.shard(x,Math.round(cy+dy*k[1])+3,3,5+(i%2),-1,["#3a3226","#6a5a40","#a08a62","#d2bc8a","#efe0b0"]));
 // throat sac (pulses)
 const sac=atk?6.5:[4.4,5,4,4.6][f];
 s.ball(45,cy+5,sac+2,sac,["#6a6a30","#9a9a48","#c8c070","#e8e0a0"],{bias:.3});
 // glowing poison glands + warts
 [[22,cy-3],[34,cy-7],[16,cy+3],[28,cy+4]].forEach(([x,y])=>{ y=Math.round(y); s.on(x,y,glow("#c87cff")); s.on(x+1,y,glow("#9a5ae0")); s.on(x,y+1,glow("#9a5ae0")); });
 [[19,cy-7],[26,cy-9],[12,cy-1]].forEach(([x,y])=>{ s.on(x,Math.round(y),T[1]); s.on(x+1,Math.round(y),T[4]); });
 // eyes on top: glowing slits
 [[37,cy-11],[46,cy-10]].forEach(([x,y])=>{ y=Math.round(y); s.ball(x,y,3.8,3.4,T.slice(2),{bias:.3}); s.rect(x-1,y,4,1,SOCKET); s.rect(x,y,2,1,glow("#ffd34d")); s.line(x-3,y-3,x+2,y-2,T[0]); });
 // wide mouth
 s.line(34,Math.round(cy+1),55,Math.round(cy-1),SOCKET);
 if(atk){ s.rect(40,Math.round(cy+1),12,2,"#c4304a"); s.line(52,Math.round(cy),60,Math.round(cy-4),"#ef5a6a"); }
 // drool
 s.set(37,Math.round(cy+2),glow("#c87cff")); s.set(37,Math.round(cy+3+(f%2)),glow("#9a5ae0"));
 // front leg
 s.capsule(42,cy+6,47,base-1,3.4,3,T.slice(1)); s.rect(45,base-2,7,2,T[2]);
 return bossFin(s,{seed:7,grain:.1});
}

/* 8 · lightning wyvern --------------------------------------------------- */
function wyvern(f,atk){
 const s=new PX.Spr(70,56), Y=R.gold, wy=[-12,-2,10,-2][f];
 const wing=(side)=>{ const bx=side?36:28, by=26, tipx=bx+(side?24:-22), tipy=by+wy;
   const pts=[[bx,by],[tipx,tipy-6],[tipx+(side?4:-4),tipy],[bx+(side?14:-12),by+12+wy*.3],[bx+(side?4:-2),by+8]];
   s.poly(pts,(x,y)=>((x+y)%9===0)?STORM[1]:STORM[side?3:2]);
   s.line(bx,by,tipx,tipy-6,STORM[4]); s.line(tipx,tipy-6,bx+(side?14:-12),by+12+wy*.3,glow(Y[3])); };
 wing(false);
 // tail with lightning tip
 s.capsule(24,34,6,44,4,1.6,STORM.slice(1)); s.poly([[2,40],[7,42],[4,44],[8,48],[1,44],[4,43]],glow(Y[4]));
 // body
 s.ball(32,34,12,8,STORM.slice(1),{bias:.2});
 s.ball(33,37,7,4,["#3a6a8f","#5d9cc0","#8fcbe0"],{bias:.3});
 // legs
 s.capsule(28,40,26,48,2.8,2.2,STORM.slice(1)); s.capsule(38,40,40,48,2.8,2.2,STORM.slice(1));
 s.set(25,49,Y[3]); s.set(27,49,Y[3]); s.set(39,49,Y[3]); s.set(41,49,Y[3]);
 // neck + head
 s.capsule(40,30,52,20,4.6,3.6,STORM.slice(1));
 s.ball(55,18,6,4.6,STORM.slice(1),{bias:.25}); s.rect(58,19,6,3,STORM[3]); s.set(63,20,STORM[2]);
 s.rect(55,16,4,1,SOCKET); s.set(56,16,glow("#fff2a8")); s.set(57,16,glow("#f5d65a"));
 s.line(52,14,47,7,Y[3]); s.line(55,14,54,7,Y[3]);
 if(atk){ s.line(64,20,69,18,glow("#fffbe0")); s.line(64,21,69,23,glow(Y[4])); }
 // spine bolts
 [[26,26],[31,25],[36,25],[44,23]].forEach(([x,y])=>{ s.set(x,y,glow(Y[3])); s.set(x+1,y-1,glow(Y[4])); });
 wing(true);
 return bossFin(s,{seed:8});
}

/* 9 · prism guardian: hovering armoured knight, legs dissolve into light -------- */
function knight(f,atk){
 const s=new PX.Spr(60,64), Wh=["#3a3a54","#5a5c78","#8a8ea8","#b8bccc","#dcdfe8","#f6f7fb"], G=R.gold, P=R.purple, h=[0,1,1,0][f];
 // cape, torn hem waving
 for(let y=22;y<58;y++){ const wave=Math.round(Math.sin(y*.3+f*1.5)*1.6), x0=Math.round(13+wave-(y-22)*.22);
   for(let x=x0;x<31;x++){ if(y>52&&(x+f)%3===0)continue; s.set(x,y+h,x<x0+3?P[1]:(x<x0+6?P[2]:P[3])); } }
 // spectral lower body dissolving into light
 for(let y=41;y<58;y++){ const w=Math.max(0,7.5-(y-41)*.45);
   for(let x=Math.round(31-w);x<31+w;x++){ const solid=y<45; if(!solid&&(x+y+f)%2)continue; s.set(x,y+h,solid?Wh[2]:(y<51?glow("#9ff0ff"):glow("#5fd0e8"))); } }
 // breastplate (wide shoulders, narrow waist)
 s.poly([[19,22+h],[43,22+h],[40,33+h],[37,43+h],[25,43+h],[22,33+h]],(x,y)=>x<26?Wh[4]:x<33?Wh[3]:Wh[2]);
 s.line(31,23+h,31,42+h,G[3]); s.rect(24,37+h,14,2,G[2]); s.set(31,38+h,glow("#7ee8e0"));
 [[26,28],[36,28]].forEach(([x,y])=>{ s.on(x,y+h,Wh[1]); s.on(x+1,y+1+h,Wh[1]); });
 // pauldrons with spikes
 s.ball(20,24+h,6,4.6,G.slice(1),{bias:.25}); s.ball(42,24+h,6,4.6,G.slice(1),{bias:.25});
 s.shard(17,21+h,3,6,-2,G); s.shard(45,21+h,3,6,2,G);
 // helmet: T-visor glowing, crest
 s.ball(32,15+h,7,7.4,Wh.slice(1),{bias:.2});
 s.rect(31,14+h,8,2,SOCKET); s.rect(34,14+h,2,6,SOCKET);
 s.rect(32,14+h,6,1,glow("#9ff8ff")); s.set(37,14+h,glow("#f0ffff")); s.set(34,16+h,glow("#7ee8e0")); s.set(35,17+h,glow("#7ee8e0"));
 s.shard(29,9+h,4,9,-3,G); s.line(25,16+h,28,9+h,G[2]);
 // crystal greatsword (raised to strike when attacking)
 const sy=atk?-14:0;
 s.capsule(42,30+h,48,37+h+sy,3,3.4,Wh.slice(1));
 for(let y=6;y<41;y++){ s.set(49,y+h+sy,glow("#c8f8ff")); s.set(50,y+h+sy,glow("#7ee8e0")); s.set(51,y+h+sy,y%5?"#3ac0c0":glow("#d0fff6")); }
 s.set(50,5+h+sy,glow("#ffffff")); s.rect(45,41+h+sy,10,2,G[3]); s.set(50,43+h+sy,G[2]); s.set(50,44+h+sy,G[4]);
 // prism shield (rainbow facets)
 const rb=["#ef5a6a","#f08f4f","#f5d65a","#5aa84f","#3f74b8","#7244a0"].map(glow);
 const sx=15, sy2=33+h;
 s.poly([[sx-8,sy2-6],[sx,sy2-12],[sx+8,sy2-6],[sx+6,sy2+8],[sx,sy2+13],[sx-6,sy2+8]],(x,y)=>rb[Math.abs(Math.floor((x-y*.5+f)/2.2))%6]);
 s.line(sx,sy2-11,sx,sy2+12,glow("#fdfdff")); s.set(sx-3,sy2-5,glow("#fdfdff"));
 return bossFin(s,{seed:9});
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
 for(let i=0;i<10;i++){ const a=i/10*Math.PI*2-Math.PI/2;
   s.shard(Math.round(30+Math.cos(a)*16),Math.round(26+Math.sin(a)*16),4,Math.max(4,7+Math.sin(a)*2),Math.round(Math.cos(a)*4),[F[0],F[1],F[2],F[3],F[4]]); }
 // eyeball
 s.ball(30,26,17,17,["#3a2a4e","#6a6080","#a8a2bc","#d8d2e6","#f4f0fa"],{bias:.2});
 [[16,20,22,24],[44,18,39,23],[18,36,24,31],[42,36,37,31],[14,28,19,27]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#c04070"));
 // iris + slit pupil looking around
 const lx=[2,3,2,0][f], ly=[0,1,2,1][f];
 s.ball(32+lx,26+ly,8.5,8.5,[F[2],F[3],glow("#ff6aa0"),glow("#ffb0cc")],{bias:.2});
 const pc=atk?glow("#fff6fa"):SOCKET;
 s.rect(31+lx,19+ly,3,15,pc); s.rect(30+lx,22+ly,5,9,pc);
 s.set(28+lx,22+ly,glow("#fffaff")); s.set(29+lx,21+ly,glow("#fffaff"));
 return bossFin(s,{seed:10});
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
 s.capsule(26,42,10,50,5,2,C.slice(1)); s.capsule(10,50,3,44,2,1.4,C.slice(1)); s.shard(3,44,4,6,-1,[C[0],C[2],C[4],glow(L[4]),glow(L[5])]);
 // body + legs
 s.ball(34,40,13,10,C.slice(1),{bias:.15});
 s.capsule(28,46,26,57,3.6,3.2,C.slice(1)); s.capsule(42,46,44,57,3.6,3.2,C.slice(1));
 [[24,58],[27,58],[42,58],[45,58]].forEach(([x,y])=>s.set(x,y,"#efdcaa"));
 // glowing core in the chest (pulses) with cracks of light
 const pr=atk?5.4:[3.6,4,4.4,4][f];
 s.ball(38,40,pr,pr,[L[2],L[3],glow(L[4]),glow(L[5])],{bias:.6}); s.set(37,39,glow("#fff8e0"));
 for(let a=0;a<8;a++){ const ang=a/8*Math.PI*2+f*.4; s.on(Math.round(38+Math.cos(ang)*(pr+2)),Math.round(40+Math.sin(ang)*(pr+2)),glow(L[4])); }
 // neck + head
 s.capsule(42,34,54,22,5,4,C.slice(1));
 s.ball(58,20,7,5.6,C.slice(1),{bias:.25}); s.rect(61,21,8,4,C[3]); s.rect(62,24,6,1,C[1]);
 s.rect(57,17,4,1,SOCKET); s.set(59,17,glow("#ffd27a")); s.set(60,17,glow(L[4]));
 s.shard(55,15,3,9,-5,["#3a2a1a","#6b553a","#b39762","#d2b87e","#efdcaa"]);
 s.shard(59,15,3,7,-3,["#3a2a1a","#6b553a","#b39762","#d2b87e","#efdcaa"]);
 if(atk){ s.rect(68,21,4,4,glow(L[4])); s.set(70,22,glow(L[5])); s.set(69,23,glow("#fff8e0")); }
 // back spikes
 [[28,30],[33,29],[38,29],[46,27]].forEach(([x,y])=>s.shard(x,y+1,3,5,-1,[C[0],C[2],C[4],"#efdcaa","#fff"]));
 wing(true);
 return bossFin(s,{seed:13});
}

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
