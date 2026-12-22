/* SD 서바이버 · 장비 규칙 (v2.1)
   1) 등급마다 능력치가 나올 수 있는 범위가 정해져 있어요 (ITEM_STATS[..].r = 일반·희귀·영웅·전설·고대의 [최소, 최대]).
   2) 부위마다 항상 붙는 주 능력치 1개 + 부위에 어울리는 추가 능력치가 붙어요 (SLOT_STATS).
   3) 딱 잘리는 상한은 없어요. knee까지는 그대로 더해지고, 넘으면 lim을 향해 조금씩 덜 올라요 (softStat). 그래서 9강은 언제나 이득이에요.
   4) 전설·고대의 특수 능력은 +5, +9에서 강해져요 (spMul).
   5) +5 이상 같은 등급 장비 2개를 합성하면 20% 확률로 한 등급 위 장비가 나와요 (FUSE). */
const RARITIES=[{id:"common",name:"일반",stats:1,sell:8},{id:"rare",name:"희귀",stats:2,sell:25},
 {id:"epic",name:"영웅",stats:3,sell:70},{id:"legendary",name:"전설",stats:3,sell:180},
 {id:"ancient",name:"고대",stats:4,sell:500}];
const RARITY_COL=["#b9c7e8","#7cc7ff","#c4a1ff","#ffd34d","#ff6a3d"];
/* item enhancement: +9 max. From +6, a failed attempt can destroy the item.
   ENHANCE[target] = [success%, break%] (rest of the time it stays as-is) */
const ENHANCE={1:[100,0],2:[100,0],3:[95,0],4:[90,0],5:[85,0],6:[75,10],7:[65,15],8:[55,25],9:[45,35]};
const FUSE={plus:5,rate:20};
function plusMul(plus){ plus=plus||0;
 return 1+.09*plus+(plus>=5?.12:0)+(plus>=9?.2:0); }
function enhanceCost(it){ const base=[25,50,100,200,320][it.rarity];
 return Math.round(base*(1+(it.plus||0)*.8)/5)*5; }
const INV_MAX=200;
function sellPrice(it){ return RARITIES[it.rarity].sell+Math.round(enhanceCost(it)*.6*(it.plus||0)); }
function itemPower(it){ return Math.round(it.power*plusMul(it.plus)); }
const ITEM_STATS={
 dmg:{name:"공격력",unit:"%",r:[[3,5],[6,8],[9,11],[12,15],[16,20]],knee:110,lim:220},
 hp:{name:"최대 체력",unit:"",r:[[10,15],[16,23],[24,33],[34,45],[46,60]],knee:280,lim:540},
 speed:{name:"이동 속도",unit:"%",dec:1,r:[[1.5,2.2],[2.4,3.4],[3.6,5],[5.2,6.8],[7,9]],knee:22,lim:36},
 crit:{name:"치명타",unit:"%",dec:1,r:[[1.2,2],[2.2,3.2],[3.4,4.8],[5,6.6],[7,9]],knee:30,lim:50},
 armor:{name:"방어력",unit:"",dec:1,r:[[.6,.9],[1,1.4],[1.5,2],[2.1,2.8],[3,3.8]],knee:16,lim:28},
 magnet:{name:"자석 범위",unit:"%",r:[[6,9],[10,13],[14,19],[20,26],[27,34]],knee:110,lim:200},
 regen:{name:"체력 회복",unit:"/초",dec:1,r:[[.1,.2],[.2,.3],[.3,.5],[.5,.7],[.8,1]],knee:2.5,lim:5},
 cd:{name:"재사용 대기 감소",unit:"%",dec:1,r:[[1,1.8],[2,2.8],[3,4],[4.2,5.4],[5.6,7]],knee:24,lim:38},
 area:{name:"무기 범위",unit:"%",dec:1,r:[[2,3],[3.2,4.6],[4.8,6.4],[6.6,8.6],[9,11.5]],knee:42,lim:65},
 xp:{name:"경험치",unit:"%",r:[[2,3],[4,5],[6,8],[9,11],[12,15]],knee:45,lim:80},
 luck:{name:"행운",unit:"%",r:[[2,3],[4,5],[6,8],[9,11],[12,15]],knee:45,lim:80}};
const SLOT_STATS={weapon:{main:"dmg",sub:["crit","area","cd","xp","hp"]},
 armor:{main:"hp",sub:["armor","regen","dmg","area","luck"]},
 boots:{main:"speed",sub:["hp","armor","cd","magnet","luck"]},
 amulet:{main:"area",sub:["dmg","cd","xp","regen","hp","luck"]},
 ring:{main:"crit",sub:["dmg","magnet","cd","xp","luck","armor"]}};
