/* SD 서바이버 · 영웅별 성장 (v2.2)
   영웅마다 고유 기술이 하나 있고, 그 영웅으로 싸울수록 레벨이 올라 특성이 열려요 (최대 Lv.20).
   레벨마다 최대 체력 +1, 공격력 +0.5%. 특성은 Lv.4 · 8 · 12 · 16 · 20.
   전투에서 부르는 곳: index.html의 newRun/pStat/killEnemy/tryDash/update, 그림은 이미 있는 바닥 효과(mark)와 번개(beams)를 써요. */
"use strict";
const HERO_MAX=20, HERO_STEP=[4,8,12,16,20], heroNeed=l=>60+30*(l-1); // Lv.1→2: 60, about 78 cleared stages to Lv.20
const HERO_SKILL={
 hangyeol:{name:"열 폭주",icon:"heat",by:"kill",need:60,desc:"몬스터 60마리를 처치할 때마다 발밑에서 열이 터져 주위 몬스터에게 큰 피해를 줘요.",
  t:[["단단한 실험복","방어력 +1.5"],["빠른 가열","열 폭주가 45마리마다 터져요"],["끓는 투지","체력이 절반 아래면 공격력 +12%"],["남은 열기","열 폭주에 맞은 몬스터가 3초 동안 불타요"],["연속 폭주","열 폭주가 두 번 터지고 체력을 4 회복해요"]]},
 bolt:{name:"번개 저장",icon:"arc",by:"gem",need:45,desc:"에너지 보석 45개를 모을 때마다 가까운 몬스터 7마리에게 번개가 이어져요.",
  t:[["강한 전자석","보석을 끌어당기는 범위 +20%"],["빠른 충전","번개가 보석 34개마다 쳐요"],["전기 두뇌","경험치 +6%"],["감전","번개에 맞은 몬스터가 잠깐 멈춰요"],["직렬 회로","번개가 12마리까지 이어져요"]]},
 lumi:{name:"빛의 잔상",icon:"prism",by:"dash",need:0,desc:"구르면 떠난 자리에 빛이 남았다가 터져 몬스터를 느리게 해요. 터지면 2초 동안 치명타 확률 +15%.",
  t:[["가벼운 발걸음","이동 속도 +4%, 방어력 +1.5"],["넓은 빛","빛이 터지는 범위 +30%, 적의 탄도 지워요"],["초점 맞추기","치명타 피해 +20%"],["반사 신경","구르기가 20% 빨리 준비돼요"],["거울상","구르기가 끝난 자리에서도 빛이 터지고 체력을 2 회복해요"]]}};
