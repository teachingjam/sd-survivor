/* SD 서바이버 · 장비 특수 능력
   - 전설 장비: 부위에 맞는 특수 능력 1개가 무작위로 붙어요 (약한 값 v[0])
   - 고대 장비: 이름 있는 고유 장비. 정해진 특수 능력이 붙어요 (강한 값 v[1])
   index.html이 부르는 곳: startRun(Gear.start), update(Gear.tick), hurtPlayer(Gear.hurt / Gear.revive),
   damageEnemy(Gear.hit / Gear.critMul), killEnemy(Gear.kill), 구르기(Gear.dash), 레벨업(Gear.level), addGold(Gear.goldMul) */
(function(){
"use strict";
const pct=v=>Math.round(v*100)+"%";
/* id: { slot, name of the ancient item, v:[legendary, ancient], desc(v) } */
const SP={
 phoenix:{slot:"armor",name:"불사조 갑옷",v:[.5,1],desc:v=>"쓰러지면 한 번, 체력 "+pct(v)+"로 다시 일어나요"},
 shield:{slot:"armor",name:"오로라 보호막복",v:[.12,.25],desc:v=>"20초마다 최대 체력의 "+pct(v)+"만큼 보호막이 생겨요"},
 thorn:{slot:"armor",name:"가시덩굴 갑옷",v:[10,20],desc:v=>"가까운 몬스터에게 1초마다 피해 "+v+"(공격력 비례)"},
 judge:{slot:"weapon",name:"심판의 지팡이",v:[.06,.12],desc:v=>"체력이 "+pct(v)+" 아래로 남은 몬스터를 바로 쓰러뜨려요(보스 제외)"},
 thunder:{slot:"weapon",name:"뇌신의 창",v:[.06,.12],desc:v=>"공격할 때 "+pct(v)+" 확률로 가까운 몬스터에게 번개가 떨어져요"},
 sun:{slot:"weapon",name:"태양 검",v:[.3,.6],desc:v=>"치명타 피해 2배 → "+(2+v).toFixed(1)+"배"},
 gale:{slot:"boots",name:"질풍 신발",v:[.2,.35],desc:v=>"구르기 대기 -"+pct(v)+", 구르며 부딪친 몬스터에게 피해"},
 frostboot:{slot:"boots",name:"서리 장화",v:[.8,1.4],desc:v=>"구르기가 끝나면 주변 몬스터를 "+v+"초 얼려요"},
 ghost:{slot:"boots",name:"유령 운동화",v:[.3,.6],desc:v=>"맞은 뒤 무적 시간 +"+pct(v)},
 golden:{slot:"amulet",name:"황금 펜던트",v:[.2,.4],desc:v=>"게임에서 얻는 골드 +"+pct(v)},
 angel:{slot:"amulet",name:"천사의 목걸이",v:[.1,.25],desc:v=>"체력이 30% 아래로 떨어지면 3초 무적 + 체력 "+pct(v)+" 회복 (60초에 한 번)"},
 wisdom:{slot:"amulet",name:"지혜의 목걸이",v:[.06,.12],desc:v=>"레벨업할 때마다 체력 "+pct(v)+" 회복"},
 life:{slot:"ring",name:"생명의 반지",v:[1.5,3],desc:v=>"몬스터 10마리를 처치할 때마다 체력 "+v+" 회복"},
 magnet:{slot:"ring",name:"자석 반지",v:[30,20],desc:v=>v+"초마다 바닥의 보석을 모두 끌어당겨요"},
 blast:{slot:"ring",name:"폭발 반지",v:[.05,.1],desc:v=>"몬스터를 처치하면 "+pct(v)+" 확률로 그 자리가 폭발해요"},
};
const OF={}; for(const k in SP)(OF[SP[k].slot]=OF[SP[k].slot]||[]).push(k);
const val=it=>SP[it.sp].v[it.rarity>=4?1:0];
/* a new item of this rarity gets its special here (and an ancient one its name) */
function give(it){ if(it.rarity<3)return it; const pool=OF[it.slot]; it.sp=pool[Math.floor(Math.random()*pool.length)];
 if(it.rarity>=4)it.name=SP[it.sp].name; return it; }
function line(it){ return it.sp&&SP[it.sp]?SP[it.sp].desc(val(it)):""; }
/* items saved before v2.0: stats were much higher, ancient items had no special */
const OLD=[1,1.7,2.7,4.2,6];
function migrate(m){ for(const it of m.inventory||[]){ if(it.v>=2)continue; it.v=2;
   const k=RARITIES[it.rarity].mul/OLD[it.rarity], keep=RARITIES[it.rarity].stats;
   const keys=Object.keys(it.stats||{}).sort((a,b)=>it.stats[b]/ITEM_STATS[b].base-it.stats[a]/ITEM_STATS[a].base).slice(0,keep), stats={}; let power=0;
   const cap=s=>ITEM_STATS[s].base*RARITIES[it.rarity].mul*1.35*1.33; // never above the best roll a new item can have
   for(const s of keys){ let v=Math.min(it.stats[s]*k,cap(s)); v=s==="regen"?Math.round(v*10)/10:Math.max(1,Math.round(v)); stats[s]=v; power+=v/ITEM_STATS[s].base; }
   it.stats=stats; if(!it.sp)give(it); it.power=Math.round(power*10)+(it.rarity>=4?40:it.rarity>=3?15:0); } }

/* ---------- in a run ---------- */
function start(){ const g={}; for(const slot in meta.equipped){ const it=meta.inventory.find(x=>x.id===meta.equipped[slot]);
   if(it&&it.sp&&SP[it.sp])g[it.sp]=Math.max(g[it.sp]||0,val(it)); }
 G.gear=g; G.gShield=0; G.gShieldT=g.shield?3:0; G.gPhoenix=!!g.phoenix; G.gAngel=0; G.gKills=0; G.gMag=g.magnet||0; G.gAura=0; G.gProc=0; G.gWasDash=false; G.gHitSet=null; }
const has=k=>G&&G.gear&&G.gear[k];
function tick(dt){ const g=G.gear; if(!g)return; const p=G.player;
 if(g.shield){ G.gShieldT-=dt; if(G.gShieldT<=0){ G.gShieldT=20; const cap=p.maxhp*g.shield; if(G.gShield<cap){ G.gShield=cap; burst(p.x,p.y-10,14,"#9fe3ff",220,4); AudioSys.play("pickup"); } } }
 if(G.gAngel>0)G.gAngel-=dt;
 G.gProc=Math.max(0,G.gProc-dt*4);
 if(g.thorn){ G.gAura-=dt; if(G.gAura<=0){ G.gAura=.5; const R=120, d=g.thorn*.5;
   for(const e of GRID.around(p.x,p.y,R+40).slice())if(!e.dead&&!e.fade&&Math.hypot(e.x-p.x,e.y-p.y)<R+e.r*.5)damageEnemy(e,d,{noCrit:true,wave:true,color:"#7fe08a"}); } }
 if(g.magnet){ G.gMag-=dt; if(G.gMag<=0){ G.gMag=g.magnet; if(G.gems.length){ G.gems.forEach(q=>q.mag=true); burst(p.x,p.y,16,"#7cc7ff",260,4); } } }
 if(g.gale&&p.dashT>0){ if(!G.gHitSet)G.gHitSet=new Set(); for(const e of GRID.around(p.x,p.y,80))if(!e.dead&&!e.fade&&!G.gHitSet.has(e)&&Math.hypot(e.x-p.x,e.y-p.y)<e.r+p.r+14){ G.gHitSet.add(e); damageEnemy(e,40+G.level*3,{kb:420,ang:Math.atan2(e.y-p.y,e.x-p.x),color:"#a3e635"}); } }
 if(G.gWasDash&&p.dashT<=0){ G.gHitSet=null; if(g.frostboot){ for(const e of GRID.around(p.x,p.y,200).slice())if(!e.dead&&!e.boss&&Math.hypot(e.x-p.x,e.y-p.y)<170)e.freezeT=Math.max(e.freezeT,g.frostboot);
     G.novas.push({x:p.x,y:p.y,r:20,maxR:170,dmg:0,freeze:0,id:Math.random(),hit:new Set(),visualOnly:true,ally:true,color:"#9fe3ff"}); AudioSys.play("frost"); } }
 G.gWasDash=p.dashT>0;
 if(g.angel&&G.gAngel<=0&&p.hp>0&&p.hp<p.maxhp*.3){ G.gAngel=60; p.iframe=Math.max(p.iframe,3); p.hp=Math.min(p.maxhp,p.hp+p.maxhp*g.angel);
   burst(p.x,p.y,40,"#fff2a8",360,5); toast("천사의 목걸이! 3초 동안 무적이에요"); AudioSys.play("levelup"); } }
/* damage the hero is about to take, after the shield */
function hurt(dmg){ if(G.gShield>0){ const a=Math.min(G.gShield,dmg); G.gShield-=a; dmg-=a; burst(G.player.x,G.player.y-10,6,"#9fe3ff",200,3); } return dmg; }
function iframeMul(){ return 1+(has("ghost")||0); }
function revive(){ if(!G.gPhoenix)return false; G.gPhoenix=false; const p=G.player; G.revives++; revivePlayer(); p.hp=Math.round(p.maxhp*(G.gear.phoenix||.5)); toast("불사조의 힘! 다시 일어났어요"); updateHud(); return true; }
function critMul(){ return 2+(has("sun")||0); }
function hit(e,opts){ const g=G.gear; if(!g||opts.proc)return;
 if(g.judge&&!e.boss&&!e.ring&&e.hp>0&&e.hp<e.maxhp*g.judge){ e.hp=0; burst(e.x,e.y,8,"#ffe08a",200,4); }
 if(g.thunder&&G.gProc<4&&Math.random()<g.thunder){ G.gProc++; const t=nearestEnemy(e.x,e.y,260,new Set([e]),true)||e;
   damageEnemy(t,(30+G.level*2.5),{proc:true,noCrit:true,color:"#ffd34d"}); G.beams.push({pts:[{x:t.x,y:t.y-260},{x:t.x+rand(-20,20),y:t.y-120},{x:t.x,y:t.y}],t:0,ttl:.22,kind:"arc"}); } }
function kill(e){ const g=G.gear; if(!g)return; const p=G.player;
 if(g.life&&++G.gKills>=10){ G.gKills=0; p.hp=Math.min(p.maxhp,p.hp+g.life); }
 if(g.blast&&!e.boss&&Math.random()<g.blast){ const R=95, d=30+G.level*2.5;
   G.novas.push({x:e.x,y:e.y,r:10,maxR:R,dmg:0,freeze:0,id:Math.random(),hit:new Set(),visualOnly:true,ally:true,color:"#ffb03a"}); burst(e.x,e.y,14,"#ffb03a",300,4);
   for(const o of GRID.around(e.x,e.y,R+30).slice())if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<R+o.r*.5)damageEnemy(o,d,{proc:true,noCrit:true,color:"#ffb03a"}); } }
function level(){ const g=G.gear; if(g&&g.wisdom){ const p=G.player; p.hp=Math.min(p.maxhp,p.hp+p.maxhp*g.wisdom); } }
function goldMul(){ return 1+(has("golden")||0); }
function dashMul(){ return 1-(has("gale")||0); }
/* thorny vines on the ground around the hero; the shield as small plates */
function under(c,t){ const g=G.gear; if(!g||!g.thorn)return; const p=G.player;
 for(let i=0;i<14;i++){ const a=i*2.39+t*.35, d=34+((i*37)%86), x=p.x+Math.cos(a)*d, y=p.y+10+Math.sin(a)*d*.62, k=(Math.sin(t*3+i)+1)/2;
   const hgt=10+k*9; c.fillStyle="#173d1c"; c.beginPath(); c.moveTo(x-8,y+4); c.lineTo(x,y-hgt-3); c.lineTo(x+8,y+4); c.closePath(); c.fill();
   c.fillStyle=i%3?"#5fd35a":"#c8f56a"; c.beginPath(); c.moveTo(x-5,y+2); c.lineTo(x,y-hgt); c.lineTo(x+5,y+2); c.closePath(); c.fill(); } }
function over(c,t){ if(!(G.gShield>0))return; const p=G.player, n=6;
 for(let i=0;i<n;i++){ const a=t*1.6+i*Math.PI*2/n, x=p.x+Math.cos(a)*30, y=p.y-14+Math.sin(a)*14, z=a%(Math.PI*2)>Math.PI?.6:1;
   c.globalAlpha=.85*z; c.fillStyle="#bfefff"; c.beginPath(); c.moveTo(x,y-7); c.lineTo(x+5,y); c.lineTo(x,y+7); c.lineTo(x-5,y); c.closePath(); c.fill(); }
 c.globalAlpha=1; }
window.Gear={SP,OF,give,line,migrate,start,tick,hurt,iframeMul,revive,critMul,hit,kill,level,goldMul,dashMul,under,over,val};
})();