const r1=v=>Math.round(v*10)/10;
/* one roll inside the rarity's range; q 0..1 = how good */
function rollStat(k,ri,q){ const s=ITEM_STATS[k],[lo,hi]=s.r[ri]; const v=lo+(hi-lo)*q; return s.dec?r1(v):Math.min(hi,lo+Math.floor((hi-lo+1)*Math.min(.999,q))); }
/* 0..1: where this roll sits inside the range of its rarity */
function rollQuality(k,ri,v){ const [lo,hi]=ITEM_STATS[k].r[ri]; return Math.max(0,Math.min(1,(v-lo)/(hi-lo))); }
function basePower(it){ let p=0; for(const k in it.stats){ const [a,b]=ITEM_STATS[k].r[0]; p+=it.stats[k]/((a+b)/2); } return Math.round(p*10)+(it.rarity>=4?40:it.rarity>=3?15:0); }
/* gear totals: straight up to the knee, then every point counts a little less but never nothing */
function softStat(k,x){ const s=ITEM_STATS[k]; if(x<=s.knee)return x; const w=s.lim-s.knee, o=x-s.knee; return s.knee+w*o/(o+w); }
function effStats(it){ const m=plusMul(it.plus),out={}; for(const k in it.stats)out[k]=r1(it.stats[k]*m); return out; }
const ITEM_NAMES={weapon:["과학 지팡이","크리스탈 검","플라즈마 도끼","번개 창","태양 활"],
 armor:["실험복 갑옷","크리스탈 흉갑","용암 방패복","서리 망토","그림자 갑옷"],
 boots:["신속 운동화","구름 신발","번개 부츠","바람 샌들","로켓 신발"],
 amulet:["별빛 목걸이","중력 펜던트","무지개 보석","달빛 목걸이","태양 펜던트"],
 ring:["자석 반지","행운 반지","화염 반지","얼음 반지","번개 반지"]};
const RARITY_PREFIX=["낡은","빛나는","영웅의","전설의","고대의"];
function rollRarity(minR){
 const r=Math.random(); let idx=0;
 // 고대 0.8% · 전설 3.2% · 영웅 14% · 희귀 28% · 일반 54%
 if(r>.992)idx=4; else if(r>.96)idx=3; else if(r>.82)idx=2; else if(r>.54)idx=1;
 return Math.max(idx,minR||0);
}
/* later stages do not break the rarity's range, they only make good rolls more likely */
function genItem(stage,minRarity,forceSlot,forceRarity){
 const slot=forceSlot||pick(Object.keys(SLOTS)), ri=forceRarity!=null?forceRarity:rollRarity(minRarity), rar=RARITIES[ri], pool=SLOT_STATS[slot];
 const keys=[pool.main].concat(pool.sub.slice().sort(()=>Math.random()-.5).slice(0,rar.stats-1)), stats={};
 for(const k of keys)stats[k]=rollStat(k,ri,Math.pow(Math.random(),1/(1+(stage||0)*.05)));
 const it=Gear.give({id:meta.nextItemId++,slot,rarity:ri,plus:0,name:RARITY_PREFIX[ri]+" "+pick(ITEM_NAMES[slot]),stats,v:3});
 it.power=basePower(it); return it;
}
/* total bonus that equipment gives, per stat (sum of all 5 slots) */
function equipStatsRaw(){
 const out={}; for(const slot in meta.equipped){
   const it=meta.inventory.find(i=>i.id===meta.equipped[slot]); if(!it)continue;
   const eff=effStats(it); for(const k in eff)out[k]=r1((out[k]||0)+eff[k]); }
 return out;
}
function equipStats(){ const raw=equipStatsRaw(),out={}; for(const k in raw)out[k]=r1(softStat(k,raw[k])); return out; }
/* rows for item cards: value now, range of this rarity at this enhancement, quality */
function itemStatRows(it){ const m=plusMul(it.plus),main=SLOT_STATS[it.slot].main;
 return Object.keys(it.stats).map(k=>{ const s=ITEM_STATS[k],[lo,hi]=s.r[it.rarity];
   return {k,name:s.name,unit:s.unit,val:r1(it.stats[k]*m),lo:r1(lo*m),hi:r1(hi*m),q:rollQuality(k,it.rarity,it.stats[k]),main:k===main}; })
  .sort((a,b)=>b.main-a.main); }
