/* SD 서바이버 · 과학 퀴즈 던전 무대 (퀴즈 쇼 세트, 240x84 도트)
   PX.quizScene(ctx,{t,hero,mood,lives,time,streak})  매 프레임 무대 전체를 그림
   mood: "ask" | "right" | "wrong" | "win" */
(function(){
"use strict";
const PX=window.PX, R=PX.R, OUT=PX.OUT, Spr=PX.Spr, W=240, H=84, FLOOR=66;
const P=R.purple, G=R.gold, M=R.metal, Rd=R.red, Wd=R.wood, C=R.cyan;

/* host: 박사 부엉이 로봇 — round body, big lens eyes, graduation cap */
function owl(mood,blink){ const s=new Spr(30,34), B=R.ice;
 s.poly([[5,10],[8,5],[11,10]],B[2]); s.poly([[19,10],[22,5],[25,10]],B[2]);
 s.ball(15,20,11,12,B.slice(1),{bias:.2});
 s.oval(15,24,6.5,7,(x,y)=>((x+y*2)%4===0)?"#d8c9a0":"#f3e8c8");
 const wing=mood==="right"||mood==="win"?-7:mood==="wrong"?3:0;
 s.capsule(5,18,1.5,24+wing,2.4,1.8,B.slice(0,4)); s.capsule(25,18,28.5,24+wing,2.4,1.8,B.slice(0,4));
 for(const cx of [10.5,19.5]){ s.ball(cx,15,4.6,4.6,[G[1],G[2],G[3]]); s.ball(cx,15,3.4,3.4,["#dff6ff","#ffffff"]);
   if(blink)s.rect(cx-3,15,6,1,OUT); else if(mood==="right"||mood==="win"){ s.line(cx-2,16,cx-.5,14,OUT); s.line(cx,14,cx+2,16,OUT); }
   else if(mood==="wrong"){ s.line(cx-1.5,13.5,cx+1.5,16.5,OUT); s.line(cx+1.5,13.5,cx-1.5,16.5,OUT); }
   else { s.rect(cx-1,14,2,3,OUT); s.set(cx-1,14,"#ffffff"); } }
 s.poly([[13.5,18],[16.5,18],[15,21]],G[3]);
 s.rect(10,32,3,2,G[2]); s.rect(17,32,3,2,G[2]);
 s.poly([[4,6],[15,1.5],[26,6],[15,10]],"#2c2348"); s.poly([[4,5],[15,.5],[26,5],[15,9]],"#46386e"); s.line(15,5,24,7,G[3]); s.rect(23,7,2,4,G[3]);
 return PX.toCanvas(s.outline()); }
const owls={}; const owlFrame=(m,b)=>owls[m+b]||(owls[m+b]=owl(m,b));

/* the set never changes, so it is painted once */
const backdrop=()=>PX.cache("quizset",()=>{
 const c=document.createElement("canvas"); c.width=W; c.height=H; const g=c.getContext("2d");
 const r=(x,y,w,h,col)=>{ g.fillStyle=col; g.fillRect(x,y,w,h); };
 r(0,0,W,H,"#140c26");
 for(let y=0;y<FLOOR;y++){ const k=y/FLOOR; r(40,y,160,1,k<.25?"#1c1236":k<.5?"#231643":k<.75?"#2b1b52":"#342162"); }
 for(let i=0;i<46;i++){ const x=44+(i*53%152), y=4+(i*29%40); r(x,y,1,1,i%3?"#5a4690":"#8f78c8"); }
 // big question mark panel behind the stage
 r(92,8,56,46,OUT); r(93,9,54,44,G[1]); r(95,11,50,40,"#3a2468"); r(97,13,46,36,"#452b7a");
 const q=["..####..",".######.","##....##","......##",".....##.","....##..","...##...","...##...","........","...##...","...##..."];
 q.forEach((row,y)=>{ for(let x=0;x<8;x++)if(row[x]==="#"){ r(104+x*4+1,15+y*3+1,4,3,"#24144a"); r(104+x*4,15+y*3,4,3,y<5?G[4]:G[3]); } });
 // side banners with a flask and an atom
 for(const [x,f] of [[56,0],[162,1]]){ r(x,0,22,38,OUT); r(x+1,0,20,37,Rd[2]); r(x+1,0,3,37,Rd[3]); for(let i=0;i<10;i++)r(x+1+i*2,36+(i%2?0:1),2,1,Rd[1]);
   r(x+5,8,12,20,"#f3e8c8"); r(x+5,8,12,1,"#ffffff");
   if(!f){ r(x+9,11,4,5,C[3]); r(x+8,16,6,2,C[3]); r(x+7,18,8,6,C[4]); r(x+8,10,6,1,M[2]); }
   else { r(x+10,17,2,2,Rd[3]); [[7,13],[14,13],[7,22],[14,22],[10,11],[10,24]].forEach(([a,b])=>r(x+a,b,2,1,P[3])); r(x+6,17,1,2,P[3]); r(x+15,17,1,2,P[3]); } }
 // curtains
 const fold=["#5a1a2a","#8f2238","#c4304a","#8f2238","#6e1c30"];
 for(let x=0;x<44;x++){ const f=fold[(x/3|0)%5]; const sway=Math.round(Math.sin(x*.5)*1); r(x,0,1,FLOOR+3+sway,f); r(W-1-x,0,1,FLOOR+3+sway,f); }
 r(43,0,1,FLOOR+2,OUT); r(W-44,0,1,FLOOR+2,OUT);
 for(let x=0;x<W;x++){ const d=9+Math.round(Math.abs(Math.sin(x/240*Math.PI*8))*5); r(x,0,1,d,fold[(x/4|0)%5]); r(x,d,1,1,G[3]); r(x,d+1,1,1,G[1]); }
 // stage floor
 for(let y=FLOOR;y<H;y++)for(let x=0;x<W;x++){ const k=(y-FLOOR)/(H-FLOOR); const plank=((x-120)/(1+k*.6)+400|0)%18===0; r(x,y,1,1,plank?Wd[0]:y===FLOOR?Wd[4]:y<FLOOR+2?Wd[3]:k<.5?Wd[2]:Wd[1]); }
 return c; });
/* podium with a light panel: green / red lamps */
function podium(g,x,w,col,lit){ const y=FLOOR-9; g.fillStyle=OUT; g.fillRect(x-1,y-1,w+2,20); g.fillStyle=M[2]; g.fillRect(x,y,w,18); g.fillStyle=M[4]; g.fillRect(x,y,w,3); g.fillStyle=M[3]; g.fillRect(x,y+3,2,15);
 g.fillStyle=OUT; g.fillRect(x+4,y+6,w-8,8); g.fillStyle=lit?col[4]:col[1]; g.fillRect(x+5,y+7,w-10,6); if(lit){ g.fillStyle=col[5]; g.fillRect(x+5,y+7,w-10,1); } }
PX.owl=owlFrame;
PX.quizScene=function(g,o){
 const t=o.t; g.imageSmoothingEnabled=false; g.drawImage(backdrop(),0,0);
 const glow=o.mood==="right"||o.mood==="win"?"120,255,170":o.mood==="wrong"?"255,90,110":"255,236,170";
 // two spotlights
 for(const [sx,dir,foot] of [[70,1,66],[170,-1,174]]){ const sway=Math.sin(t*.9+dir)*(o.mood==="win"?14:4);
   for(let y=12;y<FLOOR+8;y++){ const k=(y-12)/(FLOOR-4), cx=sx+(foot+sway-sx)*k, hw=2+k*17; g.fillStyle="rgba("+glow+","+(.15-.06*k).toFixed(3)+")"; g.fillRect(Math.round(cx-hw),y,Math.round(hw*2),1); } }
 // marquee bulbs around the question panel
 for(let i=0;i<40;i++){ const p=i/40*204; let x,y; if(p<56){ x=92+p; y=8; } else if(p<102){ x=147; y=8+p-56; } else if(p<158){ x=147-(p-102); y=53; } else { x=92; y=53-(p-158); }
   const on=((i+Math.floor(t*(o.mood==="ask"?4:10)))%3)===0; g.fillStyle=on?(o.mood==="wrong"?Rd[5]:G[5]):G[1]; g.fillRect(Math.round(x),Math.round(y),1,1); }
 // host on the right, hero on the left
 const bounce=o.mood==="right"||o.mood==="win"?Math.abs(Math.sin(t*9))*5:o.mood==="wrong"?0:Math.round(Math.sin(t*2.4)*.8);
 const ow=owlFrame(o.mood==="ask"&&Math.sin(t*3)>.4?"ask":o.mood,o.mood==="ask"&&(t%3.4)<.14?1:0); g.drawImage(ow,Math.round(174-ow.width/2),Math.round(FLOOR-4-ow.height-bounce*.5));
 const h=PX.hero(o.hero); const fr=o.mood==="wrong"?h.hurt:o.mood==="ask"?h.idle[Math.floor(t*5)%4]:h.run[Math.floor(t*10)%6];
 const shake=o.mood==="wrong"?Math.round(Math.sin(t*40)*Math.max(0,1.4-(o.since||0)*2)):0;
 g.drawImage(fr,Math.round(66-fr.width/2+shake),Math.round(FLOOR-4-fr.height-bounce));
 podium(g,50,32,o.mood==="wrong"?Rd:R.grass,o.mood!=="ask"); podium(g,158,32,G,true);
 // confetti
 if(o.mood==="right"||o.mood==="win"){ const cols=[G[4],Rd[4],C[4],R.grass[4],P[4]], n=o.mood==="win"?70:34;
   for(let i=0;i<n;i++){ const v=26+(i*37%40), y=((o.mood==="win"?(t*v+i*31)%90:(o.since||0)*v*1.5-(i*13%24)))-4; if(y<0||y>H)continue;
     g.fillStyle=cols[i%5]; g.fillRect(Math.round((i*71%W)+Math.sin(t*4+i)*3),Math.round(y),2,(i+Math.floor(t*8))%2+1); } }
 // audience silhouettes along the bottom
 for(let i=0;i<17;i++){ const x=i*15-4, hop=o.mood==="ask"?0:o.mood==="wrong"?0:Math.round(Math.abs(Math.sin(t*8+i*1.3))*3), y=H-5-(i%2)-hop;
   g.fillStyle="#0c0718"; g.fillRect(x+3,y-3,6,3); g.fillRect(x+2,y-2,8,9); g.fillRect(x,y+3,12,8); if(i%3===0){ g.fillRect(x+3,y-5,1,2); g.fillRect(x+8,y-5,1,2); } }
};
PX.QUIZ_W=W; PX.QUIZ_H=H;
})();
