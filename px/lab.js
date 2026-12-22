/* SD 서바이버 · 로비 그림 (도트 과학실)
   PX.lab(w,h,hz)   벽(0~hz)과 바닥(hz~h)이 있는 과학실 배경 캔버스 (1칸 = 도트 1개)
   PX.labObj(name)  벽 앞에 놓인 물건: shelf 책장 · board 게시판 · easel 칠판 · trophy 트로피장 · locker 사물함 · console 조작대
   PX.desk()        하위 메뉴 뒤에 깔리는 나무 책상 무늬 */
(function(){
"use strict";
const PX=window.PX, Spr=PX.Spr, FB=PX.FB, R=PX.R, W="#ffffff";
const WALL=["#1f2f45","#27405a","#31536e","#3d6884","#5587a0","#7fb0c0"], TRIM=["#3a2420","#6e4430","#9a6644","#c48f5c","#e8bd84"];
const TILE=["#8fb0ae","#a5c4bd","#b9d5ca","#cfe6d8"], CORK=["#8a5a34","#a8713f","#c08a50","#d6a468"], PAPER=["#b9c4b8","#dfe8da","#f2f6ea","#ffffff"];
const done=s=>PX.toCanvas(s.pad(1).outline());
const box=(s,x,y,w,h,p)=>{ s.rect(x,y,w,h,p[2]); s.rect(x,y,w,1,p[3]); s.rect(x,y,1,h,p[3]); s.rect(x,y+h-1,w,1,p[1]); s.rect(x+w-1,y,1,h,p[1]); };
const cup=(s,x,y,p,big)=>{ const w=big?9:7; s.rect(x,y,w,1,p[4]||p[3]); s.poly([[x,y+1],[x+w,y+1],[x+w-1.5,y+(big?6:4)],[x+w/2+1,y+(big?8:6)],[x+w/2-1,y+(big?8:6)],[x+1.5,y+(big?6:4)]],(i)=>i<x+w*.4?p[4]||p[3]:i<x+w*.7?p[3]:p[2]);
 s.set(x-1,y+1,p[2]); s.set(x-1,y+2,p[2]); s.set(x+w,y+1,p[2]); s.set(x+w,y+2,p[2]); const b=y+(big?8:6); s.rect(x+w/2-.5|0,b,2,1,p[2]); s.rect(x+w/2-2|0,b+1,5,2,p[1]); };
const flask=(s,x,y,c)=>{ s.rect(x+2,y,3,1,W); s.rect(x+3,y+1,1,3,"#dff4ff"); s.poly([[x+2.5,y+3],[x+4.5,y+3],[x+7,y+8],[x,y+8]],(i,j)=>j>y+4?(i<x+3?c[1]:c[0]):"#dff4ff"); s.rect(x,y+8,7,1,c[0]); s.set(x+2,y+5,W); };
const OBJ={
 shelf(){ const s=new Spr(48,60), r=PX.rng(7); box(s,0,2,48,58,TRIM); s.rect(0,0,48,3,TRIM[3]); s.rect(0,0,48,1,TRIM[4]);
   const cols=[["#c4504a","#e8837a"],["#3f74b8","#7fb0e8"],["#5aa84f","#93d36a"],["#d8a83a","#f5d65a"],["#7a4ab8","#b48cff"],["#e4e8dc","#ffffff"],["#2f8f8a","#6fd0c4"]];
   for(let k=0;k<4;k++){ const y=5+k*14; s.rect(3,y,42,11,"#2a1a1c"); s.rect(3,y+11,42,2,TRIM[3]); s.rect(3,y+12,42,1,TRIM[1]);
     let x=4; while(x<42){ const w=2+(r()*3|0), h=7+(r()*4|0), c=cols[r()*cols.length|0]; if(x+w>44)break;
       if((k===1&&x>26)||(k===2&&x<18)){ x+=w; continue; }
       s.rect(x,y+11-h,w,h,c[0]); s.rect(x,y+11-h,1,h,c[1]); if(w>2)s.rect(x+1,y+13-h,w-2,1,"#fff2a8"); x+=w; } }
   flask(s,31,21,["#3fc0b0","#a8f0e0"]); s.ball(10,39,5,4.6,["#7a86a8","#b8c4dc","#e4ecf8","#ffffff"]); s.rect(8,38,2,2,"#2a1a1c"); s.rect(11,38,2,2,"#2a1a1c"); s.rect(8,42,5,2,"#e4ecf8"); s.set(9,43,"#5e6a8a"); s.set(11,43,"#5e6a8a");
   return s; },
 board(){ const s=new Spr(52,56); s.rect(6,40,3,16,TRIM[1]); s.rect(43,40,3,16,TRIM[1]); s.rect(6,40,1,16,TRIM[3]); s.rect(43,40,1,16,TRIM[3]);
   box(s,0,2,52,40,TRIM); s.rect(3,5,46,34,CORK[1]); const r=PX.rng(3); for(let i=0;i<150;i++)s.set(3+r()*46,5+r()*34,CORK[r()<.5?0:2]);
   const note=(x,y,w,h,c,pin)=>{ s.rect(x+1,y+1,w,h,"#7a4c2a"); s.rect(x,y,w,h,c); for(let j=3;j<h-1;j+=2)s.rect(x+2,y+j,w-4-(j%4),1,"#8a97a8"); s.rect(x+(w>>1),y,2,2,pin); };
   note(6,8,15,18,PAPER[2],"#e8506a"); note(24,7,12,12,"#fff0a0","#3f74b8"); note(38,9,9,14,"#bfe8ff","#e8506a"); note(23,22,20,14,PAPER[3],"#5aa84f"); note(7,29,13,8,"#ffc8dc","#d8a83a"); return s; },
 easel(){ const s=new Spr(42,58); s.line(8,40,3,57,TRIM[2]); s.line(9,40,4,57,TRIM[1]); s.line(33,40,38,57,TRIM[2]); s.line(34,40,39,57,TRIM[1]); s.rect(20,40,2,14,TRIM[1]);
   box(s,2,6,38,36,TRIM); s.rect(5,9,32,30,"#1f4a40"); s.rect(5,9,32,1,"#16362f"); const w="#d8f0e0";
   for(let k=0;k<3;k++){ const y=14+k*8; s.rect(8,y-2,5,5,"#2f6a5a"); s.rect(16,y,k===1?14:18,1,w); s.rect(16,y+2,k===2?8:12,1,"#8fc0ae"); if(k<2){ s.line(9,y,10,y+1,"#ffe27a"); s.line(10,y+1,13,y-3,"#ffe27a"); } }
   s.rect(4,41,34,2,TRIM[3]); s.rect(9,40,5,1,W); s.rect(17,40,4,1,"#ffe27a");
   const c=[33,7]; for(let a=0;a<5;a++){ const t=-Math.PI/2+a*Math.PI*2/5; s.poly([[c[0]+Math.cos(t)*7,c[1]+Math.sin(t)*7],[c[0]+Math.cos(t+.63)*3,c[1]+Math.sin(t+.63)*3],[c[0],c[1]],[c[0]+Math.cos(t-.63)*3,c[1]+Math.sin(t-.63)*3]],(x,y)=>x+y<c[0]+c[1]?"#ffe27a":"#e8b43a"); } return s; },
 trophy(){ const s=new Spr(48,60); box(s,0,2,48,58,TRIM); s.rect(0,0,48,3,TRIM[3]); s.rect(0,0,48,1,TRIM[4]); s.rect(3,5,42,42,"#1c3550"); for(let y=5;y<47;y++)for(let x=3;x<45;x++)if((x+y)%19<3)s.set(x,y,"#274a69");
   s.rect(3,24,42,2,TRIM[3]); s.rect(3,25,42,1,TRIM[1]); cup(s,19,13,R.gold,true); cup(s,6,16,R.steel.map((c,i)=>["#454d68","#66718f","#97a3bd","#d6dee9","#ffffff"][i]||c)); cup(s,34,16,["#5c2f1a","#8a4a26","#b56a3a","#e09a62","#ffd0a0"]);
   s.rect(7,36,9,9,"#8f2238"); s.rect(8,37,7,7,"#c4304a"); s.ball(11.5,40.5,2.6,2.6,R.gold.slice(2)); cup(s,21,37,R.gold); s.rect(33,35,10,11,TRIM[1]); s.rect(34,36,8,9,PAPER[2]); s.rect(35,38,6,1,"#8a97a8"); s.rect(35,40,5,1,"#8a97a8"); s.ball(39,43,1.5,1.5,["#c4304a","#ef5a6a"]);
   s.rect(3,46,42,1,TRIM[3]); s.rect(3,49,42,8,TRIM[1]); s.rect(4,50,19,6,TRIM[2]); s.rect(25,50,19,6,TRIM[2]); s.rect(21,52,2,2,"#f5d65a"); s.rect(25,52,2,2,"#f5d65a"); s.line(6,6,14,22,"#4a7a9a"); s.line(8,6,16,22,"#38628a"); return s; },
 locker(){ const s=new Spr(34,60), m=["#23405a","#2f5a78","#4a86a4","#7fb8cc","#c0e4ea"]; for(const x of [0,17]){ s.rect(x,0,17,57,m[2]); s.rect(x,0,17,1,m[4]); s.rect(x,0,1,57,m[3]); s.rect(x+16,0,1,57,m[0]); s.rect(x,56,17,1,m[0]);
     for(let k=0;k<3;k++){ s.rect(x+4,5+k*3,9,1,m[0]); s.rect(x+4,6+k*3,9,1,m[3]); } s.rect(x+12,30,2,6,"#e8b43a"); s.rect(x+12,30,2,1,"#fff2a8"); }
   s.rect(4,18,8,9,PAPER[3]); s.ball(8,22,2.6,2.6,["#e0a878","#f7d6b0"]); s.rect(5,19,6,2,"#c4504a"); s.rect(2,57,4,3,m[0]); s.rect(28,57,4,3,m[0]); s.poly([[21,19],[29,17],[30,24],[22,26]],"#ffe27a"); return s; },
 console(){ const s=new Spr(34,46), m=R.metal; s.poly([[2,18],[32,18],[34,26],[0,26]],m[4]); s.rect(0,26,34,20,m[2]); s.rect(0,26,34,1,m[5]); s.rect(3,30,28,12,m[1]); box(s,5,0,24,18,m.slice(1)); s.rect(7,2,20,13,"#123a4a"); for(let x=0;x<18;x++)s.set(8+x,9+Math.round(Math.sin(x*.8)*3),"#7ee8e0");
   for(let k=0;k<6;k++)s.rect(5+k*4,21,2,2,["#e8506a","#ffd34d","#5aa84f"][k%3]); s.rect(6,33,8,6,"#0f2430"); s.rect(20,33,8,2,"#e8b43a"); s.rect(20,37,8,2,"#e8b43a"); return s; },
 /* ---- props of the sub-menus ---- */
 anvil(){ const s=new Spr(64,34), m=R.metal; s.poly([[2,4],[50,2],[63,7],[52,13],[42,16],[18,16],[8,11]],(x,y)=>y<4?m[5]:y<6?m[4]:y<11?m[3]:m[2]); s.rect(8,3,40,1,"#ffffff"); s.poly([[20,16],[41,16],[39,24],[44,28],[17,28],[22,24]],(x,y)=>x<26?m[3]:x<34?m[2]:m[1]); s.rect(13,28,35,5,m[2]); s.rect(13,28,35,1,m[4]); s.rect(13,32,35,1,m[0]); return s; },
 mallet(){ const s=new Spr(30,34); s.rect(13,12,4,22,TRIM[2]); s.rect(13,12,1,22,TRIM[4]); s.rect(16,12,1,22,TRIM[1]); s.rect(12,26,6,6,TRIM[1]); s.rect(1,1,28,13,R.metal[3]); s.rect(1,1,28,3,R.metal[5]); s.rect(1,11,28,3,R.metal[1]); s.rect(1,1,5,13,R.metal[4]); s.rect(24,1,5,13,R.metal[2]); s.rect(8,5,14,2,R.metal[4]); return s; },
 furnace(){ const s=new Spr(56,62), b=["#5a2a24","#7e3d2e","#a5543a","#c97450"]; s.rect(20,0,16,12,b[1]); s.rect(18,0,20,3,b[3]); s.poly([[8,12],[48,12],[54,24],[54,60],[2,60],[2,24]],(x,y)=>{ const r=y/6|0, j=(x+(r%2)*5)%10; return y%6===5||j===9?b[0]:y%6===0?b[3]:b[x<20?2:1]; });
   s.rect(11,30,34,24,b[0]); s.oval(28,34,15,8,b[0]); s.rect(13,34,30,20,"#1c0f14"); s.oval(28,35,14,7,"#1c0f14"); for(let i=0;i<26;i++){ const x=15+i, h=6+Math.abs(Math.sin(i*1.3)*8)+Math.sin(i*.5)*3; for(let y=0;y<h;y++)s.set(x,53-y,y<h*.35?"#fff0c0":y<h*.65?"#ffc87a":"#f08f4f"); }
   s.rect(4,56,48,6,R.metal[2]); s.rect(4,56,48,1,R.metal[4]); s.rect(9,20,38,2,R.gold[2]); s.rect(9,20,38,1,R.gold[4]); return s; },
 capsule(){ const s=new Spr(70,94), c=[["#e8506a","#ff9aa2"],["#3f74b8","#9fd8f4"],["#d8a83a","#fff2a8"],["#7a4ab8","#c8a0e6"],["#5aa84f","#d9f5a2"]], r=PX.rng(21);
   s.oval(35,31,32,30,(x,y,nx,ny)=>nx*nx+ny*ny>.86?"#7fb8cc":"#17334e"); for(const [x,y] of [[14,44],[24,48],[35,50],[46,48],[56,44],[18,34],[29,38],[41,39],[52,34],[12,33],[36,28],[25,26],[47,25],[58,34]]){ const k=c[r()*5|0]; s.oval(x,y,5.4,5.4,(a,b)=>b<y?k[1]:W); s.rect(x-5,y,11,1,"#22304f"); s.set(x-2,y-3,W); }
   s.line(14,15,22,8,W); s.line(12,20,24,8,"#c0e4ea"); s.line(10,26,13,18,"#c0e4ea"); s.rect(24,0,22,4,"#e8b43a"); s.rect(24,0,22,1,"#fff2a8");
   const p=["#7a2a5a","#b8407a","#e86aa0","#ffb0cc"]; s.rect(6,58,58,34,p[1]); s.rect(6,58,58,3,p[3]); s.rect(6,58,3,34,p[2]); s.rect(61,58,3,34,p[0]); s.rect(6,88,58,4,p[0]); s.rect(2,56,66,4,"#e8b43a"); s.rect(2,56,66,1,"#fff2a8");
   s.rect(13,66,18,18,p[0]); s.oval(22,75,7,7,"#dfe8f8"); s.rect(16,74,13,3,"#66718f"); s.rect(21,69,3,13,"#66718f"); s.set(22,75,W); s.rect(38,68,20,16,"#22304f"); s.rect(38,68,20,2,p[0]); s.rect(40,72,16,10,"#141c3c"); s.oval(48,79,4,4,(a,b)=>b<79?"#ffe27a":W); return s; },
};
PX.labObj=n=>PX.cache("lab:"+n,()=>done(OBJ[n]()));
PX.labUrl=n=>PX.url("lab:"+n,PX.labObj(n),1);
/* ---------- room ---------- */
PX.lab=function(w,h,hz){ const fb=new FB(w,h), r=PX.rng(11);
 // wall: big ceramic tiles, darker towards the ceiling, wooden skirting
 for(let y=0;y<hz;y++)for(let x=0;x<w;x++){ const k=y/hz, row=Math.floor(y/14), jx=(x+(row%2)*14)%28, jy=y%14; let i=k<.18?1:k<.5?2:3; if(k>.14&&k<.18&&((x+y)&1))i=2; if(k>.44&&k<.5&&((x+y)&1))i=3;
   let c=WALL[i]; if(jy===13||jx===27)c=WALL[i-1]; else if(jy===0||jx===0)c=PX.mix(WALL[i],WALL[i+1],.45); fb.set(x,y,c); }
 fb.rect(0,0,w,4,TRIM[1]); fb.rect(0,4,w,1,TRIM[3]); fb.rect(0,5,w,2,WALL[0]);
 // ceiling pipe
 for(let y=0;y<5;y++)fb.rect(0,12+y,w,1,["#d6dee9","#97a3bd","#66718f","#454d68","#22253a"][y]); for(let x=22;x<w;x+=64){ fb.rect(x,11,5,7,"#66718f"); fb.rect(x,11,1,7,"#d6dee9"); fb.rect(x+4,11,1,7,"#2f344c"); }
 fb.rect(0,hz-7,w,7,TRIM[2]); fb.rect(0,hz-7,w,1,TRIM[4]); fb.rect(0,hz-2,w,2,TRIM[0]);
 // windows with the night sky, one on each side of the screen
 const win=(x,y,ww,hh)=>{ fb.rect(x-3,y-3,ww+6,hh+6,TRIM[1]); fb.rect(x-3,y-3,ww+6,1,TRIM[4]); fb.rect(x-3,y-3,1,hh+6,TRIM[3]); for(let j=0;j<hh;j++)for(let i=0;i<ww;i++)fb.set(x+i,y+j,j<hh*.4?"#1a2452":j<hh*.7?(j%2&&i%2?"#1a2452":"#28366e"):"#3a4a8a");
   for(let k=0;k<ww*hh/60;k++)fb.set(x+r()*ww,y+r()*hh*.8,r()<.3?W:"#a8bcff"); const mx=x+ww*.7,my=y+hh*.3; for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(i*i+j*j<26&&mx+i<x+ww&&my+j>=y)fb.set(mx+i,my+j,(i+2)*(i+2)+(j+1)*(j+1)<20?"#fff6d0":"#ffe08a");
   for(let i=0;i<ww;i++){ const t=3+Math.round(Math.sin(i*.35+x)*2+Math.sin(i*.9)*1.2); fb.rect(x+i,y+hh-t,1,t,"#141c3c"); } fb.rect(x+(ww>>1)-1,y,2,hh,TRIM[2]); fb.rect(x,y+(hh>>1),ww,2,TRIM[2]); fb.rect(x-4,y+hh+3,ww+8,3,TRIM[3]); fb.rect(x-4,y+hh+5,ww+8,1,TRIM[0]); };
 if(hz>70){ const wy=26, wh=Math.min(26,hz-92); if(wh>12){ const ww=30; win(Math.round(w*.115)-ww/2|0,wy,ww,wh); win(Math.round(w*.885)-ww/2|0,wy,ww,wh); } }
 // floor: checker tiles in light perspective
 const fh=h-hz; for(let y=hz;y<h;y++){ const k=(y-hz)/fh, sc=1+k*.7, row=Math.floor(Math.pow(k,.8)*fh/17), rowN=Math.floor(Math.pow(Math.min(1,(y+1-hz)/fh),.8)*fh/17);
   for(let x=0;x<w;x++){ const fx=(x-w/2)/sc+w*2, col=Math.floor(fx/22), odd=(col+row)&1; let c=odd?TILE[1]:TILE[2]; const edge=fx-col*22<1/sc; if(edge||row!==rowN)c=TILE[0]; fb.set(x,y,c); } }
 // shade under the wall and soft light in the middle (dithered)
 for(let y=hz;y<h;y++)for(let x=0;x<w;x++){ const d=(y-hz), e=Math.hypot((x-w/2)/(w*.36),(y-(hz+fh*.55))/(fh*.6)); if(d<4||(d<8&&((x+y)&1)))fb.blend(x,y,"#14283c",.34); if(e<.7||(e<.85&&((x^y)&1)))fb.blend(x,y,"#fff8d8",.2); else if(e>1.45||(e>1.25&&((x+y)&1)))fb.blend(x,y,"#14283c",.24); }
 // cables from the gate over the floor, with a round floor plate for the hero
 const cx=w/2|0; for(const s of [-1,1])for(let t=0;t<1;t+=.004){ const x=cx+s*(26+t*w*.2), y=hz+3+Math.sin(t*Math.PI)*9+t*3; fb.set(x,y,"#2a3a52"); fb.set(x,y+1,"#1a2638"); fb.set(x,y-1,"#4a6a8a"); }
 return fb.canvas(); };
/* wooden desk behind the notebook pages: 96x48 tile */
PX.desk=()=>PX.cache("desk",()=>{ const W2=96,H2=48,fb=new FB(W2,H2),r=PX.rng(5),D=["#3f2a28","#4e3530","#573c35","#61443b"];
 for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){ const p=y/16|0, yy=y%16, off=[0,37,68][p], sx=(x+off)%W2; let c=D[1+(p%2)]; if(yy===15)c=D[0]; else if(yy===0)c=D[3]; else if(sx===0)c=D[0]; else { const g=Math.sin(sx*.13+p*4)*2.2+yy; if(Math.abs((g%5)-2.4)<.35)c=D[p%2?1:0+1]; } fb.set(x,y,c); }
 for(let i=0;i<40;i++)fb.set(r()*W2,r()*H2,D[3]); return fb.canvas(); });
/* extra menu icons, same 16x16 style */
const old=PX.icon, IC={
 hammer(){ const s=new Spr(16,16); for(let i=0;i<9;i++){ s.set(3+i,14-i,TRIM[3]); s.set(4+i,14-i,TRIM[2]); s.set(4+i,15-i,TRIM[1]); } s.poly([[6,2],[9,0],[16,7],[14,10],[11,9],[8,6]],(x,y)=>x+y<13?"#dfe8f8":x+y<17?"#97a3bd":"#5e6a8a"); return s; },
 fuse(){ const s=new Spr(16,16); s.ball(4.5,5,4,4,["#2f86b0","#5ec8f0","#bff3ff"]); s.ball(11.5,5,4,4,["#7a4ab8","#b48cff","#e2ccff"]); s.poly([[7,8],[9,8],[9,10],[11,10],[8,13],[5,10],[7,10]],"#fff2a8"); s.rect(3,13,10,2,"#e8b43a"); s.rect(3,13,10,1,"#ffe27a"); return s; },
 podium(){ const s=new Spr(16,16); s.rect(5,6,6,10,"#e8b43a"); s.rect(5,6,6,1,"#fff2a8"); s.rect(0,9,5,7,"#97a3bd"); s.rect(0,9,5,1,"#dfe8f8"); s.rect(11,11,5,5,"#b56a3a"); s.rect(11,11,5,1,"#e09a62"); s.ball(8,3,2.6,2.6,["#e8b43a","#ffe27a","#fff6c8"]); s.set(8,8,W); s.rect(8,9,1,4,"#7a4a12"); return s; },
 lock(){ const s=new Spr(16,16); s.rect(4,2,8,2,"#97a3bd"); s.rect(4,2,2,7,"#dfe8f8"); s.rect(10,2,2,7,"#5e6a8a"); s.rect(2,8,12,8,"#e8b43a"); s.rect(2,8,12,1,"#fff2a8"); s.rect(2,15,12,1,"#7a4a12"); s.rect(7,10,2,4,"#4a2c1c"); return s; },
};
PX.icon=n=>IC[n]?PX.cache("labicon:"+n,()=>done(IC[n]())):old(n);
})();
