/* SD 서바이버 · 보스전 (v2.4)
   - 보스가 나오면 졸개는 모두 사라지고 1대1 대결이 돼요 (중간보스만 남아요)
   - 보스는 정해진 순서로 공격해요. 공격 이름이나 피하는 법은 화면에 쓰지 않아요: 바닥의 빨간 자리와 보스의 몸짓으로만 알려요
   - 체력 2/3, 1/3에서 필살기를 써요. 필살기가 끝나면 지쳐서 잠깐 피해를 1.5배로 받아요
   - 공격 하나하나가 아주 아파요: 피해 = 기준 체력 × BK × 난이도 (damage)
   바닥 예고와 판정은 px/stage.js의 위험 구역(G.haz)을 같이 써요. 예고 없이 맞는 공격은 없어요 */
(function(){
"use strict";
const TAU=Math.PI*2, cos=Math.cos, sin=Math.sin, P=()=>G.player, di=()=>Math.max(0,DIFFS.indexOf(G.diff));
/* ================= how much it hurts (tune here) ================= */
const BK={L:.17,M:.3,H:.46,X:.62};          // 탄막 · 중간 · 강공격 · 필살기 (기준 체력에 곱해요)
const DM=[.6,1,1.3,1.6], REF=[110,170,260,360]; // 난이도 배율 · 난이도마다 보통 가진 체력
const SLOW=[1.2,1,.93,.87];                 // 예고 시간: 쉬움일수록 길어요
const REST=[1.5,1.15,.8], TIRED=[2.4,3.4];  // 공격 사이 쉬는 시간(단계별) · 지친 시간 [한 바퀴 뒤, 필살기 뒤]
const GATE=[.66,.33], RAGE_AT=100;          // 필살기를 쓰는 체력 · 이 시간(초)이 지나면 점점 사나워져요
const raging=b=>Math.max(0,b.f.age-RAGE_AT);
/* half of it follows the hero's own health, half does not: health gear helps, but never makes a boss harmless */
function damage(k){ const p=P(), b=G.boss, late=G.mode==="endless"?1+G.depth*.06:.86+G.stage*.02;
 return Math.min(p.maxhp*.92,(p.maxhp+REF[di()])/2*k*DM[di()]*late*(b&&b.f?1+raging(b)*.01:1)); }

/* ================= building blocks: c = the attack being planned ================= */
function plan(b,L){ const q=[]; const c={b,L,q,end:0,W:SLOW[di()]*[1,.93,.86][L]*(raging(b)?.88:1), at(t,f,hold){ q.push([t,f]); c.end=Math.max(c.end,t+(hold||0)); }}; return c; }
const inside=(x,y,m)=>{ const r=Math.hypot(x,y), R=ARENA_R-(m||90); return r>R?[x*R/r,y*R/r]:[x,y]; };
const aim=b=>Math.atan2(P().y-b.y,P().x-b.x);
const near=(lo,hi)=>{ const a=rand(0,TAU), d=rand(lo,hi); return inside(P().x+cos(a)*d,P().y+sin(a)*d,60); };
const circ=(b,x,y,r,warn,style,bk,o)=>Stage.circ(x,y,r,warn,style,7,Object.assign({owner:b,bk,fall:true},o));
const lane=(b,x,y,a,w,warn,ttl,style,bk,o)=>Stage.lane(x,y,a,w,warn,ttl,style,0,Object.assign({owner:b,bk},o));
const shot=(b,a,v,o)=>{ G.eprojs.push(Object.assign({x:b.x,y:b.y,vx:cos(a)*v,vy:sin(a)*v,r:11,dmg:0,bk:BK.L,t:0,ttl:3.6,kind:"shard"},o)); };
/* a thin line that only shows where a shot will fly */
const hint=(b,x,y,a,len,warn)=>Stage.lane(x+cos(a)*len/2,y+sin(a)*len/2,a,5,warn,.01,"hint",0,{len:len/2,owner:b,ghost:true});
function glide(b,x,y,d,air){ const [tx,ty]=inside(x,y); b.f.tw={x0:b.x,y0:b.y,x1:tx,y1:ty,t:0,d,air:air||0}; }
function ring(c,x,y,o){ o=o||{}; const s=Math.random()<.5?-1:1; G.shockwaves.push({x,y,r:46,maxR:o.max||640,speed:o.v||270,dmg:0,bk:BK.M,hit:false,gap:Math.atan2(P().y-y,P().x-x)+s*rand(.4,.62),gn:o.n||2,gw:o.gw||.36}); shake(8); AudioSys.play("explode"); }

/* rush along a red lane */
const dash=(c,t,o)=>{ o=o||{}; const b=c.b, W=(o.warn||1)*c.W, len=o.len||760; let a=0;
 c.at(t,()=>{ a=aim(b)+(o.off||0); b.face=cos(a)>0?1:-1; lane(b,b.x+cos(a)*len/2,b.y+sin(a)*len/2,a,b.r*.95,W,.26,"dash",BK.H,{len:len/2}); });
 c.at(t+W,()=>{ glide(b,b.x+cos(a)*(len-b.r),b.y+sin(a)*(len-b.r),.26); AudioSys.play("dash"); shake(9); if(o.pool)for(let i=1;i<6;i++)foeZone({r:52,delay:.1,ttl:o.pool,poison:true,lava:o.lava,dmg:7*scaleMul().dmg*.6},b.x+cos(a)*i*145,b.y+sin(a)*i*145); },.4); };
/* jump high, land on the red circle */
const leap=(c,t,o)=>{ o=o||{}; const b=c.b, W=(o.warn||1.15)*c.W; let x=0,y=0;
 c.at(t,()=>{ [x,y]=Stage.ahead(o.lead||.15); [x,y]=inside(x,y); circ(b,x,y,o.r||165,W,"slam",BK.H,{pool:o.pool||0,fall:false}); glide(b,x,y,W,260); AudioSys.play("launch"); });
 c.at(t+W,()=>{ shake(16); G.flash=Math.max(G.flash,.18); burst(x,y+20,34,G.st.accent,420,6); if(o.ring)ring(c,x,y,o.ring); },o.ring?1.5:.2); };
/* aimed volley; the thin red lines show the way of every shot */
const fan=(c,t,o)=>{ const b=c.b, W=(o.warn||.7)*c.W, n=o.n, A=[];
 c.at(t,()=>{ const a=aim(b)+(o.off||0); for(let i=0;i<n;i++){ A[i]=a-o.spread/2+o.spread*i/(n-1); hint(b,b.x,b.y,A[i],760,W); } });
 c.at(t+W,()=>{ for(const a of A)shot(b,a,o.v||360); AudioSys.play("shoot"); },.35); };
const radial=(c,t,n,v,off)=>{ const b=c.b, W=.75*c.W; let a0=0; c.at(t,()=>{ a0=off==null?rand(0,TAU):off; for(let i=0;i<n;i++)hint(b,b.x,b.y,a0+i*TAU/n,420,W); }); c.at(t+W,()=>{ for(let i=0;i<n;i++)shot(b,a0+i*TAU/n,v||215); AudioSys.play("explode"); },.4); };
const spiral=(c,t,dur,arms,o)=>{ o=o||{}; const b=c.b, W=1*c.W, s=o.step||.17, d=Math.random()<.5?1:-1; let a0=0;
 c.at(t,()=>{ a0=aim(b)+.5; for(let k=0;k<arms;k++)hint(b,b.x,b.y,a0+k*TAU/arms,520,W); });
 for(let i=0;i*s<dur;i++)c.at(t+W+i*s,()=>{ for(let k=0;k<arms;k++)shot(b,a0+k*TAU/arms+d*i*(o.turn||.2),o.v||205); if(i%3===0)AudioSys.play("arc"); },.5); };
/* a line of shots sweeps over the field with one wide opening */
const wall=(c,t,a,o)=>{ o=o||{}; const b=c.b, W=1.05*c.W; let L=[]; c.at(t,()=>{ const p=P(), g=randi(-3,3); L=[]; const dir=a+(o.turnToHero?aim(b):0), px=p.x-cos(dir)*560, py=p.y-sin(dir)*560; for(let i=-9;i<=9;i++){ if(Math.abs(i-g)<2)continue; const x=px-sin(dir)*i*60,y=py+cos(dir)*i*60; L.push([x,y,dir]); hint(b,x,y,dir,1150,W); } });
 c.at(t+W,()=>{ for(const [x,y,d] of L)shot(b,d,o.v||400,{x,y,bk:BK.M,r:13,ttl:3}); AudioSys.play("launch"); },1.1); };
const spin=(c,t,o)=>{ const b=c.b, W=1.5*c.W; c.at(t,()=>{ const s=o.s||(Math.random()<.5?1:-1); Stage.add({shape:"spin",x:b.x,y:b.y-10,a:aim(b)-s*Math.PI/o.arms,arms:o.arms,len:950,w:o.w||17,va:s*o.v,warn:W,ttl:o.ttl,dmg:0,owner:b,bk:BK.H}); AudioSys.play("riser"); },W+o.ttl+.1); };
const grid=(c,t,a,o)=>{ o=o||{}; const b=c.b, W=(o.warn||1.25)*c.W, gap=o.gap||172; c.at(t,()=>{ const p=P(), m=(o.shift||0)*gap; for(let i=-4;i<=4;i++){ const s=(i+.5)*gap+m; lane(b,p.x-sin(a)*s,p.y+cos(a)*s,a,o.w||30,W,.32,o.style||"light",BK.H,{len:900}); } },W+.35); };
const star=(c,t,n,off,o)=>{ o=o||{}; const b=c.b, W=(o.warn||1.15)*c.W; c.at(t,()=>{ const a=off==null?aim(b):off; for(let i=0;i<n;i++)lane(b,b.x,b.y,a+i*Math.PI/n,o.w||24,W,.32,o.style||"light",BK.H,{len:950}); },W+.35); };
const rain=(c,t,n,every,o)=>{ const b=c.b, W=(o.warn||1.15)*c.W; for(let i=0;i<n;i++)c.at(t+i*every,()=>{ const hit=i%3===0, [x,y]=hit?Stage.ahead(.25):near(80,400); circ(b,x,y,o.r||80,W,o.style,o.bk||BK.M,{pool:o.pool?o.pool:0}); },W+.1); };
/* one after another under the feet: never stop running */
const chase=(c,t,n,every,o)=>{ o=o||{}; const b=c.b, W=.85*c.W; for(let i=0;i<n;i++)c.at(t+i*every,()=>{ circ(b,P().x,P().y,o.r||70,W,o.style||"bolt",BK.M); },W+.1); };
const line=(c,t,o)=>{ const b=c.b; for(let k=0;k<(o.n||1);k++){ let a=0,x=0,y=0; for(let i=0;i<8;i++)c.at(t+k*(o.gap||1.1)+i*.09,()=>{ if(!i){ a=aim(b)+(o.off||0)*(k%2?1:-1); x=b.x; y=b.y; } const [u,v]=[x+cos(a)*(110+i*105),y+sin(a)*(110+i*105)]; circ(b,u,v,72,.95*c.W,o.style||"steam",BK.H,{pool:o.pool&&i%2?o.pool:0,fall:false}); },1.1); } };
/* half of the field, then the other half */
const halves=(c,t,a,n)=>{ const b=c.b, W=1.55*c.W; let x=0,y=0,s=Math.random()<.5?1:-1; for(let i=0;i<n;i++)c.at(t+i*(W+.35),()=>{ if(i%2===0){ x=P().x; y=P().y; } const g=a+(i>1?Math.PI/2:0); s=-s; lane(b,x-sin(g)*440*s,y+cos(g)*440*s,g,440,W,.3,"light",BK.X,{len:950}); AudioSys.play("riser"); },W+.4); };
/* everything explodes except inside the green circle */
const safe=(c,t,o)=>{ o=o||{}; const b=c.b, W=(o.warn||2.7)*c.W; c.at(t,()=>{ const [x,y]=o.self?[b.x,b.y]:near(o.lo||210,o.hi||290); Stage.add({shape:"safe",x,y,r:o.r||140,warn:W,ttl:.32,dmg:0,owner:b,bk:BK.X,boom:true}); AudioSys.play("riser"); }); c.at(t+W,()=>{ shake(18); G.flash=Math.max(G.flash,.35); AudioSys.play("bigexplode"); },.5); };
const out=(c,t,o)=>{ o=o||{}; const b=c.b, W=(o.warn||1.6)*c.W; c.at(t,()=>{ circ(b,b.x,b.y,o.r||320,W,"slam",BK.X,{fall:false}); AudioSys.play("riser"); }); c.at(t+W,()=>{ shake(16); burst(b.x,b.y,50,G.st.accent,560,7); },.3); };
const suck=(c,t,o)=>{ const b=c.b; c.at(t,()=>{ Stage.add({shape:"vortex",x:b.x,y:b.y,r:700,core:40,force:o.force||95,warn:.7,ttl:o.ttl||2.3,dmg:0,owner:b,bk:BK.M}); },(o.ttl||2.3)+.7); };
const checker=(c,t,n,style)=>{ const b=c.b, W=1.4*c.W; let x=0,y=0; for(let k=0;k<n;k++)c.at(t+k*(W+.1),()=>{ if(!k){ x=P().x; y=P().y; } for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)if((i+j+k&1)===0)circ(b,x+i*150,y+j*150,84,W,style,BK.H); },W+.2); };
const homing=(c,t,n)=>{ const b=c.b, W=.8*c.W; c.at(t,()=>{ for(let i=0;i<n;i++)hint(b,b.x,b.y,aim(b)+(i-(n-1)/2)*.7,240,W); }); c.at(t+W,()=>{ const a=aim(b); for(let i=0;i<n;i++)shot(b,a+(i-(n-1)/2)*.7,150,{r:15,kind:"orb",homing:true,ttl:4.6,bk:BK.M}); AudioSys.play("shoot"); },1.6); };
const blink=(c,t)=>{ const b=c.b; c.at(t,()=>{ burst(b.x,b.y,34,G.st.accent,320,5); b.f.hide=b.fade=true; AudioSys.play("dash"); }); c.at(t+.4,()=>{ const a=rand(0,TAU), [x,y]=inside(P().x+cos(a)*250,P().y+sin(a)*250); b.x=x; b.y=y; b.f.hide=b.fade=false; burst(x,y,34,G.st.accent,320,5); }); };
const cage=(c,t)=>{ const b=c.b; c.at(t,()=>{ const x=P().x,y=P().y,g=rand(0,TAU),n=15; for(let i=1;i<n-1;i++){ const a=g+i*TAU/n; circ(b,x+cos(a)*215,y+sin(a)*215,50,1*c.W,"acid",BK.M,{pool:3}); } circ(b,x,y,196,2.7*c.W,"spore",BK.H,{fall:false}); },2.9*c.W); };
const saws=(c,t,n,every)=>{ const b=c.b, a=rand(0,TAU); for(let i=0;i<n;i++)c.at(t+i*every,()=>{ const p=P(), g=a+(i%2)*Math.PI/2+(i%4>1?Math.PI:0), o=i%2?rand(-150,150):0; lane(b,p.x-sin(g)*o,p.y+cos(g)*o,g,36,1.05*c.W,2.3,"saw",BK.H,{v:760,len:820}); },1.9); };

/* ================= the twelve bosses: three attacks + one special each. n name, tip how to live, cast seconds until the first hit ================= */
const A=(n,go)=>({n,go}); // the name is only for the codex
const CHASE=A("추격 도약",c=>leap(c,0,{}));
const BOSS=[
 {a:[A("크리스탈 돌진",c=>{ for(let i=0;i<=c.L;i++)dash(c,i*1.45); }),
     A("대지 내려찍기",c=>leap(c,0,{ring:{}})),
     A("수정 파편",c=>{ for(let i=0;i<2+c.L;i++)fan(c,i*.95,{n:5+c.L,spread:1.15,off:i%2?.13:0}); })],
  s:A("크리스탈 대폭발",c=>safe(c,0))},
 {a:[A("드론 편대 비행",c=>{ for(let i=0;i<2+c.L;i++)wall(c,i*1.75,i*Math.PI/2+rand(0,.4)); }),
     A("전기 그물",c=>{ grid(c,0,0,{style:"elec"}); grid(c,1.75,Math.PI/2,{style:"elec"}); if(c.L)grid(c,3.4,Math.PI/4,{style:"elec"}); }),
     A("유도 미사일",c=>homing(c,0,3+c.L))],
  s:A("회전 레이저",c=>spin(c,0,{arms:3,v:.55+c.L*.06,ttl:4.8}))},
 {a:[A("통통 뛰기",c=>{ for(let i=0;i<3+c.L;i++)leap(c,i*1.4,{r:150,pool:2.8,warn:1.05}); }),
     A("산성 비",c=>rain(c,0,12+c.L*4,.26,{style:"acid",r:70,pool:2.6})),
     A("산성 방울",c=>{ for(let i=0;i<2+c.L;i++)radial(c,i*1.05,14,235,i*Math.PI/14); })],
  s:A("산성 대홍수",c=>checker(c,0,3+(c.L>1?1:0),"acid"))},
 {a:[A("야수 돌진",c=>{ for(let i=0;i<2+c.L;i++)dash(c,i*1.35); }),
     A("고드름 떨구기",c=>rain(c,0,13+c.L*4,.24,{style:"ice",r:74})),
     A("서리 파동",c=>{ leap(c,0,{ring:{n:2}}); c.at(1.15*c.W+1.35,()=>ring(c,c.b.x,c.b.y,{n:2}),1.6); if(c.L)c.at(1.15*c.W+2.7,()=>ring(c,c.b.x,c.b.y,{n:2}),1.6); })],
  s:A("절대 영도",c=>{ out(c,0,{warn:1.7,r:300}); safe(c,1.95*c.W,{self:true,r:205,warn:1.9}); })},
 {a:[A("포자 소용돌이",c=>spiral(c,0,3+c.L*.6,3,{v:185,step:.2,turn:.22})),
     A("포자 감옥",c=>cage(c,0)),
     A("버섯 뛰기",c=>{ leap(c,0,{ring:{}}); if(c.L)leap(c,2.6,{ring:{}}); })],
  s:A("포자 대폭발",c=>{ safe(c,0,{warn:2.6}); if(c.L)safe(c,2.95*c.W,{warn:2.3,r:130}); })},
 {a:[A("톱날 발사",c=>saws(c,0,5+c.L*2,.62)),
     A("거미 돌진",c=>{ for(let i=0;i<2+c.L;i++)dash(c,i*1.3,{warn:.95}); }),
     A("톱니 십자",c=>{ star(c,0,3,null); star(c,1.5,3,.52); if(c.L)star(c,3,4,null); })],
  s:A("공장 전체 가동",c=>{ spin(c,0,{arms:2,v:.5,ttl:5}); saws(c,2.4,2+c.L,1.3); })},
 {a:[A("화산탄",c=>rain(c,0,11+c.L*4,.3,{style:"lava",r:92,warn:1.25,pool:2.2})),
     A("거북 지진",c=>{ leap(c,0,{r:185,ring:{v:250}}); leap(c,2.5,{r:185,ring:{v:250}}); }),
     A("용암 줄기",c=>line(c,0,{n:2+c.L,gap:1.05,style:"lava",pool:2}))],
  s:A("용암 해일",c=>halves(c,0,rand(0,TAU),c.L>1?4:2))},
 {a:[A("폴짝폴짝",c=>{ for(let i=0;i<4+c.L;i++)leap(c,i*1.2,{r:140,warn:1.05,pool:i%2?2.4:0}); }),
     A("혀 채찍",c=>{ const b=c.b; for(let i=0;i<4+c.L;i++)c.at(i*.62,()=>{ const a=aim(b); lane(b,b.x+cos(a)*420,b.y+sin(a)*420,a,26,.8*c.W,.24,"light",BK.H,{len:420}); },1.1); }),
     A("독방울 비",c=>rain(c,0,12+c.L*4,.27,{style:"mortar",r:72,pool:2.8}))],
  s:A("독안개 폭발",c=>{ safe(c,0,{warn:2.6}); safe(c,2.9*c.W,{warn:2.2,r:130,lo:190,hi:250}); })},
 {a:[A("번개 활공",c=>{ for(let i=0;i<3+c.L;i++)dash(c,i*1.15,{warn:.9,len:960}); }),
     A("따라오는 낙뢰",c=>chase(c,0,9+c.L*3,.36)),
     A("전기 울타리",c=>{ const a=rand(0,TAU); grid(c,0,a,{style:"elec"}); grid(c,1.65,a,{style:"elec",shift:.5}); if(c.L)grid(c,3.3,a+Math.PI/2,{style:"elec"}); })],
  s:A("천둥 폭풍",c=>checker(c,0,4,"bolt"))},
 {a:[A("프리즘 광선",c=>{ star(c,0,4,null); star(c,1.5,4,.39); if(c.L)star(c,3,5,null); }),
     A("순간 이동 베기",c=>{ for(let i=0;i<2+c.L;i++){ blink(c,i*1.8); fan(c,i*1.8+.45,{n:7,spread:1.5,v:400,warn:.75}); } }),
     A("빛의 장막",c=>{ for(let i=0;i<3+c.L;i++)wall(c,i*1.45,i*Math.PI/2); })],
  s:A("빛의 심판",c=>{ spin(c,0,{arms:4,v:.45,ttl:3,s:1}); spin(c,3.4,{arms:4,v:.45,ttl:3,s:-1}); })},
 {a:[A("혼돈 소용돌이",c=>spiral(c,0,3.4+c.L*.6,4,{v:190,step:.24,turn:.19})),
     A("혼돈 흡입",c=>{ suck(c,0,{force:88+c.L*8,ttl:2.1}); out(c,.3,{warn:2.5,r:290}); }),
     A("균열 비",c=>{ rain(c,0,12+c.L*4,.27,{style:"rift",r:78,warn:1.1}); if(c.L)homing(c,1.6,2); })],
  s:A("차원 절단",c=>halves(c,0,0,c.L>1?4:3))},
 {a:[A("드래곤 활공",c=>{ for(let i=0;i<3+c.L;i++)dash(c,i*1.25,{warn:.95,len:960,pool:1.6,lava:true}); }),
     A("드래곤 브레스",c=>{ const b=c.b, n=6+c.L; let a=0,s=1; for(let i=0;i<n;i++)c.at(i*.34,()=>{ if(!i){ s=Math.random()<.5?1:-1; a=aim(b)-s*.75; } const g=a+s*i*.33; lane(b,b.x+cos(g)*430,b.y+sin(g)*430,g,62,1.1*c.W,.3,"light",BK.H,{len:430}); },1.4); }),
     A("코어 방위망",c=>{ grid(c,0,0); grid(c,1.55,Math.PI/2); star(c,3.1,4,null); if(c.L)star(c,4.6,4,.39); })],
  s:A("최종 코어 폭주",c=>{ safe(c,0,{warn:2.6}); out(c,2.95*c.W,{warn:1.7,r:300}); safe(c,4.9*c.W,{self:true,r:200,warn:1.9}); })},
];
const ORDER=[[0,1,2],[1,2,0],[0,"s",2,1]];

/* ================= the fight ================= */
const floorHp=b=>b.f.phase<2?b.maxhp*GATE[b.f.phase]:0;
/* the small ones run away, old warnings vanish: from now on only the boss matters */
function clearField(){ const keep=e=>(e.boss||e.elite)&&!e.dead;
 for(const e of G.enemies)if(!keep(e)&&!e.dead){ e.dead=true; if(onScreen(e.x,e.y,30))burst(e.x,e.y,4,"#ffffff",200,3.4); }
 G.enemies=G.enemies.filter(keep); G.eprojs=[]; G.rings=[]; G.stampede=null; Stage.clear(); G.shockwaves=[]; G.zones=G.zones.filter(z=>!z.hostile); }
function start(b){ const p=P(), [x,y]=inside(p.x+(p.x>0?-300:300),p.y-20,150);
 clearField(); b.x=x; b.y=y; b.pattern="chase"; b.face=1;
 b.f={mode:"intro",t:0,phase:0,step:0,age:0,air:0,hide:true,inv:true,landed:false,rest:.7,tw:null,q:[],n:0,def:null,end:0,sig:false,dur:1};
 const el=$("bossintro"); el.innerHTML="<b>"+esc(G.st.bossName)+"</b>";
 el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); clearToasts(true);
 AudioSys.play("warn"); AudioSys.play("boss"); document.body.classList.add("bossfight"); }