function itemQuality(it){ const ks=Object.keys(it.stats); return ks.length?Math.round(ks.reduce((a,k)=>a+rollQuality(k,it.rarity,it.stats[k]),0)/ks.length*100):0; }
function itemStatLines(it){
 const out=itemStatRows(it).map(r=>r.name+" +"+r.val+r.unit);
 if(it.sp&&Gear.SP[it.sp])out.push('<span class="spline">★ '+Gear.line(it)+"</span>");
 return out;
}
/* ---- fusion: two +5 items of one rarity -> 20%: one item of the next rarity ---- */
const fuseReady=it=>it.rarity<4&&(it.plus||0)>=FUSE.plus&&!it.locked&&meta.equipped[it.slot]!==it.id;
/* keep = the item that survives a failure, feed = the one used up either way */
function fuseItems(keep,feed,roll){
 if(!keep||!feed||keep===feed||keep.rarity!==feed.rarity||!fuseReady(keep)||!fuseReady(feed))return null;
 const ok=(roll==null?Math.random()*100:roll)<FUSE.rate, gone=ok?[keep.id,feed.id]:[feed.id];
 meta.inventory=meta.inventory.filter(i=>!gone.includes(i.id));
 if(!ok)return {ok:false,item:keep,lost:feed};
 const it=genItem(meta.unlocked,0,pick([keep.slot,feed.slot]),keep.rarity+1); meta.inventory.push(it);
 meta.records.itemsFound++; meta.records.fusions=(meta.records.fusions||0)+1; meta.records.bestRarity=Math.max(meta.records.bestRarity,it.rarity);
 return {ok:true,item:it};
}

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
 phoenix:{slot:"armor",name:"불사조 갑옷",v:[.5,1],desc:v=>"쓰러지면 "+(v>=2?"두 번까지":"한 번")+", 체력 "+pct(Math.min(1,v))+"로 다시 일어나요"},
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
 magnet:{slot:"ring",name:"자석 반지",v:[30,20],less:1,desc:v=>v+"초마다 바닥의 보석을 모두 끌어당겨요"},
 blast:{slot:"ring",name:"폭발 반지",v:[.05,.1],desc:v=>"몬스터를 처치하면 "+pct(v)+" 확률로 그 자리가 폭발해요"},
};
const OF={}; for(const k in SP)(OF[SP[k].slot]=OF[SP[k].slot]||[]).push(k);
/* the special grows with enhancement: +5 x1.15, +9 x1.4 */
const spMul=plus=>(plus||0)>=9?1.4:(plus||0)>=5?1.15:1;
const val=it=>{ const s=SP[it.sp],anc=it.rarity>=4,m=spMul(it.plus); let v=s.v[anc?1:0];
 if(it.sp==="phoenix"&&anc)return m===1.4?2:1; // at 100% already: a +9 one saves you twice
 v=s.less?v/m:v*m; return v>=10?Math.round(v):Math.round(v*1000)/1000; };
/* a new item of this rarity gets its special here (and an ancient one its name) */
function give(it){ if(it.rarity<3)return it; const pool=OF[it.slot]; it.sp=pool[Math.floor(Math.random()*pool.length)];
 if(it.rarity>=4)it.name=SP[it.sp].name; return it; }
function line(it){ return it.sp&&SP[it.sp]?SP[it.sp].desc(val(it)):""; }
/* items saved before v2.0: stats were much higher, ancient items had no special */
const OLD=[1,1.7,2.7,4.2,6];
const V2={mul:[1,1.4,1.85,2.35,2.9],base:{dmg:4,hp:14,speed:3,crit:3,armor:1.4,magnet:10,regen:.35,cd:3,area:5,xp:6,luck:6}};
function migrate(m){ for(const it of m.inventory||[]){ if(it.v>=3)continue; it.stats=it.stats||{};
   if(!(it.v>=2)){ // before v2.0: only the best few stats stay
     const k=V2.mul[it.rarity]/OLD[it.rarity], best=Object.keys(it.stats).sort((a,b)=>it.stats[b]/V2.base[b]-it.stats[a]/V2.base[a]).slice(0,RARITIES[it.rarity].stats), st={};
     for(const s of best)st[s]=it.stats[s]*k; it.stats=st; if(!it.sp)give(it); }
   // v2.1: same stats, moved to the same place inside the new range of the rarity
   for(const s in it.stats){ if(!ITEM_STATS[s]){ delete it.stats[s]; continue; }
     const q=(it.stats[s]/(V2.base[s]*V2.mul[it.rarity])-.8)/.75; it.stats[s]=rollStat(s,it.rarity,Math.max(0,Math.min(1,q))); }
   it.v=3; it.power=basePower(it); } }

/* ---------- in a run ---------- */
function start(){ const g={}; for(const slot in meta.equipped){ const it=meta.inventory.find(x=>x.id===meta.equipped[slot]);
   if(it&&it.sp&&SP[it.sp])g[it.sp]=Math.max(g[it.sp]||0,val(it)); }
 G.gear=g; G.gShield=0; G.gShieldT=g.shield?3:0; G.gPhoenix=g.phoenix?(g.phoenix>=2?2:1):0; G.gAngel=0; G.gKills=0; G.gMag=g.magnet||0; G.gAura=0; G.gProc=0; G.gWasDash=false; G.gHitSet=null; }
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
function revive(){ if(!G.gPhoenix)return false; G.gPhoenix--; const p=G.player; G.revives++; revivePlayer(); p.hp=Math.round(p.maxhp*Math.min(1,G.gear.phoenix||.5)); toast("불사조의 힘! 다시 일어났어요"); updateHud(); return true; }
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
window.Gear={spMul,SP,OF,give,line,migrate,start,tick,hurt,iframeMul,revive,critMul,hit,kill,level,goldMul,dashMul,under,over,val};
})();

/* 받침에 맞는 조사: josa("검","을를") → "검을" */
function josa(w,pair){ w=String(w); const c=w.charCodeAt(w.length-1)-44032; return w+(c>=0&&c<11172?pair[c%28?0:1]:pair[1]); }