function heroLv(id,m){ let x=((m||meta).heroXp||{})[id]||0, l=1; while(l<HERO_MAX&&x>=heroNeed(l)){ x-=heroNeed(l); l++; } return {l,x,need:l<HERO_MAX?heroNeed(l):0}; }
const Hero=(()=>{
 const has=n=>G.hero.lv>=n;
 function start(){ const id=G.ch.id, S=HERO_SKILL[id], lv=heroLv(id).l; G.hero={id,lv,c:0,need:id==="hangyeol"&&lv>=8?45:id==="bolt"&&lv>=8?34:S.need,glow:0,wait:[],busy:false,n:0}; }
 /* numbers that go into pStat() */
 function stat(o){ const h=G.hero; if(!h)return o; o.dmg*=1+.005*(h.lv-1);
  if(h.id==="hangyeol"){ if(has(4))o.armor+=1.5; if(has(12)&&G.player.hp<G.player.maxhp*.5)o.dmg*=1.12; }
  else if(h.id==="bolt"){ if(has(4))o.magnet*=1.2; if(has(12))o.xpMul*=1.06; }
  else { if(has(4)){ o.speed*=1.04; o.armor+=1.5; } if(has(16))o.dashCdMax*=.8; if(h.glow>0)o.crit+=.15; }
  return o; }
 const critMul=()=>G.hero&&G.hero.id==="lumi"&&has(12)?1.2:1;
 function used(){ const h=G.hero, S=HERO_SKILL[h.id]; h.n++; if(G.tut)return; const t=meta.skillHint||(meta.skillHint={}); if(!t[h.id]){ t[h.id]=1; toast("고유 기술 「"+S.name+"」! "+S.desc); } }
 function area(x,y,r,dmg,o){ const h=G.hero; h.busy=true; for(const e of G.enemies.slice()){ if(e.dead||e.fade)continue; const dx=e.x-x,dy=e.y-y; if(dx*dx+dy*dy<(r+e.r)*(r+e.r))damageEnemy(e,dmg,Object.assign({ang:Math.atan2(dy,dx),proc:true,noCrit:true},o)); } h.busy=false; }
 function heat(){ const p=G.player, r=175*pStat().area, d=26+6*G.level; mark("heat",p.x,p.y,r,.7,true); burst(p.x,p.y,26,"#ffb03a",380,5); burst(p.x,p.y,10,"#fff2a8",260,4); AudioSys.play("explode"); shake(4);
  area(p.x,p.y,r,d,{kb:240,color:"#ffb03a",burn:has(16)?5+G.level*.5:0}); if(has(20))p.hp=Math.min(p.maxhp,p.hp+2); }
 function bolt(){ const p=G.player, seen=new Set(), pts=[{x:p.x,y:p.y-18}], h=G.hero; let cur=nearestEnemy(p.x,p.y,460), n=has(20)?12:7; if(!cur)return false; const d=30+7*G.level; h.busy=true;
  while(cur&&n-->0){ pts.push({x:cur.x,y:cur.y}); seen.add(cur); damageEnemy(cur,d,{color:"#ffd34d",slow:.4,freeze:has(16)?.5:0,proc:true,noCrit:true}); cur=nearestEnemy(cur.x,cur.y,300,seen); }
  h.busy=false; G.beams.push({pts,t:0,ttl:.3,kind:"arc"}); AudioSys.play("arc"); return true; }
 function flash(w){ if(w.end)G.player.hp=Math.min(G.player.maxhp,G.player.hp+2); const r=125*(has(8)?1.3:1)*pStat().area; mark("light",w.x,w.y,r,.45,true); burst(w.x,w.y,14,"#fff2a8",260,4); area(w.x,w.y,r,22+5.5*G.level,{color:"#fff2a8",slow:1.5}); if(has(8))G.eprojs=G.eprojs.filter(q=>Math.hypot(q.x-w.x,q.y-w.y)>r); G.hero.glow=2; _pStatCache=null; AudioSys.play("beam"); }
 function charge(by){ const h=G.hero; if(!h||h.busy||h.need<=0||HERO_SKILL[h.id].by!==by||G.over)return; h.c=Math.min(h.need,h.c+1); }
 function dash(x,y){ const h=G.hero; if(!h||h.id!=="lumi")return; used(); h.wait.push({x,y,t:.42}); mark("light",x,y,34,.42); if(has(20))h.wait.push({t:.42,end:true}); }
 function tick(dt){ const h=G.hero; if(!h||G.over)return; if(h.glow>0)h.glow-=dt;
  if(h.need&&h.c>=h.need&&!(G.clearTimer>0)){ if(h.id==="hangyeol"){ h.c=0; used(); heat(); if(has(20))h.wait.push({t:.55,heat:true}); } else if(bolt()){ h.c=0; used(); } }
  if(h.wait.length){ for(const w of h.wait){ w.t-=dt; if(w.t>0)continue; if(w.heat)heat(); else { if(w.end){ w.x=G.player.x; w.y=G.player.y; } flash(w); } } h.wait=h.wait.filter(w=>w.t>0); } }
 /* after a run: experience for the hero that fought */
 function gain(cleared){ if(G.tut||!G.hero)return; const id=G.ch.id, di=Math.max(0,DIFFS.indexOf(G.diff)), xp=Math.floor(G.time/10)+Math.floor(G.kills/25)+(cleared?20+10*di:0), a=heroLv(id); if(!xp)return;
  meta.heroXp=meta.heroXp||{}; meta.heroXp[id]=(meta.heroXp[id]||0)+xp; const b=heroLv(id); G.heroGain={id,xp,a:a.l,b,got:HERO_STEP.map((s,i)=>s>a.l&&s<=b.l?HERO_SKILL[id].t[i]:null).filter(Boolean)}; }
 const bar=()=>{ const h=G.hero; return !h?0:h.need?h.c/h.need:Math.max(0,h.glow/2); };
 return {start,stat,critMul,kill:()=>charge("kill"),gem:()=>charge("gem"),dash,tick,gain,bar}; })();
