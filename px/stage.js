/* SD 서바이버 · 스테이지 전용 패턴과 장별 새 몬스터의 행동
   - PAT: 장마다 하나씩 있는 위험 패턴 (2장 전기 울타리, 3장 산성 비 …)
   - AI : 장별 새 몬스터 12종의 움직임과 공격
   - G.haz: 바닥 위험 하나하나. 모두 빨간 예고(warn초) → 실제 공격(ttl초) 순서
   규칙: 적의 공격은 언제나 빨간색·분홍색, 예고 없이 맞는 공격은 없다 */
(function(){
"use strict";
const TAU=Math.PI*2, MV={x:0,y:0}; // MV: movement the AI wants this frame (shared, so nothing is allocated per monster)
const cos=Math.cos, sin=Math.sin;
const go=(a,v)=>{ MV.x=cos(a)*v; MV.y=sin(a)*v; };
const turn=(a,to,max)=>{ let d=to-a; while(d>Math.PI)d-=TAU; while(d<-Math.PI)d+=TAU; return a+clamp(d,-max,max); };
const power=k=>k*scaleMul().dmg;

/* name, how to survive, when the new monster joins */
const INFO=[
 {sig:null,      pat:"열기 분출",     tip:"빨간 원이 차오르기 전에 벗어나세요!"},
 {sig:"volt",    pat:"전기 울타리",   tip:"빨간 줄과 줄 사이에 서세요!"},
 {sig:"snail",   pat:"산성 비",       tip:"빗방울이 떨어진 자리에는 독이 남아요!"},
 {sig:"icer",    pat:"눈보라",        tip:"바람에 밀려나요. 고드름도 조심하세요!"},
 {sig:"drummer", pat:"포자 감옥",     tip:"터지기 전에 빈틈으로 빠져나가세요!"},
 {sig:"toybox",  pat:"달리는 톱날",   tip:"톱날이 지나갈 길에서 비키세요!"},
 {sig:"worm",    pat:"화산 폭발",     tip:"바위가 떨어진 자리에는 용암이 남아요!"},
 {sig:"mortar",  pat:"독안개",        tip:"초록 원 안으로 들어가세요!"},
 {sig:"cloud",   pat:"따라오는 낙뢰", tip:"멈추지 말고 계속 달리세요!"},
 {sig:"mirror",  pat:"회전 빛기둥",   tip:"빛과 같은 방향으로 함께 도세요!"},
 {sig:"bones",   pat:"균열 소용돌이", tip:"빨려 들지 않게 반대쪽으로 달리세요!"},
 {sig:"sentinel",pat:"코어 방위망",   tip:"여러 공격이 이어져요. 빈 칸을 찾으세요!"},
];
/* seconds inside each 5 minutes; kept away from the minute and half-minute events */
const WHEN=[45,75,105,165,195,225,285];
/* how many of a chapter monster may live at once */
const MAX={volt:8,snail:7,icer:14,drummer:5,toybox:5,cog:16,worm:5,mortar:6,cloud:6,mirror:7,bones:16,sentinel:4};
const alive=t=>{ let n=0; for(const e of G.enemies)if(e.type===t&&!e.dead)n++; return n; };

/* ================= floor dangers ================= */
function add(h){ if(G.haz.length>(h.owner?190:70))return h; h.t=0; h.fired=false; h.ttl=h.ttl||.25; G.haz.push(h); return h; }
const circ=(x,y,r,warn,style,k,o)=>add(Object.assign({shape:"circ",x,y,r,warn,style,dmg:power(k)},o));
const lane=(x,y,a,w,warn,ttl,style,k,o)=>add(Object.assign({shape:"lane",x,y,a,w,len:820,warn,ttl,style,dmg:power(k)},o));
const sawAt=h=>-h.len+(h.t-h.warn)*h.v;
/* is the point in danger? pad widens it; early: also count what is only announced (used by the test robot) */
function inside(h,x,y,pad,early){
 const dx=x-h.x, dy=y-h.y;
 if(h.shape==="circ"||h.shape==="vortex"){ const r=(h.shape==="vortex"?h.core:h.r)+pad; return dx*dx+dy*dy<r*r; }
 if(h.shape==="lane"){ const u=dx*cos(h.a)+dy*sin(h.a), v=-dx*sin(h.a)+dy*cos(h.a); if(Math.abs(u)>h.len||Math.abs(v)>h.w+pad)return false; if(h.style!=="saw")return true; const s=sawAt(h); return early?u>s-40&&u<s+420:Math.abs(u-s)<h.w+pad; }
 if(h.shape==="spin"){ for(let i=0;i<h.arms;i++){ const a=h.a+i*TAU/h.arms, u=dx*cos(a)+dy*sin(a), v=-dx*sin(a)+dy*cos(a); if(u>26&&u<h.len&&Math.abs(v)<h.w+pad)return true; if(early&&u>26&&u<h.len&&v*Math.sign(h.va)>0&&Math.abs(v)<h.w+pad+46)return true; } return false; }
 if(h.shape==="safe")return dx*dx+dy*dy>(h.r-pad)*(h.r-pad);
 return false; }

/* the patterns of a chapter also hit the monsters standing there: luring them in pays off */
function caught(h){ const R=h.shape==="circ"?h.r:h.len; for(const e of GRID.around(h.x,h.y,R+40).slice())if(!e.dead&&!e.boss&&!e.ring&&!e.march&&!e.fade&&inside(h,e.x,e.y+e.r*.5,e.r*.4))damageEnemy(e,e.maxhp*(e.elite?.12:.4),{noCrit:true,wave:true,color:"#ffb8c4"}); }
function fire(h){
 if(h.ghost)return;
 if(!h.owner&&h.style!=="rays"&&h.style!=="saw"&&(h.shape==="circ"||h.shape==="lane"))caught(h);
 if(h.shape==="circ"){
   if(h.style==="rays"){ AudioSys.play("splash"); for(let i=0;i<6;i++){ const a=h.a+i*TAU/6; G.eprojs.push({x:h.x,y:h.y,vx:cos(a)*235,vy:sin(a)*235,r:7,dmg:h.dmg,t:0,ttl:.62,kind:"shard"}); } burst(h.x,h.y,12,"#c6ecf5",240,4); return; }
   const near=onScreen(h.x,h.y,h.r);
   if(near){ burst(h.x,h.y,h.style==="lava"?16:9,{steam:"#ffc87a",bolt:"#fff2a8",lava:"#ff8a3a",ice:"#c6ecf5",acid:"#e66ae0",mortar:"#e66ae0",rift:"#ff5fa2"}[h.style]||"#ffd0da",300,5); AudioSys.play({bolt:"arc",ice:"frost",acid:"splash",mortar:"splash"}[h.style]||"explode"); if(h.r>80)shake(5); }
   if(h.pool)foeZone({r:h.r*.82,delay:0,ttl:h.pool,poison:true,lava:h.style==="lava",dmg:h.dmg*.6},h.x,h.y); }
 else if(h.shape==="lane")AudioSys.play(h.style==="saw"?"swish":"arc");
 else if(h.shape==="spin")AudioSys.play("beam"); }

function updateHaz(dt){
 const p=G.player, y=p.y+8;
 for(const h of G.haz){ h.t+=dt;
   if(h.owner&&h.owner.dead&&!h.fired){ h.t=1e9; continue; } // its owner fell before the attack started
   if(h.t<h.warn){ continue; }
   if(!h.fired){ h.fired=true; fire(h); if(h.ghost)continue; if(h.style==="rays"){ h.t=1e9; continue; } }
   if(h.shape==="spin")h.a+=h.va*dt;
   if(h.shape==="wind"){ if(p.dashT<=0){ p.x+=cos(h.a)*h.force*dt; p.y+=sin(h.a)*h.force*dt; } continue; }
   if(h.shape==="vortex"&&p.dashT<=0){ const dx=h.x-p.x,dy=h.y-p.y,d=Math.hypot(dx,dy)||1; if(d<h.r){ const f=h.force*(1-d/h.r*.55); p.x+=dx/d*f*dt; p.y+=dy/d*f*dt; } }
   if(h.shape==="safe"){ h.x+=(h.vx||0)*dt; h.y+=(h.vy||0)*dt; if(inside(h,p.x,y,0)){ h.tick=(h.tick||0)-dt; if(h.tick<=0){ h.tick=.65; hurtPlayer(h.dmg,0,h.bk); } } continue; }
   if(inside(h,p.x,y,p.r*.35))hurtPlayer(h.dmg,Math.atan2(p.y-h.y,p.x-h.x),h.bk); }
 G.haz=G.haz.filter(h=>h.t<h.warn+h.ttl); }

/* ================= chapter patterns: (L = how often it already came, steps = [seconds, what]) ================= */
const P=()=>G.player, around=(lo,hi)=>{ const a=rand(0,TAU), d=rand(lo,hi), p=P(); return [p.x+cos(a)*d,p.y+sin(a)*d]; };
const ahead=s=>{ const p=P(), m=p.moving&&p.dashT<=0?pStat().speed*s:0; return [p.x+cos(p.moveAng||0)*m,p.y+sin(p.moveAng||0)*m]; };
const PAT=[
 L=>{ const q=[]; for(let w=0;w<3+(L>3?1:0);w++)q.push([w*1.15,()=>{ const [x,y]=ahead(.45); circ(x,y,88,1.25,"steam",9); for(let i=0;i<2+L*.6;i++){ const [a,b]=around(150,400); circ(a,b,80,1.25,"steam",9); } }]); return q; },
 L=>{ const a=rand(0,TAU), q=[]; for(let w=0;w<(L>3?3:2);w++)q.push([w*2.5,()=>{ const p=P(), b=a+w*Math.PI/2, gap=L>4?165:190; for(let i=-3;i<=3;i++){ const o=(i+.5)*gap; lane(p.x-sin(b)*o,p.y+cos(b)*o,b,13,1.35,1.5,"elec",10); } }]); return q; },
 L=>{ const q=[]; for(let i=0;i<9+L*3;i++)q.push([i*.3,()=>{ const [x,y]=i%4===0?ahead(.3):around(60,420); circ(x,y,60,1.05,"acid",9,{pool:3.6}); }]); return q; },
 L=>{ const a=rand(0,TAU); const q=[[0,()=>add({shape:"wind",x:0,y:0,a,force:66+L*6,warn:1.1,ttl:6})]]; for(let i=0;i<5+L*1.5;i++)q.push([1.2+i*.6*6/(5+L),()=>{ const p=P(); const s=rand(40,150), o=i%3===0?0:rand(-210,210); circ(p.x+cos(a)*s-sin(a)*o,p.y+sin(a)*s+cos(a)*o,62,1.1,"ice",9); }]); return q; },
 L=>{ const q=[]; for(let w=0;w<(L>2?2:1);w++)q.push([w*4.2,()=>{ const p=P(), x=p.x, y=p.y, gap=rand(0,TAU), n=15; for(let i=1;i<n-1;i++){ const a=gap+i*TAU/n; circ(x+cos(a)*215,y+sin(a)*215,50,1,"acid",8,{pool:3.6}); } circ(x,y,196,L>4?2.7:3.1,"spore",13); }]); return q; },
 L=>{ const q=[], a=rand(0,TAU); for(let i=0;i<5+L*1.4;i++)q.push([i*.62,()=>{ const p=P(), b=a+(i%2)*Math.PI/2+(i%4>1?Math.PI:0), o=i%3===0?0:rand(-230,230); lane(p.x-sin(b)*o,p.y+cos(b)*o,b,34,1.05,2.5,"saw",13,{v:660}); }]); return q; },
 L=>{ const q=[]; for(let i=0;i<5+L*1.3;i++)q.push([i*.48,()=>{ const big=i%5===4, [x,y]=big||i%3===0?ahead(.4):around(70,400); circ(x,y,big?122:78,big?1.7:1.35,"lava",10,{pool:big?3.6:i%2?2.4:0}); }]); return q; },
 L=>[[0,()=>{ const p=P(); let [x,y]=around(230,300); const r=Math.hypot(x,y); if(r>ARENA_R-260){ x*=(ARENA_R-260)/r; y*=(ARENA_R-260)/r; } const a=rand(0,TAU), v=L>2?26+L*5:0; add({shape:"safe",x,y,r:205-L*6,warn:2.6,ttl:5.5,vx:cos(a)*v,vy:sin(a)*v,dmg:power(8)}); }]],
 L=>{ const q=[]; for(let i=0;i<9+L*2;i++)q.push([i*.38,()=>{ const [x,y]=i%4===3?ahead(.55):[P().x,P().y]; circ(x,y,68,.82,"bolt",12); }]); return q; },
 L=>[[0,()=>{ const [x,y]=around(120,170), va=(Math.random()<.5?1:-1)*(.52+L*.035); add({shape:"spin",x,y,a:Math.atan2(P().y-y,P().x-x)+Math.sign(va)*1.1,arms:L>3?3:2,len:900,w:15,va,warn:1.5,ttl:6,dmg:power(12)}); }]],
 L=>{ const q=[[0,()=>{ const a=rand(0,TAU), p=P(); for(const s of L>3?[0,2.1,4.2]:[0,Math.PI])add({shape:"vortex",x:p.x+cos(a+s)*250,y:p.y+sin(a+s)*250,r:430,core:58,force:92+L*5,warn:1.2,ttl:5.5,dmg:power(13)}); }]]; for(let i=0;i<5+L;i++)q.push([1.6+i*.6,()=>{ const [x,y]=i%2?around(50,260):ahead(.3); circ(x,y,66,1.05,"rift",12); }]); return q; },
 L=>{ const b=L%2?0:Math.PI/4, q=[]; for(let w=0;w<2;w++)q.push([w*1.9,()=>{ const p=P(), a=b+w*Math.PI/2; for(let i=-3;i<=3;i++){ const o=(i+.5)*184; lane(p.x-sin(a)*o,p.y+cos(a)*o,a,15,1.25,.5,"light",13); } }]);
   const others=[1,3,5,6,8,9], k=others[(L+(G.depth||0))%others.length]; for(const [t,f] of PAT[k](Math.max(1,L-1)))q.push([4+t,f]); return q; },
];
function start(i,L,quiet){ const I=INFO[i]; G.pat={i,t:0,q:PAT[i](L).sort((a,b)=>a[0]-b[0]),n:0}; if(quiet)return;
 if(!G.patSeen[i]){ G.patSeen[i]=1; banner(I.pat+"!",I.tip); } else toast(I.pat+"! "+I.tip); AudioSys.play("warn"); }
/* called every frame from update() */
function tick(dt){
 updateHaz(dt);
 const links=G.enemies; for(const e of links)if(e.type==="volt"&&!e.dead&&e.mate&&!e.mate.dead&&e.lead)wire(e);
 if(G.tut||G.over)return;
 const bossOn=G.boss&&!G.boss.dead;
 if(G.pat){ const a=G.pat; a.t+=dt; while(a.n<a.q.length&&a.q[a.n][0]<=a.t)a.q[a.n++][1](); if(a.n>=a.q.length){ G.pat=null; if(G.patNext!=null){ const k=G.patNext; G.patNext=null; G.patWait=[k,2.4]; } } }
 if(G.patWait){ G.patWait[1]-=dt; if(G.patWait[1]<=0){ const k=G.patWait[0]; G.patWait=null; if(!bossOn)start(k,2); } }
 const base=Math.floor(G.time/300)*300, s=G.time-base; let idx=0; while(idx<WHEN.length&&s>=WHEN[idx])idx++;
 const key=base+idx; if(key===G.patKey)return; const first=G.patKey==null; G.patKey=key; if(!idx||first||bossOn||G.clearTimer>0||G.travelT>0||G.bossSpawned)return;
 if(G.stage===0&&idx%2===0&&idx<6)return; // the first chapter is calmer: every other one
 start(G.stage,idx); if(G.stage>=5&&idx>=6&&G.stage<11)G.patNext=G.stage-1-(idx%3); // the last one is followed by a pattern of an earlier chapter
}
/* boss fights draw a line where a shot will fly */
function clear(){ G.haz=[]; G.pat=null; G.patNext=null; G.patWait=null; }

/* ================= chapter monsters ================= */
/* every chapter has the same few monsters from beginning to end: [kind, weight, minute it joins].
   Four ordinary kinds + the one of the chapter (INFO.sig), so a fight stays easy to read in late chapters too */
const ROSTER=[
 [["slime",10,0],["bat",5,.5],["drone",3,1.2],["brute",1.2,2.5]],
 [["slime",9,0],["bat",6,.3],["drone",6,.8],["bee",4,1.6]],
 [["slime",9,0],["bat",6,.25],["splitter",6,.7],["spitter",4,1.5]],
 [["slime",8,0],["bat",6,.25],["ghost",7,.6],["brute",1.8,1.8]],
 [["slime",8,0],["shroom",7,.4],["bee",5,.9],["spider",5,1.6]],
 [["slime",8,0],["drone",6,.4],["spider",6,.9],["runner",5,1.7]],
 [["bat",9,0],["splitter",8,.4],["runner",6,1],["brute",2.2,1.7]],
 [["slime",9,0],["splitter",7,.4],["spitter",6,.9],["shroom",7,1.5]],
 [["bat",10,0],["bee",6,.4],["ghost",8,.8],["runner",6,1.6]],
 [["ghost",10,0],["drone",7,.4],["spider",7,1],["splitter",7,1.6]],
 [["bat",9,0],["ghost",8,.4],["shroom",8,1],["brute",2.6,1.7]],
 [["bat",9,0],["splitter",9,.4],["drone",7,.9],["brute",3,1.6]],
];
function pickType(m){ const own=INFO[G.stage].sig; if(own&&m>.35&&Math.random()<.085+Math.min(.05,m*.012)&&alive(own)<MAX[own])return own;
 const R=ROSTER[G.stage]; let tot=0; for(const q of R)if(m>=q[2])tot+=q[1]; let r=Math.random()*tot; for(const q of R)if(m>=q[2]&&(r-=q[1])<=0)return q[0]; return R[0][0]; }
/* the n-th small monster of this chapter: walls and herds are made of them */
const small=n=>ROSTER[G.stage].filter(q=>q[0]!=="brute")[n][0];
function born(e,x,y){ // monsters that need more than one body or a special start
 if(e.type==="volt"&&!e.mate){ const m=spawnEnemy("volt",x+70,y+70,{mate:e}); e.mate=m; m.mate=e; e.lead=true; e.va=Math.atan2(G.player.y-y,G.player.x-x); }
 if(e.type==="worm"){ e.fade=true; e.state=0; e.stateT=rand(2.5,4); } }

const AI={
 /* two bulbs side by side sweep forward with a live wire between them */
 volt(e,dt,ang,d,sp){ const m=e.mate; if(!m||m.dead){ e.mate=null; go(ang,sp*1.25); return; }
   const L=e.lead?e:m, mx=(e.x+m.x)/2, my=(e.y+m.y)/2, p=G.player; if(e.lead)e.va=turn(e.va,Math.atan2(p.y-my,p.x-mx),.95*dt);
   const s=e.lead?1:-1, tx=mx+cos(L.va)*46-sin(L.va)*98*s-e.x, ty=my+sin(L.va)*46+cos(L.va)*98*s-e.y, q=Math.hypot(tx,ty)||1, v=sp*Math.min(1.9,.5+q/60); MV.x=tx/q*v; MV.y=ty/q*v; },
 snail(e,dt,ang,d,sp){ go(ang,sp); e.shootCd-=dt; if(e.shootCd<=0&&d<620){ e.shootCd=.95; foeZone({r:e.elite?44:30,delay:.25,ttl:3.4,poison:true,trail:true,dmg:e.dmg*.6},e.x,e.y+e.r*.5); } },
 icer(e,dt,ang,d,sp){ go(ang,sp); },
 /* every beat whips up the monsters around it */
 drummer(e,dt,ang,d,sp){ if(e.state===1){ e.stateT-=dt; if(e.stateT<=0){ e.state=0; e.stateT=3.4; AudioSys.play("launch"); G.novas.push({x:e.x,y:e.y,r:20,maxR:230,dmg:0,freeze:0,id:0,hit:new Set(),visualOnly:true,color:"#ff5470"}); for(const o of GRID.around(e.x,e.y,240))if(!o.dead&&!o.boss&&!o.ring&&!o.march&&o.type!=="drummer"&&Math.hypot(o.x-e.x,o.y-e.y)<240)o.rush=1.5; } return; }
   e.stateT-=dt; if(d>300)go(ang,sp); else if(d<210)go(ang+Math.PI,sp*.8); else go(ang+Math.PI/2*(e.seed%2<1?1:-1),sp*.6); if(e.stateT<=0&&d<560&&e.freezeT<=0){ e.state=1; e.stateT=e.stateMax=.5; } },
 toybox(e,dt,ang,d,sp){ if(e.state===1){ e.stateT-=dt; if(e.stateT<=0){ e.state=0; e.stateT=rand(3.2,4.2); AudioSys.play("launch"); const n=e.elite?5:2; for(let i=0;i<n&&alive("cog")<MAX.cog;i++){ const c=spawnEnemy("cog",e.x,e.y); c.va=ang+(i-(n-1)/2)*.42; c.stateT=3; } } return; }
   go(ang,sp); e.stateT-=dt; if(e.stateT<=0&&d<520&&e.freezeT<=0){ e.state=1; e.stateT=e.stateMax=.65; } },
 cog(e,dt,ang,d,sp){ if(e.va===99)e.va=ang; go(e.va,sp); e.stateT-=dt; if(e.stateT<=0){ e.dead=true; burst(e.x,e.y,6,"#d8a83a",160,3); } },
 /* digs (cannot be hit), comes up under the hero, stays up for a while */
 worm(e,dt,ang,d,sp){ e.stateT-=dt;
   if(e.state===0){ if(d>14)go(ang,sp); if((d<40||e.stateT<=0&&d<300)){ e.state=1; e.stateT=e.stateMax=.85; circ(e.x,e.y,78,.85,"lava",0,{dmg:e.dmg*1.1,owner:e}); } }
   else if(e.state===1){ if(e.stateT<=0){ e.state=2; e.fade=false; e.stateT=3.6; } }
   else if(e.stateT<=0&&e.freezeT<=0){ e.state=0; e.fade=true; e.stateT=rand(1.4,2.4); burst(e.x,e.y,8,"#74503c",180,4); } },
 mortar(e,dt,ang,d,sp){ if(e.state===1){ e.stateT-=dt; if(e.stateT<=0){ e.state=0; e.shootCd=rand(3.6,4.8); AudioSys.play("launch"); const [x,y]=ahead(.5); circ(x,y,72,1.2,"mortar",0,{dmg:e.dmg*1.15,pool:3,sx:e.x-14,sy:e.y-40}); } return; }
   if(d>400)go(ang,sp); else if(d<270)go(ang+Math.PI,sp*.8); e.shootCd-=dt; if(e.shootCd<=0&&d<560&&e.freezeT<=0){ if(mayShoot(e)){ e.state=1; e.stateT=e.stateMax=.5; } else e.shootCd=.5; } },
 cloud(e,dt,ang,d,sp){ e.stateT-=dt;
   if(e.state===1){ if(e.stateT<=0){ e.state=2; e.stateT=1.5; e.va=rand(0,TAU); } }
   else if(e.state===2){ go(e.va,sp*.8); if(e.stateT<=0)e.state=0; }
   else { const p=G.player, tx=p.x-e.x, ty=p.y-30-e.y; go(Math.atan2(ty,tx),Math.min(sp,Math.hypot(tx,ty)*4)); if(d<52&&e.freezeT<=0){ e.state=1; e.stateT=e.stateMax=.85; circ(e.x,e.y+22,70,.85,"bolt",0,{dmg:e.dmg*1.2,owner:e}); } } },
 /* vanishes, shows up on the other side and shoots */
 mirror(e,dt,ang,d,sp){ e.stateT-=dt;
   if(e.state===1){ if(e.stateT<=0){ e.state=0; e.stateT=rand(2.4,3.6); for(let i=-1;i<=1;i++)G.eprojs.push({x:e.x,y:e.y,vx:cos(ang+i*.3)*270,vy:sin(ang+i*.3)*270,r:8,dmg:e.dmg,t:0,ttl:2.4,kind:"shard"}); AudioSys.play("shoot"); } return; }
   if(e.fade){ if(e.stateT<=0){ const p=G.player, a=ang+rand(-.7,.7); let x=p.x+cos(a)*250, y=p.y+sin(a)*250; const r=Math.hypot(x,y); if(r>ARENA_R-40){ x*=(ARENA_R-40)/r; y*=(ARENA_R-40)/r; } e.x=x; e.y=y; e.fade=false; burst(x,y,10,"#c6ecf5",200,4); if(mayShoot(e)){ e.state=1; e.stateT=e.stateMax=.75; } else e.stateT=rand(1.2,2); } return; }
   go(ang,sp*.7); if(e.stateT<=0&&d<520&&e.freezeT<=0){ e.fade=true; e.stateT=.45; burst(e.x,e.y,10,"#c6ecf5",200,4); } },
 bones(e,dt,ang,d,sp){ if(e.state===3){ e.stateT-=dt; if(e.stateT<=0){ e.state=0; e.fade=false; burst(e.x,e.y,10,"#ff5fa2",220,4); } return; } go(ang,sp); },
 sentinel(e,dt,ang,d,sp){ e.stateT-=dt; if(e.state===1){ if(e.stateT<=0){ e.state=0; e.stateT=rand(3.4,4.4); } return; }
   go(ang,sp); if(e.stateT<=0&&d<480&&e.freezeT<=0){ e.state=1; e.stateT=e.stateMax=1.45; for(const a of [ang,ang+Math.PI/2])lane(e.x,e.y,a,17,1.1,.4,"light",0,{len:560,dmg:e.dmg*1.1,owner:e}); } },
};
/* the live wire between two bulbs */
function wire(e){ const m=e.mate, p=G.player, dx=m.x-e.x, dy=m.y-e.y, L=dx*dx+dy*dy; if(L>340*340||L<400)return; const k=clamp(((p.x-e.x)*dx+(p.y-e.y)*dy)/L,0,1); if(Math.hypot(p.x-e.x-dx*k,p.y-e.y-dy*k)<13+p.r*.4)hurtPlayer(e.dmg*.9,Math.atan2(p.y-e.y-dy*k,p.x-e.x-dx*k)); }
/* last words; true = it is not dead after all */
function dying(e){
 if(e.type==="bones"&&!e.revived&&!e.elite){ e.revived=true; e.fade=true; e.state=3; e.stateT=2.3; e.maxhp*=.6; e.hp=e.maxhp; e.speed*=1.35; e.burnT=0; e.freezeT=0; e.kbX=e.kbY=0; burst(e.x,e.y,10,"#d8d0e0",220,4); return true; }
 if(e.type==="icer"){ let n=0; for(const h of G.haz)if(h.style==="rays")n++; if(n<3)add({shape:"circ",style:"rays",x:e.x,y:e.y,r:0,a:rand(0,1),warn:.75,dmg:e.dmg*.75}); }
 return false; }

/* ================= drawing ================= */
const RED="rgba(255,60,90,";
function under(c,t){
 for(const h of G.haz){ if(h.t>1e8)continue; const k=clamp(h.t/h.warn,0,1), wait=h.t<h.warn;
   if(h.shape==="circ"){ if(!wait||!onScreen(h.x,h.y,h.r+150))continue;
     if(h.style==="rays"){ c.strokeStyle=RED+(.35+.5*k)+")"; c.lineWidth=5; for(let i=0;i<6;i++){ const a=h.a+i*TAU/6; c.beginPath(); c.moveTo(h.x+cos(a)*14,h.y+sin(a)*14); c.lineTo(h.x+cos(a)*(20+130*k),h.y+sin(a)*(20+130*k)); c.stroke(); } blitPx(c,PX.mon("icer").move[0],h.x+rand(-2,2),h.y+20,false,.5); continue; }
     if(h.owner&&h.owner.boss){ c.fillStyle=RED+(k>.72&&sin(t*40)>0?".34)":".1)"); c.beginPath(); c.arc(h.x,h.y,h.r,0,7); c.fill(); }
     c.fillStyle=RED+".13)"; c.beginPath(); c.arc(h.x,h.y,h.r,0,7); c.fill(); c.fillStyle=RED+".3)"; c.beginPath(); c.arc(h.x,h.y,Math.max(3,h.r*k),0,7); c.fill(); c.strokeStyle="rgba(255,84,112,.9)"; c.lineWidth=3; c.beginPath(); c.arc(h.x,h.y,h.r,0,7); c.stroke(); }
   else if(h.style==="hint"){ if(wait){ c.save(); c.translate(h.x,h.y); c.rotate(h.a); c.fillStyle=RED+(.25+.5*k)+")"; c.fillRect(-h.len,-h.w*(.4+.6*k),h.len*2*Math.min(1,k*2.5),h.w*2*(.4+.6*k)); c.restore(); } }
   else if(h.shape==="lane"){ const f=wait?1:Math.max(0,1-(h.t-h.warn)/h.ttl); c.save(); c.translate(h.x,h.y); c.rotate(h.a); c.fillStyle=RED+(.16*f+.04)+")"; c.fillRect(-h.len,-h.w,h.len*2,h.w*2);
     if(wait){ c.fillStyle=RED+".24)"; if(h.style==="saw")c.fillRect(-h.len,-h.w,h.len*2*k,h.w*2); else c.fillRect(-h.len,-h.w*k,h.len*2,h.w*2*k); }
     if(h.style==="saw"){ c.fillStyle="rgba(255,150,165,.75)"; for(let j=0;j<8;j++){ const x=-h.len+((j*205+h.t*420)%(h.len*2)); c.beginPath(); c.moveTo(x,-10); c.lineTo(x+40,0); c.lineTo(x,10); c.closePath(); c.fill(); } } c.restore(); }
   else if(h.shape==="spin"){ if(!wait)continue; c.save(); c.translate(h.x,h.y); for(let i=0;i<h.arms;i++){ c.save(); c.rotate(h.a+i*TAU/h.arms); c.fillStyle=RED+(.12+.22*k)+")"; c.fillRect(0,-h.w,h.len,h.w*2); c.restore(); }
     c.strokeStyle="rgba(255,150,165,.85)"; c.lineWidth=6; const d=Math.sign(h.va); for(let i=0;i<2;i++){ const a=t*3*d+i*Math.PI; c.beginPath(); c.arc(0,0,64,a,a+1.7*d,d<0); c.stroke(); } c.restore(); }
   else if(h.shape==="safe"){ const f=wait?k:Math.min(1,(h.ttl+h.warn-h.t)/.5); // poison everywhere but here
     c.strokeStyle=h.boom?RED+(wait?.12+.2*f:.75)+")":"rgba(176,36,150,"+(.13+.2*f*(wait?.5:1))+")"; c.lineWidth=1500; c.beginPath(); c.arc(h.x,h.y,h.r+750,0,7); c.stroke();
     c.strokeStyle="rgba(120,255,170,.9)"; c.lineWidth=5; c.setLineDash([22,12]); c.lineDashOffset=-t*40; c.beginPath(); c.arc(h.x,h.y,h.r,0,7); c.stroke(); c.setLineDash([]);
     const p=G.player, a=Math.atan2(h.y-p.y,h.x-p.x); if(Math.hypot(h.x-p.x,h.y-p.y)>h.r-10){ c.save(); c.translate(p.x+cos(a)*72,p.y+sin(a)*72); c.rotate(a); c.fillStyle="rgba(120,255,170,.95)"; const j=sin(t*9)*6; c.beginPath(); c.moveTo(j,-15); c.lineTo(34+j,0); c.lineTo(j,15); c.closePath(); c.fill(); c.restore(); } }
   else if(h.shape==="vortex"){ const f=wait?k*.6:Math.min(1,(h.ttl+h.warn-h.t)/.5); drawGlow(c,"#5a1040",h.x,h.y,h.core*2.4,.8*f); c.lineWidth=7; c.lineCap="butt"; for(let i=0;i<9;i++){ const r=h.core+((i*47-t*150)%420+420)%420, a=i*2.4+t*2.2; c.strokeStyle=RED+(f*.5*(1-(r-h.core)/430))+")"; c.beginPath(); c.arc(h.x,h.y,r,a,a+1.5); c.stroke(); } c.fillStyle=RED+(.35*f)+")"; c.beginPath(); c.arc(h.x,h.y,h.core,0,7); c.fill(); c.fillStyle="rgba(28,8,26,"+(.85*f)+")"; c.beginPath(); c.arc(h.x,h.y,h.core*.62,0,7); c.fill(); }
 }
 for(const e of G.enemies)if(e.type==="volt"&&e.lead&&!e.dead&&e.mate&&!e.mate.dead){ c.strokeStyle=RED+".28)"; c.lineWidth=20; c.beginPath(); c.moveTo(e.x,e.y+6); c.lineTo(e.mate.x,e.mate.y+6); c.stroke(); }
}
function zig(c,x0,y0,x1,y1,amp,seg,w){ const n=Math.max(2,Math.ceil(Math.hypot(x1-x0,y1-y0)/seg)), a=Math.atan2(y1-y0,x1-x0)+Math.PI/2, pts=[[x0,y0]]; for(let i=1;i<n;i++){ const o=rand(-amp,amp); pts.push([lerp(x0,x1,i/n)+cos(a)*o,lerp(y0,y1,i/n)+sin(a)*o]); } pts.push([x1,y1]);
 for(const [col,k] of [["rgba(255,60,110,.6)",2.6],["#ffe0ea",1]]){ c.strokeStyle=col; c.lineWidth=w*k; c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]); c.stroke(); } }
