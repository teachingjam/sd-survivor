/* SD 서바이버 · 장비 그림 (20x20 도트)
   장비 이름 25가지마다 한 장, 고대 고유 장비 15가지마다 한 장.
   ItemArt.url(item) -> 메뉴에 쓰는 그림 주소 · ItemArt.img(item, cls) -> <img> 태그 */
(function(){
"use strict";
const PX=window.PX, Spr=PX.Spr, W="#ffffff", N=20;
const S=()=>new Spr(N,N);
/* palettes: dark → light */
const P={
 wood:["#4a2c1c","#6e4428","#94633a","#b98a52"], steel:["#3a4460","#5e6a8a","#97a3bd","#dfe8f8"],
 gold:["#7a4a12","#b97a1e","#e8b43a","#ffe27a","#fff6c8"], cyan:["#1d4f74","#2f86b0","#5ec8f0","#bff3ff"],
 ice:["#3a6a9a","#6aa6d8","#a8dcff","#e8faff"], purple:["#2a1648","#4a2a74","#7a4ab8","#b48cff","#e2ccff"],
 orange:["#7a3010","#c05a1a","#f08f3a","#ffc46a","#fff0b0"], green:["#1d4a24","#2f7a3a","#4ec060","#9ef08a","#e0ffc0"],
 pink:["#7a2a5a","#c05a9a","#ff8fc7","#ffd6ec"], white:["#7a86a8","#b8c4dc","#e4ecf8","#ffffff"],
 dark:["#14101e","#241c34","#3a2e50","#584a74"], teal:["#0f4a4a","#1f7a74","#3fc0b0","#a8f0e0"],
 lava:["#2a1410","#4a241a","#ff7a2a","#ffc46a"], blue:["#1a2a6a","#2f4aa8","#5a7ae8","#a8bcff"],
};
const shade=(p,x,y,cx)=>x<cx?p[p.length-2]:p[p.length-3];
/* ---------- weapon shapes ---------- */
function staff(s,top,shaft){ shaft=shaft||P.wood;
 for(let i=0;i<13;i++){ s.set(3+i*.62,18-i,shaft[2]); s.set(4+i*.62,18-i,shaft[1]); }
 s.rect(10,7,4,2,P.gold[2]); s.set(10,7,P.gold[3]); top(s); }
function sword(s,blade,guard,hilt){
 s.poly([[17.5,.8],[19.2,2.2],[9,13],[7,11]],(x,y)=>x+y<19.5?blade[blade.length-1]:x+y<20.5?blade[blade.length-2]:blade[1]);
 s.line(18,1,9,10,W);
 s.poly([[4,9.5],[5.5,8.2],[11.5,14.5],[10,16]],(x,y)=>x<7?guard[3]:guard[2]);
 s.line(7,13,3,17,(hilt||P.wood)[2]); s.line(8,13,4,17,(hilt||P.wood)[1]); s.rect(1,17,3,3,guard[2]); s.set(1,17,guard[3]); }
function axe(s,head,edge){
 for(let i=0;i<15;i++){ s.set(3+i*.6,19-i,P.wood[2]); s.set(4+i*.6,19-i,P.wood[1]); }
 s.poly([[8,4],[13,1],[19,3.5],[19,11],[15,12],[12,9]],(x,y)=>x>16?edge[edge.length-1]:y<6?head[head.length-2]:head[1]);
 s.line(18,4,18,10,W); s.rect(10,5,3,4,P.steel[1]); }
function spear(s,tip,band){
 for(let i=0;i<16;i++){ s.set(1+i*.75,19-i,P.wood[2]); s.set(2+i*.75,19-i,P.wood[1]); }
 s.poly([[11,7],[19.5,.5],[15,10]],(x,y)=>x+y<20?tip[tip.length-1]:tip[1]); s.line(18,2,13,7,W);
 s.rect(10,8,3,3,band[2]); s.set(10,8,band[3]); }
function bow(s,limb,str){
 for(let a=-1.25;a<=1.25;a+=.05){ const x=6+Math.cos(a)*9.6, y=10+Math.sin(a)*9.6; s.set(x,y,limb[2]); s.set(x+1,y,limb[1]); }
 s.line(9,1,9,19,str||P.white[2]); s.line(2,10,16,10,P.wood[2]); s.poly([[15,7.5],[19.5,10],[15,12.5]],P.steel[3]); s.rect(1,8,3,1,P.white[1]); s.rect(1,11,3,1,P.white[1]); }
/* ---------- armor shapes ---------- */
const TORSO=[[4,3],[7.5,1.5],[12.5,1.5],[16,3],[19.5,8],[16.5,9.5],[16,18.5],[4,18.5],[3.5,9.5],[.5,8]];
function torso(s,p,detail){ s.poly(TORSO,(x,y)=>x<7?p[p.length-2]:x>13?p[1]:p[p.length-3]);
 s.poly([[7.5,1.5],[12.5,1.5],[10,5]],P.dark[1]); if(detail)detail(s); }
function cloak(s,p,clasp){ s.poly([[6,2],[14,2],[19,18.5],[1,18.5]],(x,y)=>x<8?p[p.length-2]:x>12?p[1]:p[p.length-3]);
 s.ball(10,5,4.4,4,[p[0],p[1],p[2]],{bias:.25}); s.ball(10,6,2.4,2.2,[P.dark[0]]); s.rect(9,10,2,2,clasp); s.set(9,10,W);
 for(let y=12;y<19;y+=3)s.line(6,y,14,y,p[0]); }
/* ---------- boots ---------- */
function boot(s,p,low,extra){ const top=low?8:2;
 s.poly([[4,top],[11,top],[11,11],[19,13],[19,17],[4,17]],(x,y)=>y<top+2?p[p.length-1]:x<8?p[p.length-2]:p[p.length-3]);
 s.rect(4,17,16,2,P.dark[2]); s.rect(4,18,16,1,P.dark[1]); s.line(4,top,11,top,p[p.length-1]); if(extra)extra(s); }
/* ---------- amulet / ring ---------- */
function chain(s,c){ for(let i=0;i<9;i++){ s.set(2+i*.85,i,i%2?c[1]:c[3]); s.set(18-i*.85,i,i%2?c[1]:c[3]); } }
function amulet(s,gem){ chain(s,P.gold); s.rect(9,7,2,2,P.gold[2]); gem(s); }
function ring(s,band,gem){ for(let a=0;a<6.3;a+=.04){ const x=10+Math.cos(a)*6.6, y=13+Math.sin(a)*5.2; s.set(x,y,y<13?band[3]:band[2]); s.set(10+Math.cos(a)*5.4,13+Math.sin(a)*4.1,band[1]); }
 gem(s); }
function star(s,cx,cy,ro,ri,c){ const pts=[]; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?ri:ro; pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]); } s.poly(pts,c); }
function bolt(s,x,y,k,c,c2){ s.poly([[x+3*k,y],[x,y+5*k],[x+2*k,y+5*k],[x+1*k,y+9*k],[x+5*k,y+3.4*k],[x+3*k,y+3.4*k],[x+4.4*k,y]],(px)=>px<x+2.5*k?c2||W:c); }
function flame(s,cx,by,h,p){ s.poly([[cx-3,by],[cx-3.5,by-h*.5],[cx-1,by-h*.6],[cx,by-h],[cx+1.6,by-h*.55],[cx+3.5,by-h*.5],[cx+3,by]],(x,y)=>y>by-h*.35&&Math.abs(x+.5-cx)<1.6?p[p.length-1]:y>by-h*.6?p[p.length-2]:p[p.length-3]); }
function wing(s,x,y,dir,p){ for(let i=0;i<4;i++)s.line(x,y+i,x+dir*(6-i),y-2+i*1.2,i?p[i%p.length]:W); }
function heart(s,cx,cy,p){ s.ball(cx-1.6,cy-.8,2,2,[p[1],p[2]]); s.ball(cx+1.6,cy-.8,2,2,[p[1],p[2]]); s.poly([[cx-3.6,cy-.4],[cx+3.6,cy-.4],[cx,cy+3.6]],p[1]); s.set(cx-2,cy-1.6,W); }