function stop(){ const el=$("bossintro"); if(el){ el.classList.remove("on"); el.innerHTML=""; } document.body.classList.remove("bossfight"); $("bosswrap").style.display="none"; }
function land(b){ b.f.landed=true; shake(24); G.flash=.35; AudioSys.play("bigexplode"); burst(b.x,b.y+b.r*.6,60,G.st.accent,560,7);
 G.novas.push({x:b.x,y:b.y,r:20,maxR:520,dmg:0,freeze:0,id:Math.random(),hit:new Set(),visualOnly:true,puff:true,color:"#ffffff"});
 G.props=G.props.filter(q=>{ if(!q.block||Math.hypot(q.x-b.x,q.y-b.y)>820)return true; if(onScreen(q.x,q.y,60))burst(q.x,q.y,16,"#c8d7fa",300,5); return false; }); } // rocks would trap the hero: they crumble
function begin(b,def,sig){ const f=b.f, L=f.phase, c=plan(b,L); def.go(c); f.q=c.q.sort((x,y)=>x[0]-y[0]); f.n=0; f.t=0; f.end=c.end+.1; f.def=def; f.sig=!!sig; f.mode="act"; b.pattern="cast";
 if(sig){ AudioSys.play("boss"); shake(8); } else AudioSys.play("warn"); }
