/* SD 서바이버 · 처음 가입한 학생을 위한 튜토리얼
   부엉 박사가 안내: 인사 → 훈련 게임(약 1분) → 메뉴 둘러보기 → 스타터 선물
   meta.tut: "new"(가입 직후) → "tour"(훈련 게임 끝) → "done" · meta.tutGift: 선물 받음 · meta.tutP: 끝낸 실습
   index.html 이 부르는 것: Tut.maybeStart() · Tut.start() · Tut.tick(dt) · Tut.gameQuit() */
(function(){
"use strict";
let T=null,ui=null;
const q=s=>s?document.querySelector(s):null;
const touch=()=>document.body.classList.contains("touch");
const gold=n=>iconImg("goldpouch")+"골드 "+n.toLocaleString(), ruby=n=>rubyIcon()+"루비 "+n+"개";
const P=()=>meta.tutP||(meta.tutP={});
const trainer=()=>meta.inventory.find(i=>i.id===P().wid);

/* ---------- starter gift ---------- */
const STARTER=[["weapon","새싹 박사의 지팡이",{dmg:7,crit:2.7}],["armor","새싹 박사의 실험복",{hp:20,armor:1.2}],["boots","새싹 박사의 운동화",{speed:3,cd:2.4}],
 ["amulet","새싹 박사의 목걸이",{magnet:12,xp:5}],["ring","새싹 박사의 반지",{area:4,luck:5}]];
const GIFT={plus:5,ruby:100,gold:1000};
function giveStarter(){
 if(meta.tutGift)return false; meta.tutGift=1;
 for(const [slot,name,stats] of STARTER){
   const it={id:meta.nextItemId++,slot,rarity:1,plus:GIFT.plus,name,stats:Object.assign({},stats),v:3}; it.power=basePower(it);
   meta.inventory.push(it);
   const cur=meta.inventory.find(x=>x.id===meta.equipped[slot]);
   if(!cur||itemPower(cur)<itemPower(it))meta.equipped[slot]=it.id; }
 _pStatCache=null; meta.ruby+=GIFT.ruby; meta.gold+=GIFT.gold;
 logReward("chest","튜토리얼 완료 선물","새싹 박사 장비 세트 5개 (희귀 +"+GIFT.plus+")",{ruby:GIFT.ruby,gold:GIFT.gold,read:true});
 AudioSys.play("evolve"); renderMenu(); return true; }
const giftHtml=()=>'<div class="tt-gift">'+STARTER.map(s=>'<span class="tt-item">'+iconImg(SLOTS[s[0]].icon,"")+"<i>+"+GIFT.plus+"</i></span>").join("")
 +"</div><div class='tt-sum'>희귀 +"+GIFT.plus+" 장비 세트 · "+ruby(GIFT.ruby)+" · "+gold(GIFT.gold)+"</div>";

/* ---------- part 1: hello ---------- */
const intro=()=>[
 {t:()=>"안녕, <b>"+esc(currentProfile.name)+"</b>! 나는 <b>부엉 박사</b>야. 실험실이 폭주해서 몬스터가 쏟아져 나오고 있어. 네 도움이 필요해!",mood:"right"},
 {t:()=>"나랑 같이 <b>3분</b>만 연습해 보자."+(meta.tutGift?"":" 끝까지 하면 이 선물을 줄게!"),html:()=>meta.tutGift?"":giftHtml(),mood:"win"},
 {at:"#chargrid",tap:1,t:"함께 싸울 <b>영웅</b>을 한 명 눌러서 골라 봐. 영웅마다 시작 무기가 달라!"},
 {at:"#startbtn",tap:1,t:"잘 골랐어! 이제 <b>시작 버튼</b>을 눌러 훈련장으로 가자.",go:startGame},
];
/* ---------- part 2: one-minute practice run ---------- */
const spot=(a,d)=>{ const p=G.player; let x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d; if(Math.hypot(x,y)>ARENA_R-60){ x=p.x-Math.cos(a)*d; y=p.y-Math.sin(a)*d; } return [x,y]; };
function mobs(n){ for(let i=0;i<n;i++){ const [x,y]=spot(rand(0,6.28),rand(360,520)); const e=spawnEnemy(i%4===3?"bat":"slime",x,y); e.dmg=Math.min(e.dmg,5); } }
const play=()=>[
 {t:()=>touch()?"먼저 움직여 볼까? 왼쪽 아래 <b>조이스틱</b>을 끌어 봐!":"먼저 움직여 볼까? <b>W A S D</b> 또는 <b>방향키</b>를 눌러 봐!",hl:()=>touch()?"#joybase":null,
  in(s){ s.x=G.player.x; s.y=G.player.y; s.d=0; },tick(s){ s.d+=Math.hypot(G.player.x-s.x,G.player.y-s.y); s.x=G.player.x; s.y=G.player.y; return s.d/750; }},
 {t:()=>(touch()?"오른쪽 아래 <b>구르기 버튼</b>을":"<b>스페이스</b> 키를")+" 눌러 굴러 봐! 구르는 동안은 <b>무적</b>이라 다치지 않아.",hl:()=>touch()?"#dashbtn":null,
  in(s){ s.n=0; },tick(s){ const on=G.player.dashT>0; if(on&&!s.was)s.n++; s.was=on; return s.n&&!on?1:s.n*.5; }},
 {t:"몬스터가 온다! 공격은 <b>자동</b>이야. 너는 부딪히지 않게 피하면서 <b>15마리</b>를 물리쳐 봐.",
  in(s){ s.k=G.kills; mobs(12); },tick(s){ if(G.enemies.length<5)mobs(6); return (G.kills-s.k)/15; }},
 {t:"몬스터가 남긴 <b>반짝이는 보석</b>을 주우면 경험치가 쌓여. 보석을 모아 <b>레벨 업</b>해 보자!",
  in(){ G.xp=0; G.xpNext=2.6; for(let i=0;i<14;i++){ const [x,y]=spot(i/14*6.28,rand(170,290)); dropGem(x,y,1); } },
  tick(){ if(G.level>=2)return 1; if(!G.gems.length)for(let i=0;i<8;i++){ const [x,y]=spot(rand(0,6.28),200); dropGem(x,y,1); } return Math.min(.99,G.xp/G.xpNext); }},
 {t:'<b class="red">빨간 표시</b>는 “곧 공격이 떨어진다!”는 뜻이야. 빨간 원 <b>밖으로</b> 피해! 급하면 구르기!',
  in(s){ G.xpNext=1e9; s.n=0; s.w=.6; for(const e of G.enemies)if(!e.dead){ e.dead=true; burst(e.x,e.y,8,"#ffffff",200,3); } },
  tick(s,dt){ s.w-=dt; if(s.w<=0&&s.n<4){ s.n++; s.w=1.7; G.zones.push({x:G.player.x,y:G.player.y,r:105,dps:0,t:0,delay:1.5,delayMax:1.5,ttl:.4,meteor:true,hostile:true,color:G.st.accent,dmg:8}); }
   return s.n>=4&&s.w<=0?1:s.n/4*.95; }},
 {t:"왕관을 쓴 <b>중간보스</b>다! 1분과 3분에 나타나서 <b>보물상자</b>와 <b>장비</b>를 떨어뜨려. 쓰러뜨려 봐!",
  in(s){ const [x,y]=spot(rand(0,6.28),330); s.e=spawnEnemy("slime",x,y,{elite:true}); s.e.hp=s.e.maxhp=300; s.e.dmg=8; AudioSys.play("warn"); mobs(4); },
  tick(s){ return s.e.dead?1:1-s.e.hp/s.e.maxhp; }},
 {t:"좋았어! 떨어진 <b>보물상자</b>를 주워 봐. 무기와 능력이 한꺼번에 강해져!",in(s){ s.w=0; },tick(s,dt){ s.w+=dt; return s.w>.4&&!G.pickups.some(k=>k.kind==="chest")?1:0; }},
];
function startGame(){
 T.phase="game"; T.i=0; T.s={}; T.last=null;
 startRun(0,"story",true); T.steps=play(); T.steps[0].in(T.s); paint(); }
function tick(dt){ // called by the game loop instead of the normal monster schedule
 if(!T||T.phase!=="game")return;
 if(T.i>=T.steps.length)return;
 const st=T.steps[T.i],k=Math.min(1,st.tick(T.s,dt)||0); ui.bar.style.width=Math.round(k*100)+"%";
 if(k>=1){ T.i++; T.s={}; AudioSys.play("coin"); if(T.i<T.steps.length){ T.steps[T.i].in(T.s); paint(); } else gameDone(); } }
function gameDone(){ T.phase="menu"; joyRelease(); G.over=true; screen="tut"; T.steps=[{t:"훈련 완료! 정말 잘했어! 진짜 게임에서는 5분을 버티면 나오는 <b>스테이지 보스</b>까지 쓰러뜨려야 해.",mood:"win",btn:"메뉴로 가기",next:startTour}]; T.i=0; AudioSys.play("clear"); paint(); }
function gameQuit(){ if(T)startTour(); else { G=null; toMenu(); } }

/* ---------- part 3: menu tour with real purchases ---------- */
const PRACTICE={gold:150,ruby:2};
function startTour(){
 T.phase="menu"; G=null; toMenu(); if(meta.tut!=="done")meta.tut="tour"; const p=P(); T.paid=false;
 if(!p.paid){ p.paid=1; T.paid=true; meta.gold+=PRACTICE.gold; meta.ruby+=PRACTICE.ruby;
   if(!meta.equipped.weapon){ p.wid=meta.nextItemId++; meta.inventory.push({id:p.wid,slot:"weapon",rarity:0,plus:0,name:"훈련용 나무 지팡이",stats:{dmg:4},power:10,v:3}); } }
 saveStore(); renderMenu(); T.steps=tour(); T.i=-1; next(); }
const tab=(n,t)=>({at:'[data-tab="'+n+'"]',tap:1,t});
function tour(){
 const p=P(), spd=META.find(m=>m.id==="spd"), canBuy=()=>!p.shop&&(meta.up.spd||0)===0&&meta.gold>=spd.cost[0], w=()=>trainer(),
   canEquip=()=>!!w()&&meta.equipped.weapon!==w().id, canForge=()=>!p.forge&&!!w()&&!(w().plus>0)&&meta.gold>=enhanceCost(w()), canPull=()=>!p.gacha&&meta.ruby>=2&&meta.inventory.length<INV_MAX;
 return [
 {t:()=>"이제 메뉴를 하나씩 눌러 보자!"+(T.paid?" 연습하라고 "+gold(PRACTICE.gold)+", "+ruby(PRACTICE.ruby)+(w()?", 훈련용 지팡이":"")+"를 줄게.":""),mood:"right"},
 tab("shop","먼저 <b>상점</b>을 눌러 봐!"),
 {if:canBuy,at:'[data-buy="spd"]',tap:1,t:"골드로 능력을 <b>영구히</b> 키우는 곳이야. <b>빠른 발</b>을 하나 사 볼까?",done(){ p.shop=T.shop=1; }},
 {at:"#tab-shop",t:()=>T.shop?"샀다! 이제 <b>모든 판에서</b> 더 빨리 달릴 수 있어. 게임에서 골드를 모을 때마다 여기에 들러 봐.":"여기서 골드로 능력을 <b>영구히</b> 키울 수 있어. 산 능력은 모든 판에서 계속 쓰여."},
 tab("equip","다음은 <b>장비</b>! 눌러 봐."),
 {if:canEquip,at:()=>'[data-equip="'+p.wid+'"]',tap:1,in(){ equipFilter="all"; equipSel=p.wid; renderEquip(); },t:"가방에 훈련용 지팡이가 있어. <b>장착</b>을 눌러 봐!"},
 {at:".equipwrap",t:"장비는 <b>무기 장식, 갑옷, 신발, 목걸이, 반지</b> 다섯 부위야. 등급은 일반 → 희귀 → 영웅 → 전설 → <b>고대</b> 순으로 강해!"},
 tab("forge","장비를 더 강하게 만드는 <b>강화</b>를 눌러 봐!"),
 {if:canForge,at:"#forgebtn",tap:1,in(){ forgeMode="up"; forgeFilter="all"; forgeSel=p.wid; forgeArm=false; renderForge(); },t:"골드를 내고 망치로 쾅쾅! <b>+1 강화</b>를 눌러 봐.",wait:()=>!forgeBusy,done(){ p.forge=T.forge=1; }},
 {at:"#tab-forge",t:()=>(T.forge?"강화 성공! ":"")+"최대 <b>+9</b>까지 올릴 수 있어. 하지만 <b>+6부터는</b> 실패하면 장비가 깨질 수 있어. 같은 등급 <b>+5 장비 두 개</b>는 <b>합성</b>해서 윗등급을 노려 봐!"},
 tab("gacha","두근두근! <b>뽑기</b>를 눌러 봐."),
 {if:canPull,at:"#gacha1",tap:1,in(){ gachaSlot="any"; renderGacha(); },t:"루비 2개로 장비를 하나 뽑을 수 있어. <b>1번 뽑기</b>를 눌러 봐!",wait:()=>screen!=="gacha",done(){ p.gacha=1; }},
 {at:"#tab-gacha",t:"<b>루비</b>는 스테이지를 클리어하거나 퀴즈 던전, 도전 과제에서 받아. 10번 한꺼번에 뽑으면 <b>1개를 더</b> 줘!"},
 tab("codex","이번에는 <b>도감</b>이야."),
 {at:"#tab-codex",t:"만난 몬스터와 써 본 무기가 여기에 기록돼. <b>과학 지식</b>도 함께 볼 수 있으니 모두 채워 봐!"},
 tab("mission","<b>도전 과제</b>를 눌러 봐!"),
 {at:"#tab-mission",t:"목표를 달성하면 골드, 루비, 장비를 <b>자동으로</b> 받아. 어떤 과제가 있는지 자주 확인해 봐."},
 tab("leaderboard","친구들의 기록이 궁금하지? <b>순위</b>!"),
 {at:"#tab-leaderboard",t:"스토리는 난이도마다 <b>먼저 돌파한 순서</b>, 무한 모드는 <b>오래 버틴 시간</b>, 퀴즈는 <b>연속 정답</b>으로 겨뤄. 최초 돌파에 도전해 봐!"},
 tab("news","이제 <b>소식</b>을 눌러 봐."),
 {at:"#tab-news",t:"선생님의 <b>공지와 선물</b>, 받은 보상이 여기에 모여. <b>쿠폰 코드</b>도 여기서 입력해!"},
 tab("info","마지막 메뉴, <b>내 정보</b>!"),
 {at:"#tab-info",t:"내 기록과 조작법을 볼 수 있어. 이 튜토리얼도 여기서 <b>다시</b> 할 수 있지."},
 tab("play","다 봤어! <b>게임 시작</b>으로 돌아가자."),
 {at:"#modegrid",t:"이야기를 따라가는 <b>스토리</b>, 모두 같은 코스에서 오래 버티기를 겨루는 <b>무한 모드</b>, 문제를 풀고 보상을 받는 <b>과학 퀴즈 던전</b>이 있어."},
 {t:()=>T.got?"약속한 선물이야! 장비는 벌써 입혀 뒀어.":"오늘도 멋졌어! 선물은 전에 받았지? 궁금하면 언제든 다시 와.",in(){ T.got=giveStarter(); meta.tut="done"; saveStore(); },html:()=>T.got?giftHtml():"",mood:"win",btn:()=>T.got?"고마워요!":"다음 ▶"},
 {at:"#startbtn",t:"이제 진짜 모험을 시작할 시간이야. <b>1장 열 실험실</b>부터 도전해 봐. 행운을 빌어!",mood:"right",btn:"끝내기",next:finish},
 ]; }

/* ---------- engine ---------- */
function build(){
 if(ui)return; const r=document.createElement("div"); r.id="tut"; r.hidden=true; r.setAttribute("role","dialog"); r.setAttribute("aria-label","튜토리얼");
 r.innerHTML='<div class="tt-b"></div><div class="tt-b"></div><div class="tt-b"></div><div class="tt-b"></div><div class="tt-spot"></div><div class="tt-hand">▼</div>'
  +'<div class="tt-box"><canvas width="32" height="38" aria-hidden="true"></canvas><div class="tt-main"><div class="tt-top"><b>부엉 박사</b><span></span><button class="tt-skip">건너뛰기</button></div><p aria-live="polite"></p><div class="tt-html"></div><div class="tt-bar"><i></i></div><div class="tt-btns"></div></div></div>';
 document.body.append(r); const c=s=>r.querySelector(s);
 ui={r,b:[...r.querySelectorAll(".tt-b")],spot:c(".tt-spot"),hand:c(".tt-hand"),box:c(".tt-box"),cv:c("canvas"),n:c(".tt-top span"),p:c("p"),html:c(".tt-html"),barw:c(".tt-bar"),bar:c(".tt-bar i"),btns:c(".tt-btns"),skip:c(".tt-skip")};
 ui.skip.onclick=askSkip;
 document.addEventListener("click",onClick,true); window.addEventListener("keydown",onKey,true); }
const step=()=>T&&T.steps&&T.steps[T.i];
const val=v=>typeof v==="function"?v():v;
const target=()=>{ const s=step(); return s&&T.phase==="menu"?q(val(s.at)):null; };
function start(){ if(T||!currentProfile||screen!=="menu")return; build(); AudioSys.init();
 const old=Object.assign({},sel); sel.mode="story"; sel.stage=0; goTab("play"); renderMenu(); // before T exists: from then on taps are blocked
 T={phase:"menu",i:-1,old,miss:0};
 document.body.classList.add("tut-on"); ui.r.hidden=false; $("menu").scrollTop=0;
 if(meta.tut==="tour")startTour(); else { T.steps=intro(); next(); }
 requestAnimationFrame(frame); }
function maybeStart(){ if(currentProfile&&!isMaster()&&(meta.tut==="new"||meta.tut==="tour"))setTimeout(()=>{ if(screen==="menu")start(); },500); }
function finish(){ const o=T.old; T=null; ui.r.hidden=true; document.body.classList.remove("tut-on"); sel.mode=o.mode; sel.diff=o.diff; sel.stage=Math.min(o.stage,meta.unlocked); goTab("play"); renderMenu(); saveStore(); window._overlayClosedAt=performance.now(); }
function next(){ T.wait=false; T.ask=false; do T.i++; while(step()&&step().if&&!step().if()); const s=step(); if(!s)return finish(); if(s.in)s.in(); T.miss=0; T.fit=false; paint(); }
function paint(){ // text and buttons of the current step
 const s=step(); if(!s)return; const game=T.phase==="game";
 ui.p.innerHTML=T.ask?"정말 그만할까? "+(meta.tutGift?"":"<b>선물</b>은 끝까지 해야 받을 수 있어. ")+"<b>내 정보</b>에서 언제든 다시 할 수 있어.":val(T.msg||s.t);
 ui.html.innerHTML=T.ask||!s.html?"":val(s.html); ui.n.textContent=game?"훈련 "+(T.i+1)+" / "+T.steps.length:"";
 ui.barw.hidden=!game||T.ask||!!T.msg; if(game)ui.bar.style.width="0"; ui.skip.hidden=T.ask||!!T.msg; ui.btns.innerHTML="";
 const add=(txt,cls,fn)=>{ const b=document.createElement("button"); b.className="btn "+cls; b.innerHTML=txt; b.onclick=()=>{ AudioSys.init(); AudioSys.play("click"); fn(); }; ui.btns.append(b); return b; };
 if(T.ask){ add("계속 배울래요","",()=>{ T.ask=false; if(T.back){ screen=T.back; T.back=null; } paint(); }); add("그만하기","sub",()=>{ if(T.phase==="game"||screen==="tut"){ G=null; toMenu(); } meta.tut="done"; finish(); }); }
 else if(!game&&!s.tap)add(val(s.btn)||"다음 ▶","",()=>s.next?s.next():next());
 ui.btns.hidden=!ui.btns.children.length; }
function askSkip(){ if(!T||T.ask||T.wait)return; AudioSys.play("click"); if(T.phase==="game"){ if(screen!=="playing")return; T.back="playing"; screen="tut"; G.keys={}; joyRelease(); } T.ask=true; paint(); }
function onClick(e){ // only the highlighted button reacts
 if(!T||T.phase!=="menu"||ui.r.contains(e.target))return; if(T.wait&&screen==="gacha")return;
 const s=step(),el=target(); if(!T.ask&&!T.wait&&s&&s.tap&&el&&el.contains(e.target)&&(e.target.closest("button")||el.matches("button"))){
   if(s.go){ e.stopPropagation(); e.preventDefault(); s.go(); return; }
   T.wait=true; T.at=performance.now(); return; }
 e.stopPropagation(); e.preventDefault(); }
function onKey(e){
 if(!T)return; if(T.ask||T.phase==="menu"){ if(T.wait&&screen==="gacha")return;
   e.stopImmediatePropagation(); e.preventDefault(); if(e.repeat||T.wait||(e.key!=="Enter"&&e.key!==" "))return;
   const b=ui.btns.querySelector("button"),el=target(); if(b)b.click(); else if(el&&el.matches("button"))el.click(); else if(el){ const c=el.querySelector("button.sel")||el.querySelector("button"); if(c)c.click(); } } }
function frame(now){
 if(!T)return; requestAnimationFrame(frame);
 const s=step(); if(!s)return; const W=innerWidth,H=innerHeight,game=T.phase==="game";
 // finished waiting for what the tap set off (forge hammer, gacha cards)
 if(T.wait&&now-T.at>80&&(!s.wait||s.wait())){ if(s.done)s.done(); next(); return; }
 const hide=(T.wait&&screen==="gacha")||(game&&screen==="paused"); ui.r.classList.toggle("off",hide); if(hide)return;
 // practice run: extra words on the level-up and chest screens
 if(game&&!T.ask){ const m=screen==="levelup"?"레벨 업! 셋 중에 하나를 골라 봐. <b>무기</b>와 <b>능력</b>을 모을수록 강해져!":screen==="chest"?"몇 개가 나올까? 다 열리면 <b>받기</b>를 눌러!":null; if(m!==T.msg){ T.msg=m; paint(); } }
 const g=ui.cv.getContext("2d"),ow=PX.owl(T.ask?"wrong":s.mood||"ask",(now/1000%3.4)<.14?1:0); g.imageSmoothingEnabled=false; g.clearRect(0,0,32,38); g.drawImage(ow,Math.round((32-ow.width)/2),38-ow.height-(Math.sin(now/260)>.3?1:0));
 let el=T.ask?null:game?(screen==="playing"&&s.hl?q(val(s.hl)):null):target();
 if(!game&&s.at&&!el&&!T.ask&&!T.wait){ if(++T.miss>90){ next(); return; } } else T.miss=0; // a missing button never traps the student
 if(el&&!T.fit&&!game){ T.fit=true; el.scrollIntoView({block:"center",inline:"center"}); }
 let r=null; if(el){ const a=el.getBoundingClientRect(),pad=game?10:6; r={l:Math.max(4,a.left-pad),t:Math.max(4,a.top-pad),r:Math.min(W-4,a.right+pad),b:Math.min(H-4,a.bottom+pad)}; if(r.r-r.l<8||r.b-r.t<8)r=null; }
 const st=ui.spot.style; ui.r.classList.toggle("game",game&&!T.ask); ui.r.classList.toggle("dim",!game||T.ask); ui.spot.hidden=game&&!r;
 if(r){ st.left=r.l+"px"; st.top=r.t+"px"; st.width=r.r-r.l+"px"; st.height=r.b-r.t+"px"; } else { st.left=W/2+"px"; st.top=H/2+"px"; st.width=st.height="0px"; }
 ui.spot.classList.toggle("none",!r);
 // four walls around the hole catch every other tap; a step without a tap closes the hole too
 const open=r&&s.tap&&!T.wait&&!T.ask,h=open?r:{l:0,t:0,r:0,b:0},set=(i,x,y,w,hh)=>{ const z=ui.b[i].style; z.left=x+"px"; z.top=y+"px"; z.width=Math.max(0,w)+"px"; z.height=Math.max(0,hh)+"px"; };
 if(open){ set(0,0,0,W,h.t); set(1,0,h.b,W,H-h.b); set(2,0,h.t,h.l,h.b-h.t); set(3,h.r,h.t,W-h.r,h.b-h.t); } else { set(0,0,0,W,H); set(1,0,0,0,0); set(2,0,0,0,0); set(3,0,0,0,0); }
 // speech box: below, above or beside the highlighted part, else at the bottom
 const bw=ui.box.offsetWidth,bh=ui.box.offsetHeight; let x=(W-bw)/2,y=(H-bh)/2,arrow=0;
 if(game&&!T.ask){ y=screen==="levelup"||screen==="chest"?(H<560&&screen==="levelup"?4:H-bh-10):Math.min(96,H*.15); }
 else if(r){ const cx=clamp((r.l+r.r)/2-bw/2,10,W-bw-10),cy=clamp((r.t+r.b)/2-bh/2,10,H-bh-10);
   if(H-r.b>=bh+44){ x=cx; y=r.b+34; arrow=-1; } else if(r.t>=bh+44){ x=cx; y=r.t-bh-34; arrow=1; }
   else if(W-r.r>=bw+20){ x=r.r+14; y=cy; } else if(r.l>=bw+20){ x=r.l-bw-14; y=cy; } else y=H-bh-12; }
 ui.box.style.transition=T.seen?"":"none"; T.seen=1; ui.box.style.transform="translate("+Math.round(x)+"px,"+Math.round(y)+"px)";
 ui.hand.hidden=!(open||(game&&r)); if(r){ const up=arrow<0; ui.hand.textContent=up?"▲":"▼"; ui.hand.style.left=(r.l+r.r)/2+"px"; ui.hand.style.top=(up?r.b+2:Math.max(2,r.t-30))+"px"; } }
window.Tut={start,maybeStart,tick,gameQuit,active:()=>!!T};
maybeStart();
})();
