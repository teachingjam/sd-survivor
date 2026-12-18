/* SD 서바이버 · 도트 그래픽 엔진
   모든 그림은 코드로 한 점씩 찍어 만든다(외부 이미지 없음).
   규칙: 도트 1칸 = 월드 3px · 외곽선 #1c1626 · 빛은 왼쪽 위 · 공용 팔레트 램프만 사용 */
(function(){
"use strict";
const PX = window.PX = window.PX || {};
const OUT = PX.OUT = "#1c1626";
PX.SCALE = 3; // world px per art pixel

/* ---------- shared palette: hue-shifted ramps, dark -> light ---------- */
PX.R = {
 ink:    ["#1c1626","#2e2440","#4a3a5e"],
 metal:  ["#22253a","#2f344c","#454d68","#66718f","#97a3bd","#d6dee9"],
 steel:  ["#1d2030","#2b3044","#3e465e","#596480","#8592ad","#c2cddd"],
 slime:  ["#173332","#22503f","#357a47","#5aa84f","#93d36a","#d9f5a2"],
 bat:    ["#241a33","#38274f","#553872","#7b4f98","#a978bf","#d6b0e6"],
 crystal:["#1f2a4f","#2f4a85","#3f74b8","#5fa8e0","#9fd8f4","#eefaff"],
 ice:    ["#26405e","#3a6a8f","#5d9cc0","#8fcbe0","#c6ecf5","#f4fdff"],
 wood:   ["#3a2420","#5c3a2c","#87573a","#b07a4c","#d6a46a","#f0d09a"],
 gold:   ["#6b4a1f","#a8782a","#d8a83a","#f5d65a","#fff2a8","#fffbe0"],
 fire:   ["#5a1a2a","#a8323a","#d9573b","#f08f4f","#ffc87a","#fff0c0"],
 lava:   ["#2a1418","#4a1c1c","#8f2a1c","#d9482a","#ff8a3a","#ffd27a"],
 pink:   ["#4a1a3a","#7a2a5a","#b8407a","#e86aa0","#ff9ec4","#ffd6e6"],
 cyan:   ["#123a4a","#1a5a6a","#228a94","#3ac0c0","#7ee8e0","#d0fff6"],
 grass:  ["#16302a","#1f4532","#2d5e3a","#447a42","#64984a","#93ba62"],
 moss:   ["#1f2a1a","#2e3d22","#45562c","#647038","#8a8f48","#b8b868"],
 dirt:   ["#2a1e1e","#3d2a26","#563a30","#74503c","#94704e","#b8946a"],
 stone:  ["#23202c","#34303e","#4a4554","#645e6e","#857e8e","#aaa4b2"],
 sand:   ["#4a3a2a","#6b553a","#8f744c","#b39762","#d2b87e","#efdcaa"],
 purple: ["#1e1230","#341f52","#4f2f78","#7244a0","#9a6cc4","#c8a0e6"],
 red:    ["#2e0f1a","#5a1a2a","#8f2238","#c4304a","#ef5a6a","#ff9aa2"],
 bee:    ["#3a2a10","#6b4a14","#b07a1a","#e0aa28","#f5d65a","#fff2a8"],
 skin:   ["#5c3424","#8a5236","#b07850","#e0a878","#f7d6b0","#fff0de"],
 white:  ["#5a5670","#8a87a0","#b8b6c8","#dcdae6","#f4f3f8","#ffffff"],
};
PX.W = "#ffffff";

/* ---------- sprite: tiny array of colour strings ---------- */
class Spr {
 constructor(w,h){ this.w=w; this.h=h; this.p=new Array(w*h).fill(null); }
 get(x,y){ return (x<0||y<0||x>=this.w||y>=this.h)?null:this.p[y*this.w+x]; }
 set(x,y,c){ x=Math.round(x); y=Math.round(y); if(x<0||y<0||x>=this.w||y>=this.h)return this; this.p[y*this.w+x]=c; return this; }
 /* paint only where something is already drawn (details on a body) */
 on(x,y,c){ x=Math.round(x); y=Math.round(y); if(this.get(x,y))this.p[y*this.w+x]=c; return this; }
 rect(x,y,w,h,c){ for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,c); return this; }
 blit(s,dx,dy,flip){ for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){ const c=s.p[y*s.w+x];
   if(c)this.set(dx+(flip?s.w-1-x:x),dy+y,c); } return this; }
 clone(){ const s=new Spr(this.w,this.h); s.p=this.p.slice(); return s; }
 flipX(){ const s=new Spr(this.w,this.h); s.blit(this,0,0,true); return s; }
 /* sphere-lit ellipse, quantised onto a ramp */
 ball(cx,cy,rx,ry,ramp,opt={}){
   const bias=opt.bias??.15, L=opt.light||LV;
   for(let y=Math.floor(cy-ry-1);y<=cy+ry+1;y++)for(let x=Math.floor(cx-rx-1);x<=cx+rx+1;x++){
     const nx=(x+.5-cx)/rx, ny=(y+.5-cy)/ry, d=nx*nx+ny*ny;
     if(d>1)continue; if(opt.clip&&opt.clip(x,y))continue;
     const nz=Math.sqrt(1-d), l=nx*L[0]+ny*L[1]+nz*L[2];
     const i=Math.floor((l+bias)/(1+bias)*ramp.length);
     this.set(x,y,ramp[i<0?0:i>=ramp.length?ramp.length-1:i]);
   }
   return this;
 }
 /* lit capsule (limb / neck / tail / tentacle), radius r0 -> r1 along the segment */
 capsule(x0,y0,x1,y1,r0,r1,ramp,opt={}){
   const bias=opt.bias??.2, L=LV, dx=x1-x0, dy=y1-y0, len2=dx*dx+dy*dy||1, rm=Math.max(r0,r1);
   for(let y=Math.floor(Math.min(y0,y1)-rm-1);y<=Math.max(y0,y1)+rm+1;y++)
   for(let x=Math.floor(Math.min(x0,x1)-rm-1);x<=Math.max(x0,x1)+rm+1;x++){
     const px=x+.5, py=y+.5; let t=((px-x0)*dx+(py-y0)*dy)/len2; t=t<0?0:t>1?1:t;
     const cx=x0+dx*t, cy=y0+dy*t, r=r0+(r1-r0)*t, ox=px-cx, oy=py-cy, d=Math.hypot(ox,oy);
     if(d>r)continue;
     const nx=ox/r, ny=oy/r, nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)), l=nx*L[0]+ny*L[1]+nz*L[2];
     const i=Math.floor((l+bias)/(1+bias)*ramp.length);
     this.set(x,y,ramp[i<0?0:i>=ramp.length?ramp.length-1:i]);
   }
   return this;
 }
 /* faceted crystal / spike: base centre (bx,by), width w, height h, tip lean */
 shard(bx,by,w,h,lean,ramp){
   const pts=[[bx-w/2,by],[bx-w/2,by-h*.62],[bx+lean,by-h],[bx+w/2,by-h*.62],[bx+w/2,by]];
   const mid=bx+lean*.5;
   this.poly(pts,(x,y)=>x+.5<mid?ramp[ramp.length-2]:ramp[Math.max(1,ramp.length-4)]);
   this.line(Math.round(mid),by-1,Math.round(bx+lean),Math.round(by-h+1),ramp[ramp.length-1]);
   return this;
 }
 /* flat filled ellipse */
 oval(cx,cy,rx,ry,c){ for(let y=Math.floor(cy-ry-1);y<=cy+ry+1;y++)for(let x=Math.floor(cx-rx-1);x<=cx+rx+1;x++){
   const nx=(x+.5-cx)/rx, ny=(y+.5-cy)/ry; if(nx*nx+ny*ny<=1)this.set(x,y,typeof c==="function"?c(x,y,nx,ny):c); } return this; }
 poly(pts,c){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
   for(const[x,y]of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
   for(let y=Math.floor(y0);y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++)
     if(inPoly(x+.5,y+.5,pts)){ const col=typeof c==="function"?c(x,y):c; if(col)this.set(x,y,col); }
   return this; }
 line(x0,y0,x1,y1,c){ const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;
   for(let i=0;i<=n;i++)this.set(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c); return this; }
 /* dark outline around the silhouette (outer only) */
 outline(col=OUT){ const o=this.clone();
   for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){ if(this.get(x,y))continue;
     if(this.get(x-1,y)||this.get(x+1,y)||this.get(x,y-1)||this.get(x,y+1))o.p[y*this.w+x]=col; }
   return o; }
 pad(n=1){ const o=new Spr(this.w+n*2,this.h+n*2); o.blit(this,n,n); return o; }
 /* replace every pixel of one colour */
 swap(map){ const o=this.clone(); o.p=o.p.map(c=>c&&map[c]!==undefined?map[c]:c); return o; }
 canvas(){ return toCanvas(this); }
}
PX.Spr = Spr;
const LV = PX.LIGHT = (()=>{ const v=[-.55,-.8,.65], l=Math.hypot(...v); return v.map(x=>x/l); })();
function inPoly(px,py,pts){ let c=false; for(let i=0,j=pts.length-1;i<pts.length;j=i++){
 const[xi,yi]=pts[i],[xj,yj]=pts[j];
 if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)c=!c; } return c; }