function heroGainHtml(){ const g=G.heroGain; if(!g)return ""; const c=CHARS.find(x=>x.id===g.id), full=!g.b.need;
 return '<div class="savebox herogain"><img src="'+pxImg.hero(g.id)+'" alt=""><div><h3>'+c.name+" Lv."+(g.b.l>g.a?g.a+" → "+g.b.l:g.b.l)+"<small>"+(full?"최고 레벨":"경험치 +"+g.xp)+'</small></h3><i class="hxp" style="--q:'+(full?100:Math.round(g.b.x/g.b.need*100))+'%"></i>'
  +g.got.map(t=>"<p>새 특성 <b>"+t[0]+"</b> · "+t[1]+"</p>").join("")+"</div></div>"; }

/* ================= 영웅 화면 (로비에서 고른 영웅을 한 번 더 누르기) ================= */
function openHero(){ $("heropop").classList.add("open"); renderHeroPop(); }
function renderHeroPop(){ const ch=CHARS[sel.char], S=HERO_SKILL[ch.id], L=heroLv(ch.id), row=(cls,tag,name,desc)=>'<div class="htrait'+cls+'"><em>'+tag+"</em><div><b>"+name+"</b><p>"+desc+"</p></div></div>";
 $("heropop").innerHTML='<header><div class="chips">'+CHARS.map((c,i)=>'<button class="pxf'+(i===sel.char?" sel":"")+'" data-hp="'+i+'">'+c.name+" <small>Lv."+heroLv(c.id).l+"</small></button>").join("")+'</div><button class="btn sub" id="heropopx">닫기</button></header>'
  +'<div class="heropage"><div class="herobig blue pxf">'+pxHeroHtml(ch.id,"",ch.name)+"<h3>"+ch.name+"<small>"+ch.role+'</small></h3><div class="hlv"><b>Lv.'+L.l+"</b><span>"+(L.need?L.x+" / "+L.need:"최고 레벨")+'</span></div><i class="hxp" style="--q:'+(L.need?Math.round(L.x/L.need*100):100)+'%"></i>'
  +'<div class="hstat"><span>체력 <b>'+(ch.hp+L.l-1)+"</b></span><span>공격력 <b>"+Math.round(ch.dmg*(1+.005*(L.l-1))*100)+"%</b></span><span>속도 <b>"+ch.speed+"</b></span><span>치명타 <b>"+Math.round(ch.crit*100)+"%</b></span></div></div>"
  +'<div class="htraits"><div class="htrait skill"><em>'+iconImg(S.icon,"")+"</em><div><small>고유 기술</small><b>"+S.name+"</b><p>"+S.desc+"</p></div></div>"+S.t.map((t,i)=>row(L.l>=HERO_STEP[i]?" on":"",L.l>=HERO_STEP[i]?"✓":"Lv."+HERO_STEP[i],t[0],t[1])).join("")
  +'<p class="mini-note">'+"이 영웅으로 싸우면 경험치가 쌓여요. 오래 버티고, 많이 처치하고, 스테이지를 깨면 더 많이 받아요. 레벨마다 최대 체력 +1, 공격력 +0.5%.</p></div></div>";
 $("heropop").querySelectorAll("[data-hp]").forEach(b=>b.onclick=()=>{ sel.char=+b.dataset.hp; click(); renderMenu(); renderHeroPop(); }); $("heropopx").onclick=()=>{ click(); $("heropop").classList.remove("open"); }; }
