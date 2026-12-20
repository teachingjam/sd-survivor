/* SD 서바이버 · GPU 그리기 (WebGL)
   PX.createGL(canvas)는 캔버스 2D와 같은 이름의 함수(drawImage, fillRect, arc, stroke …)를 가진 물건을 돌려준다.
   차이는 속도: 2D 캔버스는 그림을 한 장씩 처리하지만, 여기서는 수천 장을 한 묶음으로 GPU에 보낸다.
   WebGL이 없거나 소프트웨어로만 도는 기기에서는 null을 돌려주고, 게임은 원래 2D 캔버스로 그린다.
   index.html 의 render() 와 px/evo.js 가 쓰는 기능만 들어 있다(글자는 textSprite 로 그림을 만들어 쓴다). */
(function(){
"use strict";
const PX=window.PX, TAU=Math.PI*2;
const ATLAS=2048, PAGES=4, UNITS=8, QUADS=8192, STRIDE=6;

const VS=`attribute vec2 p; attribute vec2 t; attribute vec4 c; attribute float s; uniform vec4 v;
varying vec2 vt; varying vec4 vc; varying float vs;
void main(){ gl_Position=vec4(p.x*v.x+v.y,p.y*v.z+v.w,0.,1.); vt=t; vc=c; vs=s; }`;
const FS=`precision highp float; varying vec2 vt; varying vec4 vc; varying float vs; uniform sampler2D u[8];
void main(){ vec4 q; if(vs<.5)q=texture2D(u[0],vt); else if(vs<1.5)q=texture2D(u[1],vt); else if(vs<2.5)q=texture2D(u[2],vt); else if(vs<3.5)q=texture2D(u[3],vt);
 else if(vs<4.5)q=texture2D(u[4],vt); else if(vs<5.5)q=texture2D(u[5],vt); else if(vs<6.5)q=texture2D(u[6],vt); else q=texture2D(u[7],vt); gl_FragColor=q*vc; }`;

/* ---------- colours ---------- */
let colors=new Map();
function parse(v){ let c=colors.get(v); if(c)return c;
 if(v[0]==="#"){ let h=v.slice(1); if(h.length<5)h=[...h].map(x=>x+x).join(""); c=[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length>7?parseInt(h.slice(6,8),16)/255:1]; }
 else { const m=(v.match(/[\d.]+(?:e-?\d+)?/g)||[0,0,0]).map(Number); c=[m[0],m[1],m[2],m.length>3?Math.max(0,Math.min(1,m[3])):1]; }
 if(colors.size>4000)colors=new Map(); colors.set(v,c); return c; }

class GLCtx{
 constructor(cv,gl,two){ this.isGL=true; this.canvas=cv; this.gl=gl; this.two=two; this.gen=0; this.lost=false; this.draws=0;
  this.buf=new ArrayBuffer(QUADS*4*STRIDE*4); this.F=new Float32Array(this.buf); this.U=new Uint32Array(this.buf); this.n=0;
  this.stack=[]; this.sp=0; this.path=[]; this.cur=null; this.reset(); this.setup();
  cv.addEventListener("webglcontextlost",e=>{ e.preventDefault(); this.lost=true; });
  cv.addEventListener("webglcontextrestored",()=>{ this.setup(); this.lost=false; }); }
 reset(){ this.a=1; this.b=0; this.c=0; this.d=1; this.e=0; this.f=0; this._a=1; this.sp=0; this.lineWidth=1; this.lineCap="butt"; this.lineJoin="miter"; this.dash=null; this.lineDashOffset=0; this.fillStyle="#000000"; this.strokeStyle="#000000"; }
 get globalAlpha(){ return this._a; } set globalAlpha(v){ if(v>=0&&v<=1)this._a=v; } // like a 2D canvas: values out of range are ignored
 get fillStyle(){ return this._fs; } set fillStyle(v){ if(v!==this._fs){ this._fs=v; this._fc=parse(v); } }
 get strokeStyle(){ return this._ss; } set strokeStyle(v){ if(v!==this._ss){ this._ss=v; this._sc=parse(v); } }

 /* ---------- GPU objects (made again after a lost context) ---------- */
 setup(){ const gl=this.gl; this.gen++; this.n=0; this.layers=new Map(); this.own=new Map(); this.bound=new Array(UNITS).fill(null); this.next=PAGES; this.target=null;
  const sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); ["p","t","c","s"].forEach((n,i)=>gl.bindAttribLocation(pr,i,n)); gl.linkProgram(pr); gl.useProgram(pr);
  this.uv=gl.getUniformLocation(pr,"v"); gl.uniform1iv(gl.getUniformLocation(pr,"u"),Int32Array.from({length:UNITS},(_,i)=>i));
  const idx=new Uint16Array(QUADS*6); for(let i=0,k=0;i<QUADS;i++){ const o=i*4; idx[k++]=o; idx[k++]=o+1; idx[k++]=o+2; idx[k++]=o; idx[k++]=o+2; idx[k++]=o+3; }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,this.buf.byteLength,gl.DYNAMIC_DRAW);
  const st=STRIDE*4; [[0,2,gl.FLOAT,false,0],[1,2,gl.FLOAT,false,8],[2,4,gl.UNSIGNED_BYTE,true,16],[3,1,gl.FLOAT,false,20]].forEach(([i,n,t,z,o])=>{ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,n,t,z,st,o); });
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  for(let i=0;i<UNITS;i++)this.blank(i); this.pages=[]; this.page(); }
 /* every slot must hold some picture, and never the one being painted on */
 blank(i){ this.tex(i,1,1); this.bound[i]=null; }
 tex(unit,w,h,src,smooth){ const gl=this.gl, t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); const q=smooth?gl.LINEAR:gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,q); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,q); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null); this.bound[unit]=t; return t; }
 /* small sprites share a few big textures; the first 4x4 corner of each is solid white, used for plain shapes */
 page(){ const i=this.pages.length, gl=this.gl; this.tex(i,ATLAS,ATLAS); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,4,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(64).fill(255)); const p={x:6,y:1,h:6}; this.pages.push(p); return p; }
 /* where a source canvas lives on the GPU; uploaded the first time it is drawn */
 find(src){ const k=src._gl; if(k&&k.gen===this.gen){ if(k.own)this.bind(k); return k; }
  const w=src.width, h=src.height; if(!w||!h)return null; const gl=this.gl;
  if(w>256||h>256||src._smooth){ if(this.own.size>48){ const [c,o]=this.own.entries().next().value; this.flush(); gl.deleteTexture(o.t); this.bound=this.bound.map(b=>b===o.t?null:b); this.own.delete(c); if(c._gl)c._gl.gen=-1; }
   this.flush(); const unit=this.slot(), t=this.tex(unit,w,h,src,src._smooth), o=src._gl={gen:this.gen,own:true,t,unit,x:0,y:0,iw:1/w,ih:1/h}; this.own.set(src,o); return o; }
  let i=this.pages.length-1, p=this.pages[i];
  if(p.x+w+2>ATLAS){ p.x=1; p.y+=p.h+2; p.h=0; }
  if(p.y+h+2>ATLAS){ this.flush(); if(i+1>=PAGES){ for(let u=0;u<PAGES;u++)if(this.bound[u])gl.deleteTexture(this.bound[u]); this.pages=[]; this.gen++; this.own.forEach(o=>o.gen=this.gen); } p=this.page(); i=this.pages.length-1; } // everything full: start over, sprites come back as they are drawn
  gl.activeTexture(gl.TEXTURE0+i); gl.texSubImage2D(gl.TEXTURE_2D,0,p.x,p.y,gl.RGBA,gl.UNSIGNED_BYTE,src);
  const o=src._gl={gen:this.gen,own:false,unit:i,x:p.x,y:p.y,iw:1/ATLAS,ih:1/ATLAS}; p.x+=w+2; p.h=Math.max(p.h,h); return o; }
 slot(){ const u=this.next; this.next=u+1>=UNITS?PAGES:u+1; return u; }
 bind(o){ if(this.bound[o.unit]===o.t)return; this.flush(); const gl=this.gl; o.unit=this.slot(); gl.activeTexture(gl.TEXTURE0+o.unit); gl.bindTexture(gl.TEXTURE_2D,o.t); this.bound[o.unit]=o.t; }

 /* ---------- batching ---------- */
 flush(){ if(!this.n)return; if(!this.lost){ const gl=this.gl; gl.bufferData(gl.ARRAY_BUFFER,this.F.subarray(0,this.n*4*STRIDE),gl.STREAM_DRAW); /* fresh storage each time: a tablet GPU never waits for the last batch */  gl.drawElements(gl.TRIANGLES,this.n*6,gl.UNSIGNED_SHORT,0); this.draws++; } this.n=0; }
 view(w,h,flip){ this.gl.viewport(0,0,w,h); if(flip)this.gl.uniform4f(this.uv,2/w,-1,2/h,-1); else this.gl.uniform4f(this.uv,2/w,-1,-2/h,1); }
 begin(){ this.n=0; this.draws=0; this.reset(); if(this.lost)return; const gl=this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER,null); this.view(this.canvas.width,this.canvas.height); }
 end(){ this.flush(); }
 col(c){ const a=c[3]*this._a; return ((a*255+.5)<<24|(c[2]*a+.5)<<16|(c[1]*a+.5)<<8|(c[0]*a+.5))>>>0; }
 quad(x0,y0,x1,y1,x2,y2,x3,y3,u0,v0,u1,v1,c,s){ if(this.n>=QUADS)this.flush(); const F=this.F,U=this.U; let i=this.n++*24;
  F[i]=x0;F[i+1]=y0;F[i+2]=u0;F[i+3]=v0;U[i+4]=c;F[i+5]=s; F[i+6]=x1;F[i+7]=y1;F[i+8]=u1;F[i+9]=v0;U[i+10]=c;F[i+11]=s;
  F[i+12]=x2;F[i+13]=y2;F[i+14]=u1;F[i+15]=v1;U[i+16]=c;F[i+17]=s; F[i+18]=x3;F[i+19]=y3;F[i+20]=u0;F[i+21]=v1;U[i+22]=c;F[i+23]=s; }
 flat(x0,y0,x1,y1,x2,y2,x3,y3,c){ const w=2/ATLAS; this.quad(x0,y0,x1,y1,x2,y2,x3,y3,w,w,w,w,c,0); }
 rect(x,y,w,h,u0,v0,u1,v1,c,s){ const {a,b,c:cc,d,e,f}=this; if(b===0&&cc===0){ const X=a*x+e,Y=d*y+f,X2=X+a*w,Y2=Y+d*h; this.quad(X,Y,X2,Y,X2,Y2,X,Y2,u0,v0,u1,v1,c,s); return; }
  const X=a*x+cc*y+e,Y=b*x+d*y+f,wx=a*w,wy=b*w,hx=cc*h,hy=d*h; this.quad(X,Y,X+wx,Y+wy,X+wx+hx,Y+wy+hy,X+hx,Y+hy,u0,v0,u1,v1,c,s); }

 /* ---------- the 2D canvas look-alike ---------- */
 save(){ const s=this.stack[this.sp]||(this.stack[this.sp]={}); this.sp++; s.a=this.a;s.b=this.b;s.c=this.c;s.d=this.d;s.e=this.e;s.f=this.f;s.al=this._a;s.fs=this._fs;s.fc=this._fc;s.ss=this._ss;s.sc=this._sc;s.lw=this.lineWidth;s.lc=this.lineCap;s.lj=this.lineJoin;s.da=this.dash;s.dof=this.lineDashOffset; }
 restore(){ if(!this.sp)return; const s=this.stack[--this.sp]; this.a=s.a;this.b=s.b;this.c=s.c;this.d=s.d;this.e=s.e;this.f=s.f;this._a=s.al;this._fs=s.fs;this._fc=s.fc;this._ss=s.ss;this._sc=s.sc;this.lineWidth=s.lw;this.lineCap=s.lc;this.lineJoin=s.lj;this.dash=s.da;this.lineDashOffset=s.dof; }
 setTransform(a,b,c,d,e,f){ this.a=a;this.b=b;this.c=c;this.d=d;this.e=e;this.f=f; }
 translate(x,y){ this.e+=this.a*x+this.c*y; this.f+=this.b*x+this.d*y; }
 scale(x,y){ this.a*=x;this.b*=x;this.c*=y;this.d*=y; }
 rotate(r){ const s=Math.sin(r),k=Math.cos(r),{a,b,c,d}=this; this.a=a*k+c*s;this.b=b*k+d*s;this.c=c*k-a*s;this.d=d*k-b*s; }
 fillRect(x,y,w,h){ const c=this.col(this._fc); if(c>>>24===0)return; const q=2/ATLAS; this.rect(x,y,w,h,q,q,q,q,c,0); }
 sprite(src,x,y,w,h){ const k=this.find(src); if(!k)return; const al=this._a*255+.5|0; if(!al)return; this.rect(x,y,w,h,k.x*k.iw,k.y*k.ih,(k.x+src.width)*k.iw,(k.y+src.height)*k.ih,(al<<24|al<<16|al<<8|al)>>>0,k.unit); }
 drawImage(src,sx,sy,sw,sh,x,y,w,h){ if(x===undefined)return this.sprite(src,sx,sy,sw===undefined?src.width:sw,sh===undefined?src.height:sh);
  const k=this.find(src); if(!k)return; const al=this._a*255+.5|0; if(!al)return; this.rect(x,y,w,h,(k.x+sx)*k.iw,(k.y+sy)*k.ih,(k.x+sx+sw)*k.iw,(k.y+sy+sh)*k.ih,(al<<24|al<<16|al<<8|al)>>>0,k.unit); }

 /* ---------- paths: points are kept in target pixels ---------- */
 beginPath(){ this.path=[]; this.cur=null; }
 moveTo(x,y){ this.path.push(this.cur={p:[this.a*x+this.c*y+this.e,this.b*x+this.d*y+this.f],z:false}); }
 lineTo(x,y){ if(!this.cur)return this.moveTo(x,y); this.cur.p.push(this.a*x+this.c*y+this.e,this.b*x+this.d*y+this.f); }
 closePath(){ if(this.cur){ this.cur.z=true; const p=this.cur.p; this.path.push(this.cur={p:[p[0],p[1]],z:false}); } }
 quadraticCurveTo(cx,cy,x,y){ const p=this.cur.p, x0=p[p.length-2], y0=p[p.length-1], X1=this.a*cx+this.c*cy+this.e, Y1=this.b*cx+this.d*cy+this.f, X2=this.a*x+this.c*y+this.e, Y2=this.b*x+this.d*y+this.f;
  for(let i=1;i<=8;i++){ const t=i/8,u=1-t; p.push(u*u*x0+2*u*t*X1+t*t*X2,u*u*y0+2*u*t*Y1+t*t*Y2); } }
 arc(x,y,r,a0,a1,ccw){ this.ellipse(x,y,r,r,0,a0,a1,ccw); }
 ellipse(x,y,rx,ry,rot,a0,a1,ccw){ let da=a1-a0; const full=Math.abs(da)>=TAU-1e-6; if(full)da=ccw?-TAU:TAU; else if(ccw&&da>0)da-=TAU; else if(!ccw&&da<0)da+=TAU;
  const sc=Math.sqrt(Math.abs(this.a*this.d-this.b*this.c)), n=Math.max(2,Math.min(72,Math.ceil(Math.abs(da)*(1.1+Math.sqrt(Math.max(rx,ry)*sc)*.75)))), c=Math.cos(rot), s=Math.sin(rot);
  for(let i=0;i<=n;i++){ if(full&&i===n&&this.cur){ this.cur.z=true; break; } const q=a0+da*i/n, u=Math.cos(q)*rx, v=Math.sin(q)*ry; this.lineTo(x+u*c-v*s,y+u*s+v*c); } }
 /* every filled shape in the game is round, star-shaped or a thin band, so a fan around its middle is enough */
 fill(){ const c=this.col(this._fc); if(c>>>24===0)return; for(const s of this.path){ const p=s.p, n=p.length>>1; if(n<3)continue; let mx=0,my=0; for(let i=0;i<n;i++){ mx+=p[i*2]; my+=p[i*2+1]; } mx/=n; my/=n;
   for(let i=0;i<n;i+=2){ const j=(i+1)%n, k=i+1<n?(i+2)%n:j; this.flat(mx,my,p[i*2],p[i*2+1],p[j*2],p[j*2+1],p[k*2],p[k*2+1],c); } } }
 setLineDash(d){ this.dash=d&&d.length?d:null; }
 strokeRect(x,y,w,h){ const P=this.path,C=this.cur; this.beginPath(); this.moveTo(x,y); this.lineTo(x+w,y); this.lineTo(x+w,y+h); this.lineTo(x,y+h); this.closePath(); this.stroke(); this.path=P; this.cur=C; }
 stroke(){ const c=this.col(this._sc); if(c>>>24===0)return; const sc=Math.sqrt(Math.abs(this.a*this.d-this.b*this.c)), hw=Math.max(.5,this.lineWidth*sc/2), round=this.lineCap==="round";
  for(const s of this.path){ if(s.p.length<4)continue; if(this.dash)this.dashed(s,hw,c,sc); else this.strip(s.p,s.z,hw,c,round); } }
 dashed(s,hw,c,sc){ const p=s.z?s.p.concat(s.p[0],s.p[1]):s.p, D=this.dash, tot=D.reduce((x,y)=>x+y,0)*sc; let o=((this.lineDashOffset*sc)%tot+tot)%tot, k=0; while(o>=D[k]*sc){ o-=D[k]*sc; k=(k+1)%D.length; }
  let left=D[k]*sc-o, on=k%2===0, seg=on?[p[0],p[1]]:null;
  for(let i=2;i<p.length;i+=2){ let x=p[i-2],y=p[i-1]; const X=p[i],Y=p[i+1]; let l=Math.hypot(X-x,Y-y); if(l<1e-6)continue; const dx=(X-x)/l,dy=(Y-y)/l;
   while(l>left){ x+=dx*left; y+=dy*left; l-=left; if(on){ seg.push(x,y); this.strip(seg,false,hw,c,false); } on=!on; seg=on?[x,y]:null; k=(k+1)%D.length; left=D[k]*sc; }
   left-=l; if(on)seg.push(X,Y); }
  if(on&&seg.length>2)this.strip(seg,false,hw,c,false); }
 /* a ribbon with shared corners, so see-through lines have no dark spots where pieces meet */
 strip(p,closed,hw,c,round){ const q=[]; for(let i=0;i<p.length;i+=2){ const n=q.length; if(n&&Math.abs(q[n-2]-p[i])+Math.abs(q[n-1]-p[i+1])<.05)continue; q.push(p[i],p[i+1]); }
  if(closed&&q.length>4&&Math.abs(q[0]-q[q.length-2])+Math.abs(q[1]-q[q.length-1])<.05)q.length-=2;
  const n=q.length>>1; if(n<2)return; const m=closed?n:n-1; let px=0,py=0,qx=0,qy=0,fx=0,fy=0,gx=0,gy=0;
  for(let i=0;i<=m;i++){ const k=i%n, x=q[k*2], y=q[k*2+1]; let ax=0,ay=0,bx=0,by=0, A=(closed||i>0), B2=(closed||i<n-1);
   if(A){ const j=(k+n-1)%n; ax=x-q[j*2]; ay=y-q[j*2+1]; const l=Math.hypot(ax,ay)||1; ax/=l; ay/=l; } if(B2){ const j=(k+1)%n; bx=q[j*2]-x; by=q[j*2+1]-y; const l=Math.hypot(bx,by)||1; bx/=l; by/=l; }
   if(!A){ ax=bx; ay=by; } if(!B2){ bx=ax; by=ay; }
   let tx=ax+bx, ty=ay+by; const l=Math.hypot(tx,ty); let nx,ny,g=1; if(l<.2){ nx=-ay; ny=ax; } else { tx/=l; ty/=l; nx=-ty; ny=tx; g=Math.min(1.8,1/Math.max(.3,nx*-ay+ny*ax)); }
   const lx=x+nx*hw*g, ly=y+ny*hw*g, rx=x-nx*hw*g, ry=y-ny*hw*g; if(i)this.flat(px,py,lx,ly,rx,ry,qx,qy,c); px=lx; py=ly; qx=rx; qy=ry;
   if(round&&!closed&&hw>1.2&&(i===0||i===m)){ const a0=Math.atan2(i?ay:-by,i?ax:-bx)-Math.PI/2; for(let z=0;z<4;z+=2){ const f=w=>a0+Math.PI*w/4; this.flat(x,y,x+Math.cos(f(z))*hw,y+Math.sin(f(z))*hw,x+Math.cos(f(z+1))*hw,y+Math.sin(f(z+1))*hw,x+Math.cos(f(z+2))*hw,y+Math.sin(f(z+2))*hw,c); } } } }

 /* ---------- effect layers: drawn small (1 pixel = 1 art pixel), then enlarged ---------- */
 layer(key,w,h){ this.flush(); this.save(); const gl=this.gl; let L=this.layers.get(key);
  if(!L||L.w!==w||L.h!==h){ if(L){ gl.deleteTexture(L.t); gl.deleteFramebuffer(L.fb); if(L.ms){ gl.deleteFramebuffer(L.ms); gl.deleteRenderbuffer(L.rb); } } const unit=this.slot(); L={w,h,gen:this.gen,own:true,unit,x:0,y:0,iw:1/w,ih:1/h,t:this.tex(unit,w,h)}; L.fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,L.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,L.t,0);
   if(this.two){ L.rb=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,L.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),gl.RGBA8,w,h); L.ms=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,L.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,L.rb); }
   this.layers.set(key,L); }
  if(!L.ms)for(let i=0;i<UNITS;i++)if(this.bound[i]===L.t)this.blank(i); gl.bindFramebuffer(gl.FRAMEBUFFER,L.ms||L.fb); this.view(w,h,true); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); this.target=L; this._a=1; }
 endLayer(x,y,w,h){ this.flush(); const gl=this.gl, L=this.target; this.target=null; if(!L)return; if(L.ms){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER,L.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,L.fb); gl.blitFramebuffer(0,0,L.w,L.h,0,0,L.w,L.h,gl.COLOR_BUFFER_BIT,gl.NEAREST); }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null); this.view(this.canvas.width,this.canvas.height); this.restore(); this.bind(L); this.rect(x,y,w,h,0,0,1,1,0xffffffff,L.unit); this.flush(); }
}

