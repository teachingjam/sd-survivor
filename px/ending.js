/* SD 서바이버 · 엔딩 (최종장 클리어 뒤)
   1) 도트 컷신: 영웅이 빛을 잃은 결정 앞에 서면 결정이 다시 빛나고 세상이 밝아져요.
   2) 크레딧: 만난 몬스터와 보스들이 줄지어 지나가요.
   3) THE END + 처음 볼 때만 기념 보상. 언제든 건너뛸 수 있어요. */
(function(){
"use strict";
const PX=window.PX, Spr=PX.Spr, LW=320, LH=180, GROUND=132;
const T_BURST=3, T_CRED=7.5, T_END=31;
let root=null, cv, cx, low, lx, card, st=null, raf=0;
const clamp01=v=>v<0?0:v>1?1:v;
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a,b,k)=>{ const A=hex(a),B=hex(b); return "rgb("+A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join(",")+")"; };
let crys=null;
function crystal(){ if(crys)return crys;
 const mk=ramp=>{ const s=new Spr(30,48); s.shard(15,47,14,46,0,ramp); s.shard(7,47,9,28,-3,ramp); s.shard(23,47,9,33,3,ramp); return PX.toCanvas(s.outline()); };
 return crys={dim:mk(["#1a1426","#2e2440","#4a3a5e","#5e4e74","#76688e"]),lit:mk(["#1d4f74","#2f86b0","#5ec8f0","#bff3ff","#ffffff"])}; }
function build(){ if(root)return;
 root=document.createElement("div"); root.id="ending";
 root.innerHTML='<canvas></canvas><button class="end-skip">건너뛰기 ▶▶</button><div class="end-card"></div>';
 document.body.appendChild(root);
 cv=root.querySelector("canvas"); cx=cv.getContext("2d"); card=root.querySelector(".end-card");
 low=document.createElement("canvas"); low.width=LW; low.height=LH; lx=low.getContext("2d");
 root.querySelector(".end-skip").onclick=e=>{ e.stopPropagation(); skip(); };
 const css=document.createElement("style"); css.textContent=
  "#ending{position:fixed;inset:0;z-index:9000;background:#05030c;display:none;touch-action:none}#ending.on{display:block}"
  +"#ending canvas{position:absolute;inset:0;width:100%;height:100%}"
  +"#ending .end-skip{position:absolute;right:max(14px,env(safe-area-inset-right));top:14px;z-index:2;padding:8px 16px;border-radius:12px;background:rgba(7,13,31,.7);border:2px solid #9db1dd;color:#fff;font:700 15px Galmuri11,sans-serif}"
  +"#ending .end-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3;display:none;text-align:center;padding:26px 40px;min-width:min(440px,90vw);background:rgba(10,14,36,.9);border:3px solid #ffd34d;border-radius:18px;box-shadow:0 0 40px rgba(255,211,77,.35);color:#fff}"
  +"#ending .end-card.on{display:block;animation:endpop .5s ease}@keyframes endpop{from{transform:translate(-50%,-50%) scale(.7);opacity:0}}"
  +"#ending .end-card h1{margin:0;font:700 clamp(40px,8vh,64px) Galmuri11,sans-serif;color:#ffd34d;text-shadow:0 4px 0 #8a5a12}"
  +"#ending .end-card p{margin:8px 0;font-size:17px;color:#dfe8ff}#ending .end-card .gift{margin:14px 0;padding:10px 14px;border:2px dashed #ffd34d;border-radius:12px;font:700 18px Galmuri11,sans-serif;color:#ffe27a}"
  +"#ending .end-card .btn{margin-top:8px}";
 document.head.appendChild(css); }
function lines(){ const name=(typeof currentProfile!=="undefined"&&currentProfile&&currentProfile.name)||"과학자";
 const L=[["SD 서바이버","h"],["",""],["제작","s"],["teachingjam",""],["",""],["함께 싸운 영웅들","s"],[CHARS.map(c=>c.name).join(" · "),""],["",""],["만난 몬스터들","s"]];
 const mons=Object.keys(ETYPES).map(k=>(MON_INFO[k]||[k])[0]); for(let i=0;i<mons.length;i+=3)L.push([mons.slice(i,i+3).join(" · "),""]);
 L.push(["",""],["물리친 보스들","s"]); const bs=STAGES.map(s=>s.bossName); for(let i=0;i<bs.length;i+=2)L.push([bs.slice(i,i+2).join(" · "),""]);
 L.push(["",""],["그리고 끝까지 싸운","s"],[name+" 과학자님!","h"],["",""],["실험실을 구해 줘서 고마워요!",""]);
 return L; }
function play(done){ build();
 const hero=(typeof G!=="undefined"&&G&&G.ch&&G.ch.id)||CHARS[sel.char].id, first=!meta.endingSeen;
 if(first){ meta.endingSeen=1; meta.ruby+=10; meta.gold+=2000; }
 const fl=[]; for(let i=0;i<46;i++)fl.push({x:Math.random()*LW,y:GROUND+4+Math.random()*(LH-GROUND-8),th:Math.random(),c:["#ff9ec4","#ffe27a","#ffffff","#9fd8ff","#c8a0ff"][i%5]});
 const parade=[]; let off=0;
 for(const k of Object.keys(ETYPES)){ parade.push({k:"m",id:k,off}); off+=30; }
 off+=30; for(let i=0;i<STAGES.length;i++){ parade.push({k:"b",id:i,off}); off+=74; }
 st={t:0,done,hero,first,fl,parade,L:lines(),sp:[],fired:{}};
 card.classList.remove("on"); root.classList.add("on");
 let last=performance.now(); cancelAnimationFrame(raf);
 const loop=now=>{ if(!st)return; const dt=Math.max(0,Math.min(.05,(now-last)/1000)); last=now; tick(dt); draw(); raf=requestAnimationFrame(loop); };
 raf=requestAnimationFrame(loop); }
function skip(){ if(!st)return; if(st.t<T_END)st.t=T_END; }
function finish(){ if(!st)return; const d=st.done; st=null; cancelAnimationFrame(raf); root.classList.remove("on"); card.classList.remove("on"); if(d)d(); }
function tick(dt){ const s=st; s.t+=dt;
 const once=(k,f)=>{ if(!s.fired[k]){ s.fired[k]=1; f(); } };
 if(s.t>=T_BURST)once("burst",()=>{ try{ AudioSys.play("evolve"); AudioSys.play("legend"); }catch(e){} });
 if(s.t>=T_END)once("end",()=>{ try{ AudioSys.play("clear"); }catch(e){}
   card.innerHTML="<h1>THE END</h1><p>폭주하던 실험실이 다시 평화를 찾았어요.</p>"
    +(s.first?'<div class="gift">엔딩 기념 보상 · 루비 10 · 골드 2,000</div>':"<p>다시 봐 줘서 고마워요!</p>")
    +'<button class="btn">계속하기</button>';
   card.querySelector(".btn").onclick=e=>{ e.stopPropagation(); finish(); }; card.classList.add("on"); });
 const k=clamp01((s.t-T_BURST)/2.5);
 if(k>0&&Math.random()<.5)s.sp.push({x:Math.random()*LW,y:GROUND+Math.random()*40,vy:-(10+Math.random()*20),t:0});
 for(const p of s.sp){ p.t+=dt; p.y+=p.vy*dt; } s.sp=s.sp.filter(p=>p.t<2.4); }
function draw(){ const s=st, t=s.t, k=clamp01((t-T_BURST)/2.5), W=cv.width=Math.round(innerWidth*Math.min(2,devicePixelRatio||1)), H=cv.height=Math.round(innerHeight*Math.min(2,devicePixelRatio||1));
 const c=lx; c.imageSmoothingEnabled=false;
 // sky, hills, ground
 const g=c.createLinearGradient(0,0,0,GROUND); g.addColorStop(0,mix("#0c0718","#5aa8f0",k)); g.addColorStop(1,mix("#2a1648","#c8f0ff",k)); c.fillStyle=g; c.fillRect(0,0,LW,GROUND);
 if(k>.3){ c.globalAlpha=clamp01((k-.3)*2); c.fillStyle="#fff6c8"; c.beginPath(); c.arc(60,34,12,0,7); c.fill(); c.globalAlpha=1; }
 for(let L=0;L<2;L++){ c.fillStyle=L?mix("#1c1430","#3f9a6a",k):mix("#160f28","#7cc0a0",k); c.beginPath(); c.moveTo(0,GROUND);
   for(let x=0;x<=LW;x+=4)c.lineTo(x,GROUND-14-L*-6-Math.sin(x*.03+L*2)*8-Math.sin(x*.011+L)*10); c.lineTo(LW,GROUND); c.fill(); }
 c.fillStyle=mix("#251c36","#4ec060",k); c.fillRect(0,GROUND,LW,LH-GROUND); c.fillStyle=mix("#3a2e50","#9ef08a",k); c.fillRect(0,GROUND,LW,2);
 c.fillStyle=mix("#2e2442","#2f7a3a",k); for(let x=3;x<LW;x+=17){ const y=GROUND+8+((x*7)%38); c.fillRect(x,y,1,3); c.fillRect(x+2,y-1,1,4); c.fillRect(x+4,y,1,3); }
 for(const f of s.fl)if(k>f.th){ c.fillStyle="#2f7a3a"; c.fillRect(Math.round(f.x),Math.round(f.y),1,3); c.fillStyle=f.c; c.fillRect(Math.round(f.x)-1,Math.round(f.y)-1,3,1); c.fillRect(Math.round(f.x),Math.round(f.y)-2,1,3); c.fillStyle="#ffe27a"; c.fillRect(Math.round(f.x),Math.round(f.y)-1,1,1); }
 // crystal
 const cr=crystal(), crx=206, cry=GROUND+4;
 const glow=c.createRadialGradient(crx,cry-24,2,crx,cry-24,40+k*50+Math.sin(t*3)*3); glow.addColorStop(0,"rgba(191,243,255,"+(.15+k*.55)+")"); glow.addColorStop(1,"rgba(191,243,255,0)");
 c.fillStyle=glow; c.fillRect(0,0,LW,LH);
 const bob=Math.round(Math.sin(t*2)*(k?2:.6));
 c.drawImage(cr.dim,crx-cr.dim.width/2,cry-cr.dim.height+bob); if(k>0){ c.globalAlpha=k; c.drawImage(cr.lit,crx-cr.lit.width/2,cry-cr.lit.height+bob); c.globalAlpha=1; }
 if(t<T_BURST&&t>1.6&&Math.random()<.3){ c.fillStyle="#bff3ff"; c.fillRect(crx-10+Math.random()*20,cry-40+Math.random()*30,1,1); }
 // hero
 const H0=PX.hero(s.hero), walk=t<2.6, hx=walk?-20+170*(t/2.6):150, fr=walk?H0.run[Math.floor(t*10)%H0.run.length]:H0.idle[Math.floor(t*4)%H0.idle.length];
 c.drawImage(fr,Math.round(hx-fr.width/2),GROUND+6-fr.height);
 for(const p of s.sp){ c.globalAlpha=1-p.t/2.4; c.fillStyle=p.t%0.4<.2?"#ffffff":"#fff2a8"; c.fillRect(Math.round(p.x),Math.round(p.y),1,1); } c.globalAlpha=1;
 // credits parade
 if(t>T_CRED){ const x0=LW+20-(t-T_CRED)*72;
   for(const m of s.parade){ const x=x0+m.off; if(x<-60||x>LW+60)continue;
     const sp=m.k==="m"?PX.mon(m.id):PX.boss(m.id), fs=sp.move||sp.idle, f=fs[Math.floor(t*8+m.off)%fs.length];
     let w=f.width, h=f.height; const sc=h>70?70/h:1; w*=sc; h*=sc;
     c.drawImage(f,Math.round(x-w/2),Math.round(LH-6-h),Math.round(w),Math.round(h)); } }
 // flash
 if(t>=T_BURST&&t<T_BURST+.8){ c.globalAlpha=1-(t-T_BURST)/.8; c.fillStyle="#ffffff"; c.fillRect(0,0,LW,LH); c.globalAlpha=1; }
 if(t<.8){ c.globalAlpha=1-t/.8; c.fillStyle="#000"; c.fillRect(0,0,LW,LH); c.globalAlpha=1; }
 // upscale (cover the whole screen)
 const sc=Math.max(W/LW,H/LH), dw=LW*sc, dh=LH*sc; cx.imageSmoothingEnabled=false; cx.drawImage(low,(W-dw)/2,(H-dh)/2,dw,dh);
 // words
 const R=Math.min(W,H)/360, txt=(str,x,y,size,col,a)=>{ cx.globalAlpha=a; cx.font="700 "+Math.round(size*R)+"px Galmuri11, sans-serif"; cx.textAlign="center"; cx.lineWidth=size*R*.28; cx.strokeStyle="#0a0614"; cx.strokeText(str,x,y); cx.fillStyle=col; cx.fillText(str,x,y); cx.globalAlpha=1; };
 const fade=(a,b)=>clamp01(Math.min((t-a)/.5,(b-t)/.5));
 if(t<T_CRED){ txt("폭주하던 실험실의 결정 앞에 섰어요…",W/2,H*.2,20,"#ffffff",fade(.8,T_BURST));
   txt("결정이 다시 빛나고, 세상이 밝아졌어요!",W/2,H*.2,22,"#fff2a8",fade(T_BURST+.6,T_CRED)); }
 else if(t<T_END+1){ const lh=26*R, total=s.L.length*lh, p=(t-T_CRED)/(T_END-T_CRED-1);
   cx.globalAlpha=.35; cx.fillStyle="#05030c"; cx.fillRect(0,0,W,H); cx.globalAlpha=1;
   const top=H*.56+lh-p*(total+H*.6), lim=H*.52;
   s.L.forEach(([str,ty],i)=>{ const y=top+i*lh; if(!str||y<-lh||y>lim+lh)return; const a=clamp01(Math.min((lim-y)/(lh*1.5),(y+lh)/(lh*2)));
     txt(str,W/2,y,ty==="h"?24:ty==="s"?14:17,ty==="h"?"#ffd34d":ty==="s"?"#5ff5e8":"#ffffff",a); }); }
}
window.Ending={play,skip,finish,get on(){ return !!st; }};
})();