function rest(b,tired){ const f=b.f; f.def=null; b.pattern="chase"; f.t=0; if(tired){ f.mode="tired"; f.dur=f.rest=tired; return; } f.mode="walk"; f.rest=REST[f.phase]*(di()===0?1.25:1)/(1+raging(b)*.015); }
function enrage(b){ const f=b.f; b.hp=floorHp(b); f.phase++; f.step=0; f.inv=true; f.hold=b.hp; f.tw=null; f.air=0; f.hide=b.fade=false; b.enraged=f.phase===2;
 for(const h of G.haz)if(h.owner===b)h.t=1e9; G.eprojs=[]; G.shockwaves=[]; G.flash=.3; shake(14); burst(b.x,b.y,50,G.st.accent,480,6);
 G.pickups.push({kind:"heart",x:b.x+(b.x>0?-90:90),y:b.y+60,t:0}); begin(b,BOSS[b.bossIdx%BOSS.length].s,true); }
function ai(b,dt,ang,d){ const f=b.f, p=P(); if(!f)return; f.t+=dt;
 if(f.tw){ const w=f.tw; w.t+=dt; const k=clamp(w.t/w.d,0,1), m=w.air?k:1-(1-k)*(1-k); b.x=lerp(w.x0,w.x1,m); b.y=lerp(w.y0,w.y1,m); f.air=w.air?sin(k*Math.PI)*w.air:0; if(k>=1)f.tw=null; }
 if(f.mode==="intro"){ p.iframe=Math.max(p.iframe,.2); b.hp=b.maxhp; f.hide=b.fade=f.t<.75; f.air=f.t<1.35?Math.pow(clamp((1.35-f.t)/.6,0,1),1.4)*620:0; if(f.t>=1.35&&!f.landed)land(b);
   if(f.t>=2.7){ f.inv=false; $("bossintro").classList.remove("on"); $("bosswrap").style.display="block"; rest(b); f.rest=.7; } return; }
 f.age+=dt; if(f.inv)b.hp=f.hold; else if(f.phase<2&&b.hp<=floorHp(b)+.5){ enrage(b); return; }
 if(f.mode==="act"){ while(f.n<f.q.length&&f.q[f.n][0]<=f.t)f.q[f.n++][1]();
   if(f.t>=f.end&&f.n>=f.q.length&&!f.tw){ const wasSig=f.sig; f.inv=false; f.hide=b.fade=false; if(wasSig)rest(b,TIRED[1]); else { f.step++; rest(b,f.step%ORDER[f.phase].length===0?TIRED[0]:0); } } }
 else if(f.mode==="tired"){ f.rest-=dt; if(Math.random()<.2)G.particles.push({x:b.x+rand(-b.r,b.r),y:b.y-b.r*.6,vx:rand(-20,20),vy:-70,t:0,ttl:.6,color:"#9fe3ff",size:4,grav:0}); if(f.rest<=0)rest(b); }
 else { f.rest-=dt; const sp=b.speed*1.3*(b.slowT>0||b.freezeT>0?.7:1); if(d>210){ b.x+=cos(ang)*sp*dt; b.y+=sin(ang)*sp*dt; }
   if(f.rest<=0){ const o=ORDER[f.phase], k=o[f.step%o.length], B=BOSS[b.bossIdx%BOSS.length]; if((d>620||!onScreen(b.x,b.y,0))&&!f.far){ f.far=true; f.step--; begin(b,CHASE); } else { f.far=false; if(k==="s"){ f.step++; begin(b,B.s,true); } else begin(b,B.a[k]); } } }
 if(f.air<30&&!f.hide&&f.mode!=="tired"&&d<b.r+p.r-6)hurtPlayer(0,ang,BK.L); }