PX.inPoly = inPoly;

/* rows of letters -> sprite */
PX.rows = function(rows,map){
 const w=Math.max(...rows.map(r=>r.length)), s=new Spr(w,rows.length);
 rows.forEach((r,y)=>{ for(let x=0;x<r.length;x++){ const ch=r[x]; if(ch==="."||ch===" ")continue;
   const c=map[ch]; if(c===undefined){ console.warn("PX: no colour for",ch); continue; } if(c)s.set(x,y,c); } });
 return s;
};

/* ---------- colour helpers ---------- */
const hexCache={};
function rgba(c){ if(hexCache[c])return hexCache[c];
 let r,g,b,a=255;
 if(c[0]==="#"){ const n=parseInt(c.slice(1,7),16); r=n>>16&255; g=n>>8&255; b=n&255; if(c.length>7)a=parseInt(c.slice(7,9),16); }
 else { const m=c.match(/[\d.]+/g); r=+m[0]; g=+m[1]; b=+m[2]; a=m[3]!=null?Math.round(+m[3]*255):255; }
 return hexCache[c]=[r,g,b,a]; }
PX.rgba = rgba;
PX.mix = function(c1,c2,k){ const a=rgba(c1),b=rgba(c2);
 const h=v=>Math.round(v).toString(16).padStart(2,"0");
 return "#"+h(a[0]+(b[0]-a[0])*k)+h(a[1]+(b[1]-a[1])*k)+h(a[2]+(b[2]-a[2])*k); };