let SAW=null;
function sawSprite(i){ if(!SAW)SAW=[0,1,2,3].map(f=>{ const s=new PX.Spr(27,27), M=PX.R.metal; for(let k=0;k<12;k++){ const a=f*TAU/48+k*TAU/12; s.poly([[13.5+cos(a)*9,13.5+sin(a)*9],[13.5+cos(a+.16)*13,13.5+sin(a+.16)*13],[13.5+cos(a+.5)*9,13.5+sin(a+.5)*9]],k%2?M[5]:M[4]); } s.ball(13,13,9.6,9.6,M.slice(2),{bias:.25}); s.oval(13,13,4,4,"#8f2238"); s.oval(13,13,2,2,"#ff5470"); return PX.toCanvas(s.outline()); }); return SAW[i&3]; }
function over(c,t){
 for(const h of G.haz){ if(h.t>1e8)continue; const wait=h.t<h.warn, q=clamp((h.t-h.warn)/h.ttl,0,1), a=1-q;
   if(h.shape==="circ"){ if(!onScreen(h.x,h.y,h.r+320))continue;
     if(wait){ const k=h.t/h.warn;
       if(h.style==="mortar"&&h.sx!=null){ const x=lerp(h.sx,h.x,k), y=lerp(h.sy,h.y,k)-sin(k*Math.PI)*190; c.fillStyle="#1c1626"; c.beginPath(); c.arc(x,y,14,0,7); c.fill(); c.fillStyle="#c44ad0"; c.beginPath(); c.arc(x,y,10,0,7); c.fill(); c.fillStyle="#ffd0f4"; c.fillRect(x-6,y-6,4,4); }
       else if(k>.55&&(h.style==="lava"||h.style==="ice"||h.style==="acid"||h.style==="mortar")&&(!h.owner||h.fall)){ const u=(k-.55)/.45, y=h.y-420*(1-u), x=h.x-(h.style==="lava"?120*(1-u):0), r=h.style==="lava"?h.r*.3:10; drawGlow(c,h.style==="lava"?"#ff7a2f":h.style==="ice"?"#9fd8f4":"#e66ae0",x,y,r*2.2,.7);
         if(h.style==="ice"){ c.fillStyle="#eefaff"; c.beginPath(); c.moveTo(x-11,y-40); c.lineTo(x+11,y-40); c.lineTo(x,y); c.closePath(); c.fill(); c.fillStyle="#8fcbe0"; c.fillRect(x,y-38,6,14); }
         else { c.fillStyle=h.style==="lava"?"#4a1c1c":"#c44ad0"; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); if(h.style==="lava"){ c.fillStyle="#ffb03a"; c.fillRect(x-r*.5,y-r*.3,r*.5,5); c.fillRect(x,y+r*.2,r*.5,5); } } }
       continue; }
     c.save(); c.globalAlpha=a;
     if(h.style==="bolt")zig(c,h.x+rand(-30,30),h.y-460,h.x,h.y,26,52,6);
     if(h.style==="steam"){ for(let i=0;i<7;i++){ const x=h.x+((i*37)%100-50)/50*h.r*.6, y=h.y-q*170-(i*53%60); c.fillStyle=i%2?"#ffe0b0":"#ff9a6a"; const z=16*(1-q*.5); c.fillRect(x-z/2,y-z/2,z,z); } }
     drawGlow(c,h.style==="bolt"?"#ffd0f0":h.style==="ice"?"#bfe8ff":"#ff7a5a",h.x,h.y,h.r*1.5,.9*a); c.restore(); }
   else if(h.shape==="lane"){ if(wait)continue; c.save(); c.translate(h.x,h.y); c.rotate(h.a);
     if(h.style==="elec"){ c.globalAlpha=Math.min(1,a*3); zig(c,-h.len,0,h.len,0,12,62,4); }
     else if(h.style==="light"){ c.globalAlpha=Math.min(1,a*1.6); c.fillStyle="rgba(255,70,120,.75)"; c.fillRect(-h.len,-h.w,h.len*2,h.w*2); c.fillStyle="#ffe6ee"; c.fillRect(-h.len,-h.w*.5,h.len*2,h.w); }
     c.restore();
     if(h.style==="saw"){ const s=sawAt(h), x=h.x+cos(h.a)*s, y=h.y+sin(h.a)*s; if(onScreen(x,y,60)){ const f=sawSprite(Math.floor(t*26)); drawGlow(c,"#ff5470",x,y,64,.55); blitPx(c,f,x,y+f.height*1.5,false); if(Math.random()<.6)G.particles.push({x,y:y+20,vx:-cos(h.a)*rand(60,200),vy:rand(-160,-40),t:0,ttl:.3,color:"#ffd27a",size:4,grav:400}); } } }
   else if(h.shape==="spin"){ if(wait)continue; const g=Math.min(1,(h.t-h.warn)/.2,(h.warn+h.ttl-h.t)/.3); c.save(); c.translate(h.x,h.y); for(let i=0;i<h.arms;i++){ c.save(); c.rotate(h.a+i*TAU/h.arms); c.globalAlpha=g; c.fillStyle="rgba(255,70,120,.6)"; c.fillRect(0,-h.w*1.15*g,h.len,h.w*2.3*g); c.fillStyle="#ffe6ee"; c.fillRect(0,-h.w*.5*g,h.len,h.w*g); c.restore(); } c.restore(); drawGlow(c,"#ff9ec4",h.x,h.y,90,g); c.fillStyle="#ffffff"; c.beginPath(); c.arc(h.x,h.y,18*g,0,7); c.fill(); }
   else if(h.shape==="wind"){ const g=wait?h.t/h.warn*.5:Math.min(1,(h.warn+h.ttl-h.t)/.6), p=G.cam, n=quality.lite?22:40, C=cos(h.a), S=sin(h.a); for(let i=0;i<n;i++){ const u=((i*173+t*(620+i%5*90))%1500)-750, v=(i*97%1000)-500; const x=G.player.x+C*u-S*v, y=G.player.y+S*u+C*v; c.strokeStyle=i%6?"rgba(238,250,255,"+(.55*g)+")":"rgba(255,130,160,"+(.8*g)+")"; c.lineWidth=i%6?3:5; c.beginPath(); c.moveTo(x,y); c.lineTo(x-C*(34+i%4*14),y-S*(34+i%4*14)); c.stroke(); } }
 }
 for(const e of G.enemies)if(e.type==="volt"&&e.lead&&!e.dead&&e.mate&&!e.mate.dead&&onScreen((e.x+e.mate.x)/2,(e.y+e.mate.y)/2,200))zig(c,e.x,e.y-8,e.mate.x,e.mate.y-8,11,30,3);
}
window.Stage={INFO,ROSTER,small,circ,lane,add,ahead,AI,MV,tick,clear,pickType,born,dying,under,over,inside,start};
})();