PX.createGL=function(cv){ if(/[?&]canvas2d\b/.test(location.search)||window.FORCE_2D)return null;
 const o={alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:"high-performance",failIfMajorPerformanceCaveat:true};
 try{ const t=document.createElement("canvas"), two=!!t.getContext("webgl2",o), ok=two||!!t.getContext("webgl",o); if(!ok)return null; // try on a spare canvas first: a canvas that once had WebGL can never go back to 2D
  const probe=two?t.getContext("webgl2"):t.getContext("webgl"); if(probe.getParameter(probe.MAX_TEXTURE_IMAGE_UNITS)<UNITS||probe.getParameter(probe.MAX_TEXTURE_SIZE)<ATLAS)return null; const g0=new GLCtx(t,probe,two); g0.lost=true; const ext=probe.getExtension("WEBGL_lose_context"); if(ext)ext.loseContext();
  return new GLCtx(cv,cv.getContext(two?"webgl2":"webgl",o),two); }catch(e){ console.warn("WebGL을 쓸 수 없어 2D로 그려요",e); return null; } };

/* a line of outlined text as a ready-made picture (sharp at the given scale) */
const texts=new Map();
PX.textSprite=function(str,font,px,fill,stroke,lw,scale){ scale=Math.max(1,Math.round(scale*8)/8); const key=[str,font,px,fill,stroke,lw,scale].join("|"); let c=texts.get(key); if(c)return c;
 c=document.createElement("canvas"); let g=c.getContext("2d"); const f=font.replace("$",px); g.font=f; const w=g.measureText(str).width+lw*2+4, h=px*1.5+lw*2; c.width=Math.ceil(w*scale); c.height=Math.ceil(h*scale);
 g=c.getContext("2d"); g.scale(scale,scale); g.font=f; g.textAlign="center"; g.textBaseline="middle"; g.lineJoin="round"; g.lineWidth=lw; g.strokeStyle=stroke; g.strokeText(str,w/2,h/2);
 if(Array.isArray(fill)){ const q=g.createLinearGradient(0,h/2-px/2,0,h/2+px/2); fill.forEach((x,i)=>q.addColorStop(i/(fill.length-1),x)); g.fillStyle=q; } else g.fillStyle=fill; g.fillText(str,w/2,h/2);
 c._smooth=true; c._w=w; c._h=h; if(texts.size>30)texts.delete(texts.keys().next().value); texts.set(key,c); return c; };
})();