function toCanvas(s){
 if(s._c)return s._c;
 const c=document.createElement("canvas"); c.width=s.w; c.height=s.h;
 const g=c.getContext("2d"), im=g.createImageData(s.w,s.h);
 for(let i=0;i<s.p.length;i++){ const col=s.p[i]; if(!col)continue; im.data.set(rgba(col),i*4); }
 g.putImageData(im,0,0); s._c=c; c._spr=s; return c;
}
PX.toCanvas = toCanvas;

/* solid-colour silhouette of a canvas (hit flash / freeze / telegraph tints) */
const tintCache=new WeakMap();
PX.tint = function(cv,color){
 let m=tintCache.get(cv); if(!m){ m={}; tintCache.set(cv,m); }
 if(m[color])return m[color];
 const c=document.createElement("canvas"); c.width=cv.width; c.height=cv.height;
 const g=c.getContext("2d"); g.drawImage(cv,0,0); g.globalCompositeOperation="source-in";
 g.fillStyle=color; g.fillRect(0,0,c.width,c.height); return m[color]=c;
};

/* seeded rng (mulberry32) */
PX.rng = function(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a);
 t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; };

/* ---------- fast framebuffer for big images (floors) ---------- */
class FB {
 constructor(w,h){ this.w=w; this.h=h; this.d=new Uint32Array(w*h); }
 static col(c){ const[r,g,b,a]=rgba(c); return ((a<<24)|(b<<16)|(g<<8)|r)>>>0; }
 set(x,y,c){ x|=0; y|=0; if(x<0||y<0||x>=this.w||y>=this.h)return; this.d[y*this.w+x]=typeof c==="number"?c:FB.col(c); }
 get(x,y){ return (x<0||y<0||x>=this.w||y>=this.h)?0:this.d[y*this.w+x]; }
 rect(x,y,w,h,c){ const v=typeof c==="number"?c:FB.col(c); for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,v); }
 /* alpha-blend a colour over a pixel */
 blend(x,y,c,a){ x|=0; y|=0; if(x<0||y<0||x>=this.w||y>=this.h)return; const i=y*this.w+x, o=this.d[i];
   const[r,g,b]=rgba(c); const or=o&255, og=o>>8&255, ob=o>>16&255;
   this.d[i]=((255<<24)|((ob+(b-ob)*a)<<16)|((og+(g-og)*a)<<8)|(or+(r-or)*a))>>>0; }
 stamp(s,dx,dy,flip){ for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){ const c=s.p[y*s.w+x]; if(!c)continue;
   const a=rgba(c)[3]; if(a<255)this.blend(dx+(flip?s.w-1-x:x),dy+y,c,a/255); else this.set(dx+(flip?s.w-1-x:x),dy+y,c); } }
 canvas(){ const c=document.createElement("canvas"); c.width=this.w; c.height=this.h;
   const g=c.getContext("2d"), im=g.createImageData(this.w,this.h);
   new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im,0,0); return c; }
}
PX.FB = FB;

/* cache helper: build once, keep canvases */
const store={};
PX.cache = function(key,build){ return store[key]||(store[key]=build()); };

/* data URL for DOM <img> (menus) */
const urlCache={};
PX.url = function(key,cv,scale=1){
 const k=key+"@"+scale; if(urlCache[k])return urlCache[k];
 let c=cv; if(scale!==1){ c=document.createElement("canvas"); c.width=cv.width*scale; c.height=cv.height*scale;
   const g=c.getContext("2d"); g.imageSmoothingEnabled=false; g.drawImage(cv,0,0,c.width,c.height); }
 return urlCache[k]=c.toDataURL();
};
})();
