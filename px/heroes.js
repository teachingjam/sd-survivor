/* SD 서바이버 · 영웅 도트 (한결 · 볼트 · 루미) — 새 디자인
   18x24 도트(외곽선 포함 20x26), 오른쪽을 보는 3/4 시점. 왼쪽 이동은 좌우 반전.
   애니메이션: idle 4 · run 6 · roll 6(웅크림 → 공 3회전 → 착지) */
(function(){
"use strict";
const PX=window.PX, OUT=PX.OUT;

const LEG_IDLE=[
".....PPp..ppP.....",
".....PPp..ppP.....",
".....PPp..ppP.....",
"....BBBb..bbbB....",
];
const RUN_A=[
[".....PPPppp.......","....PP.....pp.....","...PP.......pp....","..BBB.......bbb..."],
[".....PPPpp........",".....PP..pp.......","....PP....pp......","...BBB....bbb....."],
["......PPpp........",".....PPP.pp.......",".....BB...pp......","..........bbb....."],
];
const swapLeg=rows=>rows.map(r=>r.replace(/[PpBb]/g,c=>({P:"p",p:"P",B:"b",b:"B"})[c]));
const LEG_RUN=[RUN_A[0],RUN_A[1],RUN_A[2],swapLeg(RUN_A[0]),swapLeg(RUN_A[1]),swapLeg(RUN_A[2])];

/* a waving 1–2px ribbon (scarf / ponytail) */
function ribbon(s,x0,y0,len,dir,phase,cols,thick,droop){
 for(let i=0;i<len;i++){
   const x=x0+dir*i, y=y0+Math.round(Math.sin(phase+i*.9)*(i/len)*1.6+i*droop);
   const c=cols[Math.min(cols.length-1,Math.floor(i/len*cols.length))];
   s.set(x,y,c); if(thick&&i<len-1)s.set(x,y+1,cols[Math.min(cols.length-1,Math.floor(i/len*cols.length)+1)]||c);
 }
}

const HEROES={
 hangyeol:{
  map:{H:"#6e2337",h:"#a8323a",i:"#d9573b",j:"#f59a5a",g:"#3b4057",G:"#3f74b8",L:"#9fd8f4",
   C:"#eef3f7",c:"#bccadb",d:"#8794ad",K:"#2e2440",k:"#4a3a5e",Y:"#f5d65a",y:"#d0a83a",o:"#5c3a2c",
   P:"#2f2747",p:"#4d3f6e",B:"#3a2420",b:"#6e4430"},
  head:[
  "......jh..ih......",
  ".....hijhhiih.....",
  "....hiijjiiiih....",
  "...Hhiijiiiiiih...",
  "..Hhhiiiiiiiiiih..",
  "..HhggGGgggGGggh..",
  "..HhgGLGgggGLGgh..",
  "..HHhhiSihSihiih..",
  "..HHhSssssssssSh..",
  "..HHhSswesssweS...",
  "..HHhSseessseeS...",
  "...HtSsnsmmsnsS...",
  "....ttSSSSSSS.....",
  ],
  body:[
  "......yYYYYy......",
  "....dCyYYYyCCc....",
  "...dCCcKkkKCCcd...",
  "...dCcCKkkKCcCd...",
  "...dcCCoooooCCcd..",
  "....dCCCcdCCCd....",
  ],
  tail:(s,ph,bob)=>ribbon(s,5,13+bob,6,-1,ph,["#d0a83a","#f5d65a","#d0a83a","#f5d65a"],true,.18),
  ball:{a:["#6e2337","#a8323a","#d9573b"],b:["#8794ad","#bccadb","#eef3f7"],c:["#d0a83a","#f5d65a","#fff2a8"]},
 },
 bolt:{
  map:{H:"#14304a",h:"#1f5a7a",i:"#2f8aa8",j:"#7ee8e0",g:"#6b4a14",G:"#f5d65a",L:"#fff2a8",
   C:"#3e6aa0",c:"#2f4a85",d:"#1f2a4f",K:"#bccadb",k:"#eef3f7",Y:"#f5d65a",y:"#d0a83a",o:"#2a2030",
   P:"#2b3044",p:"#454d68",B:"#a8782a",b:"#e0aa28"},
  head:[
  "......j...j.......",
  "....j.hi.hij......",
  "....hihiihiih.j...",
  "...Hhiiiiiiiihih..",
  "..Hhhiiijiiiiiih..",
  "..HhGGGGGGGGGGLh..",
  "..HhgggggggggggS..",
  "..HHhihSiihSihih..",
  "..HHhSssssssssSh..",
  "..HHhSswesssweS...",
  "..HHhSseessseeS...",
  "...HtSssssmssSS...",
  "....ttSSSSSSS.....",
  ],
  body:[
  "......cCkkCc......",
  "....dCCkKkCCCc....",
  "...dCCcYyYcCCcd...",
  "...dCcCcYycCcCd...",
  "...dcCCoooooCCcd..",
  "....dCCCcdCCCd....",
  ],
  // little antenna spark on top of the hair
  tail:(s,ph,bob)=>{ const on=Math.sin(ph*2)>0; s.set(10,0+bob,on?"#fff2a8":"#f5d65a"); },
  ball:{a:["#14304a","#1f5a7a","#2f8aa8"],b:["#1f2a4f","#2f4a85","#3e6aa0"],c:["#a8782a","#f5d65a","#fff2a8"]},
 },
 lumi:{
  map:{H:"#8a3a7a",h:"#c060a0",i:"#ec96c4",j:"#ffd6e6",g:"#7244a0",G:"#f5d65a",L:"#fffbe0",
   C:"#9a6cc4",c:"#7244a0",d:"#4f2f78",K:"#dcdae6",k:"#ffffff",Y:"#f5d65a",y:"#d0a83a",o:"#e86aa0",
   P:"#341f52",p:"#4f2f78",B:"#8a87a0",b:"#dcdae6"},
  head:[
  "......jiih........",
  "....hiijiiih......",
  "...hiijjiiiihh....",
  "..Hhiijiiiiiiih...",
  "..HhiiiiiiiiGih...",
  "..HhhiiiiiiGLGh...",
  "..HhhhiihiiiGih...",
  "..HHhihSiiSiihiS..",
  "..HHhSssssssssSh..",
  "..HHhSswesssweSh..",
  "..HHhSseessseeSh..",
  "..HHtSsnsmssnSh...",
  "..HH.ttSSSSSS.h...",
  ],
  body:[
  "......cKkkKc......",
  "....dCCKGKCCCc....",
  "...dCCcKkKcCCcd...",
  "...dCcCcKcCcCCd...",
  "..dcCCCoooooCCcd..",
  "..dCCCCcddcCCCCd..",
  ],
  // long ponytail flowing behind
  tail:(s,ph,bob)=>{ ribbon(s,3,4+bob,8,-1,ph,["#c060a0","#ec96c4","#c060a0","#8a3a7a"],true,.75); },
  ball:{a:["#8a3a7a","#c060a0","#ec96c4"],b:["#4f2f78","#7244a0","#9a6cc4"],c:["#d0a83a","#f5d65a","#fffbe0"]},
 },
};
const SKIN={s:"#f7d6b0",S:"#e0a878",t:"#b07850",e:OUT,w:"#ffffff",m:"#7a2a3a",n:"#ef9a86"};

function frame(h,{legs,bob=0,blink=false,ph=0,fh=[15,17],bh=[2,17],lean=0,hurt=false}){
 const W=18,H=24,s=new PX.Spr(W,H),map=Object.assign({},SKIN,h.map);
 s.blit(PX.rows(legs,map),0,19);
 s.set(bh[0],bh[1]+bob-1,map.d); s.set(bh[0],bh[1]+bob,map.S);
 h.tail(s,ph,bob);
 s.blit(PX.rows(h.body,map),0,13+bob);
 const head=PX.rows(h.head,map);
 if(blink){ [7,8,12,13].forEach(x=>{ head.on(x,9,map.s); head.on(x,10,OUT); }); }
 if(hurt){ // >< eyes
   [7,8,12,13].forEach(x=>{ head.on(x,9,map.s); head.on(x,10,map.s); });
   head.on(7,9,OUT);head.on(8,10,OUT);head.on(13,9,OUT);head.on(12,10,OUT);
 }
 s.blit(head,lean,bob);
 s.set(fh[0],fh[1]+bob-1,map.c); s.set(fh[0],fh[1]+bob,map.s);
 return s.pad().outline();
}
/* curled-up roll ball, colour sectors rotate with the tumble */
function ball(h,rot){
 const s=new PX.Spr(16,16),cx=8,cy=8.5,r=6.6,L=PX.LIGHT;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const nx=(x+.5-cx)/r,ny=(y+.5-cy)/r,d=nx*nx+ny*ny; if(d>1)continue;
   const nz=Math.sqrt(1-d),l=nx*L[0]+ny*L[1]+nz*L[2];
   const a=(Math.atan2(ny,nx)+rot+Math.PI*4)%(Math.PI*2);
   const ramp=a<Math.PI*.9?h.ball.a:a<Math.PI*1.12?h.ball.c:h.ball.b;
   const i=l>.55?2:l>.05?1:0; s.set(x,y,ramp[i]);
 }
 s.set(5,5,"#ffffff");
 const o=new PX.Spr(18,24); o.blit(s,1,7); // same 18x24 frame, feet at the bottom
 return o.pad().outline();
}

PX.heroIds=Object.keys(HEROES);
PX.hero=function(id){
 return PX.cache("hero:"+id,()=>{
   const h=HEROES[id]||HEROES.hangyeol, cv=s=>PX.toCanvas(s);
   const idle=[0,0,1,1].map((b,i)=>cv(frame(h,{legs:LEG_IDLE,bob:b,blink:i===3,ph:i*1.6})));
   const run=LEG_RUN.map((l,i)=>cv(frame(h,{legs:l,bob:[0,1,0,0,1,0][i],ph:i*1.1,lean:1,
     fh:[[14,17],[15,17],[16,16],[16,16],[15,17],[14,17]][i],
     bh:[[3,16],[2,17],[1,17],[1,17],[2,17],[3,16]][i]})));
   const crouch=cv(frame(h,{legs:LEG_IDLE,bob:2,ph:0,lean:1}));
   const roll=[crouch,cv(ball(h,0)),cv(ball(h,-2.1)),cv(ball(h,-4.2)),cv(ball(h,-6.2)),crouch];
   const hurt=cv(frame(h,{legs:LEG_IDLE,bob:1,hurt:true,ph:2}));
   const portrait=idle[0];
   return {idle,run,roll,hurt,portrait};
 });
};
/* menu: a horizontal strip of the 4 idle frames (CSS steps through it) */
PX.heroSheet=function(id){
 return PX.cache("heroSheet:"+id,()=>{ const fr=PX.hero(id).idle, w=fr[0].width, h=fr[0].height;
   const c=document.createElement("canvas"); c.width=w*fr.length; c.height=h; const g=c.getContext("2d");
   fr.forEach((f,i)=>g.drawImage(f,i*w,0)); return c; });
};
/* menu: small lab pedestal the heroes stand on */
PX.pedestal=function(){
 return PX.cache("pedestal",()=>{ const R=PX.R, M=R.metal, C=R.cyan, s=new PX.Spr(30,11);
   s.oval(15,6.2,13.6,3.6,(x,y,nx,ny)=>ny>0?M[1]:M[2]);
   s.rect(1,4,28,3,M[1]); s.oval(15,3.8,13.6,3.4,(x,y,nx,ny)=>{ const d=Math.hypot(nx,ny);
     return d>.84?((x&1)?C[4]:C[3]):d>.62?M[2]:(ny<-.1&&nx<.2?M[4]:M[3]); });
   for(let x=3;x<28;x+=4)s.set(x,7,C[4]);
   return PX.toCanvas(s.outline()); });
};
})();