/* ---------- every item ---------- */
const BASE={
 weapon:[
  s=>staff(s,s=>{ s.rect(13,5,3,3,P.steel[3]); s.ball(14.5,3,3.6,3,["#2f7a3a","#4ec060","#9ef08a"],{bias:.3}); s.rect(13,0,3,1,P.steel[2]); s.set(13,2,W); s.set(15,3,"#e0ffc0"); }),
  s=>sword(s,P.cyan,P.steel),
  s=>axe(s,P.purple,P.purple),
  s=>spear(s,P.gold,P.blue),
  s=>bow(s,P.orange,P.gold[3]),
 ],
 armor:[
  s=>torso(s,P.white,s=>{ s.line(10,5,10,18,P.white[0]); [7,11,15].forEach(y=>s.set(11,y,P.cyan[2])); s.rect(5,12,3,2,P.cyan[2]); s.rect(12,4,3,3,"#4ec060"); }),
  s=>torso(s,P.cyan,s=>{ s.poly([[10,6],[14,11],[10,16],[6,11]],(x)=>x<10?P.cyan[3]:W); s.line(4,17,16,17,P.cyan[0]); }),
  s=>torso(s,P.lava.slice(0,2).concat(["#5a3a30","#7a4e40"]),s=>{ [[5,7,8,11],[13,6,11,10],[7,14,10,16]].forEach(([a,b,c,d])=>s.line(a,b,c,d,"#ff9a3a")); s.ball(13,13,3,3.4,P.steel.slice(1),{bias:.3}); s.rect(12,12,2,2,"#ffc46a"); }),
  s=>cloak(s,P.ice,P.cyan[3]),
  s=>torso(s,P.dark,s=>{ s.rect(7,8,2,2,P.purple[3]); s.rect(11,8,2,2,P.purple[3]); s.line(6,13,14,13,P.purple[2]); s.line(4,17,16,17,P.purple[1]); }),
 ],
 boots:[
  s=>boot(s,P.blue,true,s=>{ s.line(7,13,17,15,W); s.line(8,11,12,12,W); }),
  s=>{ boot(s,P.white,false); [[4,15],[9,16],[14,16],[18,15]].forEach(([x,y])=>s.ball(x,y,2.4,2,P.white.slice(1),{bias:.3})); },
  s=>boot(s,P.gold.slice(0,4),false,s=>bolt(s,5,4,1.1,P.dark[2],P.dark[1])),
  s=>{ s.rect(4,15,16,3,P.wood[2]); s.rect(4,17,16,1,P.wood[1]); [6,11,16].forEach(x=>s.line(x,8+(x>12?3:0),x+2,15,P.green[2])); s.line(6,8,9,8,P.green[3]); wing(s,4,9,-1,P.green); },
  s=>{ boot(s,P.steel,false,s=>{ s.rect(6,5,4,2,P.cyan[2]); }); flame(s,6,20,0,P.orange); s.poly([[1,12],[4,10.5],[4,15.5]],P.orange[3]); s.poly([[-1,13],[2,12],[2,14]],P.orange[4]); },
 ],
 amulet:[
  s=>amulet(s,s=>{ star(s,10,13,6,2.6,P.gold[3]); s.set(9,11,W); s.set(10,13,P.gold[4]); }),
  s=>amulet(s,s=>{ s.ball(10,13,4.4,4.4,[P.dark[0],P.dark[1],P.purple[2]],{bias:.2}); for(let a=0;a<6.3;a+=.1)s.set(10+Math.cos(a)*6.4,13+Math.sin(a)*2,a<3.14?P.purple[4]:P.purple[3]); }),
  s=>amulet(s,s=>{ s.poly([[10,8],[15,12],[10,19],[5,12]],(x,y)=>["#ff9ab0","#ffc46a","#fff2a8","#9ef08a","#7cc7ff","#b48cff"][Math.min(5,Math.max(0,Math.floor((x+y-12)/2)))]); s.line(6,12,14,12,W); }),
  s=>amulet(s,s=>{ s.ball(10,13,5,5,P.ice,{bias:.3}); s.ball(12.4,11.6,4.2,4.2,["#000"]); for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(s.get(x,y)==="#000")s.p[y*N+x]=null; s.set(7,13,W); }),
  s=>amulet(s,s=>{ for(let i=0;i<8;i++){ const a=i*Math.PI/4; s.line(10+Math.cos(a)*3,13+Math.sin(a)*3,10+Math.cos(a)*6,13+Math.sin(a)*6,P.orange[3]); } s.ball(10,13,3.6,3.6,P.gold.slice(1),{bias:.3}); }),
 ],
 ring:[
  s=>ring(s,P.steel,s=>{ s.rect(6,1,3,6,P.blue[2]); s.rect(11,1,3,6,P.blue[2]); s.rect(6,6,8,3,P.blue[2]); s.rect(6,1,3,2,W); s.rect(11,1,3,2,W); }),
  s=>ring(s,P.gold,s=>{ [[8,3],[12,3],[8,7],[12,7]].forEach(([x,y])=>s.ball(x,y,2.4,2.4,P.green.slice(1,4),{bias:.3})); s.rect(10,8,1,2,P.green[1]); }),
  s=>ring(s,P.gold,s=>flame(s,10,9,9,P.orange)),
  s=>ring(s,P.steel,s=>{ s.poly([[10,0],[14,4.5],[10,9],[6,4.5]],(x)=>x<10?P.ice[3]:P.ice[2]); s.line(8,4,12,4,W); }),
  s=>ring(s,P.gold,s=>bolt(s,7,0,1,P.gold[3])),
 ],
};
/* ancient one-of-a-kind items (gear.js specials), drawn with a golden touch */
const SPEC={
 phoenix:s=>{ torso(s,P.dark,s=>{ for(let i=0;i<3;i++){ s.line(10,11+i,3,6+i*1.6,[P.gold[4],P.gold[3],P.orange[2]][i]); s.line(10,11+i,17,6+i*1.6,[P.gold[4],P.gold[3],P.orange[2]][i]); } flame(s,10,18,6,P.orange); s.ball(10,9,1.6,1.6,[P.gold[3],P.gold[4]]); }); },
 shield:s=>{ torso(s,P.teal,s=>{ for(let i=0;i<6;i++){ const a=i*Math.PI/3; s.poly([[10+Math.cos(a)*5,11+Math.sin(a)*5-1.4],[10+Math.cos(a)*5+1.4,11+Math.sin(a)*5],[10+Math.cos(a)*5,11+Math.sin(a)*5+1.4],[10+Math.cos(a)*5-1.4,11+Math.sin(a)*5]],"#bfefff"); } s.rect(9,10,2,2,W); }); },
 thorn:s=>{ torso(s,P.green,s=>{ for(let i=0;i<5;i++){ const x=5+i*2.6, y=7+(i%2)*5; s.poly([[x,y+3],[x+1.2,y],[x+2.4,y+3]],P.green[4]); } s.line(4,16,16,16,P.green[0]); }); },
 judge:s=>staff(s,s=>{ s.rect(11,1,8,4,P.gold[3]); s.rect(11,1,8,1,P.gold[4]); s.rect(11,4,8,1,P.gold[1]); s.rect(14,5,2,3,P.gold[2]); s.set(12,2,W); },P.gold),
 thunder:s=>{ spear(s,P.gold.slice(1),P.cyan); bolt(s,1,0,.9,P.cyan[3]); },
 sun:s=>{ sword(s,P.gold,P.orange,P.gold); s.ball(16,4,2,2,[W]); },
 gale:s=>{ boot(s,P.green,false); wing(s,12,5,1,P.green); wing(s,13,8,1,P.gold); },
 frostboot:s=>{ boot(s,P.ice,false,s=>{ [[6,4],[8,9]].forEach(([x,y])=>{ s.line(x-2,y,x+2,y,W); s.line(x,y-2,x,y+2,W); }); }); s.poly([[13,17],[15,14],[17,17]],P.ice[3]); },
 ghost:s=>{ boot(s,["#4a3a6a","#8a7ab8","#c8bcf0","#f4f0ff"],true,s=>{ s.rect(7,12,2,2,P.dark[1]); s.rect(12,13,2,2,P.dark[1]); }); for(let x=4;x<20;x+=3)s.set(x,19,null); },
 golden:s=>amulet(s,s=>{ s.ball(10,13,5.4,5.4,P.gold.slice(1),{bias:.3}); s.rect(9,10,2,6,P.gold[1]); s.rect(8,11,4,1,P.gold[1]); s.rect(8,14,4,1,P.gold[1]); s.set(7,10,W); }),
 angel:s=>amulet(s,s=>{ wing(s,9,12,-1,P.white); wing(s,11,12,1,P.white); s.ball(10,13,2.4,2.6,P.gold.slice(2),{bias:.3}); for(let x=7;x<14;x++)s.set(x,8,x%2?P.gold[3]:P.gold[4]); }),
 wisdom:s=>amulet(s,s=>{ s.rect(5,10,10,8,P.blue[1]); s.rect(5,10,5,8,P.blue[2]); s.line(10,10,10,17,P.gold[3]); for(let y=12;y<17;y+=2){ s.line(6,y,8,y,P.white[2]); s.line(12,y,14,y,P.white[2]); } star(s,15,9,2.6,1.1,P.gold[3]); }),
 life:s=>ring(s,P.gold,s=>heart(s,10,4,["#1d4a24","#4ec060","#9ef08a"])),
 magnet:s=>ring(s,P.gold,s=>{ for(let a=Math.PI;a<=Math.PI*2;a+=.08){ s.set(10+Math.cos(a)*5,7+Math.sin(a)*5,P.cyan[2]); s.set(10+Math.cos(a)*4,7+Math.sin(a)*4,P.cyan[3]); } s.rect(5,7,2,2,W); s.rect(13,7,2,2,W); }),
 blast:s=>ring(s,P.gold,s=>{ s.ball(10,5,4.2,4.2,[P.dark[0],P.dark[1],P.dark[3]],{bias:.25}); s.line(12,1,14,0,P.wood[3]); s.set(15,0,P.gold[4]); s.set(8,3,W); }),
};
const cache={};
function key(it){ if(!it)return null;
 if(it.rarity>=4&&it.sp&&SPEC[it.sp])return "sp:"+it.sp;
 const names=ITEM_NAMES[it.slot]||[]; let i=names.findIndex(n=>it.name&&it.name.indexOf(n)>=0); if(i<0)i=it.base!=null?it.base:0;
 return it.slot+":"+i; }
function canvas(k){ if(cache[k])return cache[k];
 const [a,b]=k.split(":"), s=S(); if(a==="sp")SPEC[b](s); else BASE[a][+b](s);
 return cache[k]=PX.toCanvas(s.outline()); }
function url(it){ const k=key(it); if(!k)return null; return PX.url("item:"+k,canvas(k),4); }
function img(it,cls){ const u=url(it); return u?'<img class="'+(cls||"miniicon")+' itemart" src="'+u+'" alt="">':""; }
window.ItemArt={url,img,canvas,key,BASE,SPEC};
})();