/* damage that really goes through: none while it casts its special, 1.5 times while it is tired, and it cannot skip a phase */
function take(b,dmg){ const f=b.f; if(!f)return dmg; if(f.inv||f.hide)return 0; if(f.mode==="tired")dmg*=1.5; return Math.min(dmg,Math.max(0,b.hp-floorHp(b))+(f.phase>1?1e9:0)); }
const canDie=b=>!b.f||(b.f.phase>1&&!b.f.inv);

/* ================= drawing ================= */
function over(c,t){ const b=G.boss; if(!b||b.dead||!b.f)return; const f=b.f;
 if(f.mode==="intro"&&!f.landed){ const k=clamp(f.t/1.35,0,1); c.fillStyle="rgba(255,60,90,"+(.12+.3*k)+")"; c.beginPath(); c.ellipse(b.x,b.y+b.r*.8,b.r*(.5+1.1*k),b.r*(.2+.45*k),0,0,7); c.fill(); }
 if(f.mode==="tired"){ const y=b.y-b.r*1.9; for(let i=0;i<4;i++){ const a=t*3+i*TAU/4; blitStar(c,b.x+cos(a)*b.r*.8,y+sin(a)*12); } }
 if(f.inv&&f.mode==="act"){ drawGlow(c,"#ff5470",b.x,b.y,b.r*(2.1+sin(t*14)*.2),.5); } }
function blitStar(c,x,y){ x=Math.round(x/3)*3; y=Math.round(y/3)*3; c.fillStyle="#7a4a00"; c.fillRect(x-9,y-3,21,9); c.fillRect(x-3,y-9,9,21); c.fillStyle="#ffe066"; c.fillRect(x-6,y,15,3); c.fillRect(x,y-6,3,15); c.fillRect(x-3,y-3,9,9); }
function hud(){ const b=G.boss; if(b&&b.f)$("bosswrap").classList.toggle("inv",!!b.f.inv); }
const names=i=>{ const B=BOSS[i]; return B?B.a.map(x=>x.n).concat(B.s.n):[]; };
window.BossFight={start,stop,ai,take,canDie,damage,over,hud,names,BOSS,BK};
})();
