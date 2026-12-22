/* SD 서바이버 · 메뉴 화면 (v2.1)
   로비(도트 과학실) · 상점 · 장비 · 강화/합성 · 뽑기 · 도감 · 도전 과제 · 순위 · 내 정보 · 일시정지.
   index.html의 meta, sel, G, $ 등을 함께 써요. 그림: px/lab.js · 모양: ui.css · 장비 규칙: gear.js · 계정: account.js */
"use strict";
/* ================= FRAME: one page at a time ================= */
const TAB_TITLE={play:"로비",shop:"상점",equip:"장비",forge:"강화 · 합성",gacha:"뽑기",codex:"도감",mission:"도전 과제",leaderboard:"순위",news:"소식",info:"내 정보",admin:"운영"};
let curTab="play";
const tabOpen=n=>curTab===n;
const TAB_RENDER={play:()=>renderLobby(),shop:()=>renderShop(),equip:()=>renderEquip(),forge:()=>renderForge(),gacha:()=>renderGacha(),codex:()=>renderCodex(),mission:()=>renderMissions(),
 leaderboard:()=>renderLeaderboard(),news:()=>renderNews(),info:()=>renderInfo(),admin:()=>renderAdmin()};
const click=()=>{ AudioSys.init(); AudioSys.play("click"); };
function goTab(name){ if(!$("tab-"+name)||(name==="admin"&&!isMaster()))return;
 curTab=name; $("menu").dataset.page=name; $("pagename").textContent=TAB_TITLE[name]; $("stagepop").classList.remove("open"); $("heropop").classList.remove("open");
 document.querySelectorAll("button[data-tab]").forEach(b=>b.classList.toggle("sel",b.dataset.tab===name));
 document.querySelectorAll(".tabpage").forEach(p=>p.classList.toggle("on",p.id==="tab-"+name));
 if(name==="leaderboard")fetchLeaderboard(false); if(name==="news")fetchNews(false);
 renderMenu(); if(name==="mission"&&meta._retroNotice)meta._retroNotice=0; }
function renderMenu(){
 if(currentProfile)checkMissions(); // account-wide goals (shop, gear, quiz) are met in the menu
 const ch=CHARS[sel.char], n=meta.cleared.filter(Boolean).length;
 $("menugold").textContent=meta.gold.toLocaleString(); $("menuruby").textContent=meta.ruby.toLocaleString();
 $("profilename").textContent=currentProfile?currentProfile.name:"로그인 필요";
 $("profilesub").textContent=currentProfile?currentProfile.cls+(isMaster()?" · 테스트":" · 스토리 "+n+"/12"):"";
 const av=$("mavatar"); if(av.dataset.h!==ch.id){ av.dataset.h=ch.id; av.src=pxImg.hero(ch.id); }
 TAB_RENDER[curTab](); scheduleSave(); }
function dialog(html,on){ let d=$("dlg"); if(!d){ d=document.createElement("div"); d.id="dlg"; document.body.append(d); }
 d.innerHTML='<div class="bd" role="dialog" aria-modal="true">'+html+"</div>"; d.classList.add("on"); if(on)on(d); return d; }
function closeDialog(){ const d=$("dlg"); if(d)d.classList.remove("on"); window._overlayClosedAt=performance.now(); }

/* ================= LOBBY ================= */
const LAB_OBJ=[["l","shelf","codex","도감"],["l","trophy","leaderboard","순위"],["l","console","admin","운영"],["r","easel","mission","도전 과제"],["r","board","news","소식"],["r","locker","info","내 정보"]];
let labKey="";
function buildLobby(){
 for(const side of ["l","r"])$("objs-"+side).innerHTML=LAB_OBJ.filter(o=>o[0]===side).map(o=>'<button class="obj" data-tab="'+o[2]+'"'+(o[2]==="admin"?' id="admintab" hidden':"")+' style="--w:'+PX.labObj(o[1]).width+'"><img src="'+PX.labUrl(o[1])+'" alt=""><span class="pxf">'+o[3]+"</span>"+(o[2]==="news"?'<b class="navbadge" data-newsbadge hidden></b>':"")+"</button>").join("");
 $("quick").innerHTML=[["codex","xp"],["leaderboard","podium"],["mission","evo"],["news","mail"],["info","luck"]].map(q=>'<button class="pxf" data-tab="'+q[0]+'" aria-label="'+TAB_TITLE[q[0]]+'" title="'+TAB_TITLE[q[0]]+'"><img src="'+iconPath(q[1])+'" alt=""><span>'+TAB_TITLE[q[0]]+"</span>"+(q[0]==="news"?'<b class="navbadge" data-newsbadge hidden></b>':"")+"</button>").join("");
 ["menu","quiz"].forEach(id=>$(id).style.setProperty("--desk","url("+PX.url("desk",PX.desk(),1)+")"));
 document.querySelectorAll("button[data-tab]").forEach(b=>b.onclick=()=>{ AudioSys.init(); AudioSys.play("tab"); goTab(b.dataset.tab); });
 $("startbtn").onclick=startSelected; $("stagepopx").onclick=()=>{ click(); $("stagepop").classList.remove("open"); };
 addEventListener("resize",()=>{ if(screen==="menu"&&curTab==="play")layoutLab(); }); }
/* the room is drawn to fit: the back wall ends where the furniture stands */
function layoutLab(){
 const m=$("menu"), W=m.clientWidth, H=m.clientHeight; if(!W||curTab!=="play")return;
 const dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1)), port=W<H, k=Math.max(1,Math.floor((port?Math.min(W/330,H/430):Math.min(W/430,H/250))*dpr)/dpr);
 m.style.setProperty("--k",k);
 const mr=m.getBoundingClientRect(), hz=Math.round(($("objs-l").getBoundingClientRect().bottom-mr.top)/k-12), w=Math.ceil(W/k), h=Math.ceil(H/k), key=[w,h,hz].join();
 const hb=$("chargrid").getBoundingClientRect(), tag=$("chargrid").querySelector(".tag"), fh=PX.heroSheet(CHARS[0].id).height+6;
 $("chargrid").style.setProperty("--hs",Math.max(2,Math.min(8,Math.floor(Math.min((hb.height-(tag?tag.offsetHeight:50)-12)/fh,hb.width/3/34)))));
 if(key===labKey)return; labKey=key; const cv=$("labbg"), art=PX.lab(w,h,Math.max(20,hz)); cv.width=w; cv.height=h; cv.style.width=w*k+"px"; cv.style.height=h*k+"px"; cv.getContext("2d").drawImage(art,0,0); }
function renderLobby(){
 const mode=sel.mode, endl=mode==="endless", quiz=mode==="quiz", left=quizLeft(), r=meta.records, vh=!meta.cleared[11];
 if(sel.stage>meta.unlocked)sel.stage=meta.unlocked; if(vh&&sel.diff===3)sel.diff=1;
 const s=endl?COURSE[0]:sel.stage, st=STAGES[s], ch=CHARS[sel.char];
 $("modegrid").innerHTML=[["story","스토리"],["endless","무한 모드"],["quiz","퀴즈 던전"]].map(m=>'<button data-mode="'+m[0]+'" class="'+(mode===m[0]?"sel":"")+'">'+m[1]+"</button>").join("");
 const scr=$("stageshow"); scr.style.backgroundImage=quiz?"url("+PX.url("quizbg",quizBackdrop(),2)+")":"url("+pxImg.map(s)+")";
 if(quiz)scr.innerHTML='<h3><small>3~6학년 과학 문제 '+(window.QUIZ_BANK||[]).length+'개</small>과학 퀴즈 던전</h3><span class="stamp'+(left?"":" no")+'">오늘 '+(isMaster()?"무제한":left+"번 남음")+'</span><img class="owl" src="'+PX.url("owl:ask",PX.owl("ask",0),1)+'" alt="">'
   +'<div class="rules"><b>생명 '+QUIZ.lives+"개</b>로 최대 "+QUIZ.max+"문제<br>한 문제에 <b>"+QUIZ.sec+"초</b><br>10·15·20개째마다 <b>루비</b></div>"
   +'<div class="foot">최고 연속 정답 '+(r.quizStreakBest||0)+"개 · 한 판 최고 "+r.quizBest+"개</div>";
 else scr.innerHTML='<h3><small>'+(endl?"모두 같은 코스":s>=11?"최종장":(s+1)+"장")+"</small>"+(endl?"무한 모드":esc(st.short))+"</h3>"
   +'<span class="stamp'+(endl||meta.cleared[s]?"":" no")+'">'+(endl?"최고 "+(r.endlessBest?fmtTime(r.endlessBest):"기록 없음"):meta.cleared[s]?"클리어":"도전 중")+"</span>"
   +'<img class="boss" src="'+pxImg.boss(s)+'" alt="'+esc(st.bossName)+'">'
   +(endl?"":'<button class="arr l" data-ss="-1" aria-label="이전 스테이지"'+(s>0?"":" disabled")+'>◀</button><button class="arr r" data-ss="1" aria-label="다음 스테이지"'+(s<Math.min(11,meta.unlocked)?"":" disabled")+">▶</button>")
   +'<div class="foot">'+(endl?"5분마다 보스, 잡으면 다음 무대로":'<span class="pips">'+STAGES.map((_,i)=>'<i class="'+(meta.cleared[i]?"done ":"")+(i===s?"on":"")+'"></i>').join("")+"</span>")+'<button id="sslist">'+(endl?"코스 보기":"스테이지 목록")+"</button></div>";
 $("chargrid").innerHTML=CHARS.map((c,i)=>'<button class="hero'+(sel.char===i?" sel":"")+'" data-char="'+i+'" aria-pressed="'+(sel.char===i)+'">'+pxHeroHtml(c.id,"",c.name)+'<div class="tag pxf"><b>'+c.name+" <small>Lv."+heroLv(c.id).l+"</small></b><span>"+iconImg(c.weapon)+c.role+'</span><em>'+(sel.char===i?"✔ 선택됨":"선택하기")+"</em></div>"+(sel.char===i?'<i class="grow">성장 보기 ▶</i>':"")+"</button>").join("");
 const inf=Stage.INFO[st.id]||{}, wu=mode==="story"?Object.keys(WEAPON_UNLOCK).filter(k=>WEAPON_UNLOCK[k].stage===s):[];
 $("startinfo").innerHTML=quiz?"<h3>퀴즈로 보상을 모아요</h3><p>"+(left>0?"많이 맞힐수록 한 문제의 골드가 커져요. 탈락해도 모은 보상은 가져가요.":"오늘은 "+QUIZ.perDay+"번 모두 도전했어요. 내일 다시 만나요!")+"</p>"
   :endl?"<h3>얼마나 오래 버틸까요?</h3><p>모두 같은 코스와 난이도예요. 오래 버틸수록 몬스터가 강해지고, 기록은 순위에 올라가요.</p>"
   :"<h3>보스 "+esc(st.bossName)+"</h3><p>"+inf.pat+(inf.sig?" · 새 몬스터 "+MON_INFO[inf.sig][0]:"")+"</p>"
     +'<p class="rw">'+rubyIcon()+"1~5 "+iconImg("goldpouch")+DIFFS[sel.diff].gold+"배"+(meta.cleared[s]?"":wu.map(k=>" "+iconImg(k)+"새 무기!").join(""))+(vh&&s>=11?" · 깨면 매우 어려움이 열려요":"")+"</p>";
 $("diffseg").innerHTML=endl||quiz?"":DIFFS.map((d,i)=>{ const lock=i===3&&vh; return '<button class="pxf'+(sel.diff===i?" sel":"")+'" data-diff="'+i+'"'+(lock?' disabled title="최종장을 깨면 열려요"':"")+">"+d.name+"</button>"; }).join("");
 $("diffseg").hidden=endl; const note=quiz?wrongNote().length:0; if(quiz){ $("diffseg").innerHTML='<button class="pxf fix" id="reviewbtn"'+(note?"":" disabled")+">"+(note?"오답 노트 · "+note+"문제 다시 풀기":"오답 노트가 비어 있어요")+"</button>"; $("reviewbtn").onclick=()=>startQuiz("review"); }
 renderDailyBar();
 $("startbtn").textContent=quiz?"퀴즈 던전 입장":endl?"무한 모드 시작":"게임 시작"; $("startbtn").disabled=quiz&&left<1;
 const re=()=>{ click(); renderMenu(); };
 document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{ sel.mode=b.dataset.mode; re(); });
 document.querySelectorAll("[data-char]").forEach(b=>b.onclick=()=>{ const same=sel.char===+b.dataset.char; sel.char=+b.dataset.char; re(); if(same&&!(window.Tut&&Tut.active()))openHero(); });
 document.querySelectorAll("[data-diff]").forEach(b=>b.onclick=()=>{ sel.diff=+b.dataset.diff; re(); });
 scr.querySelectorAll("[data-ss]").forEach(b=>b.onclick=()=>{ sel.stage=clamp(sel.stage+ +b.dataset.ss,0,Math.min(11,meta.unlocked)); re(); });
 if($("sslist"))$("sslist").onclick=()=>{ click(); renderStageList(); $("stagepop").classList.add("open"); };
 layoutLab(); }
function quizBackdrop(){ const c=document.createElement("canvas"); c.width=240; c.height=84; PX.quizScene(c.getContext("2d"),{t:0,hero:CHARS[0].id,mood:"none",since:9,empty:true}); const o=document.createElement("canvas"); o.width=120; o.height=60; o.getContext("2d").drawImage(c,0,0,120,60,0,0,120,60); return o; }
function renderStageList(){ const endl=sel.mode==="endless", best=meta.records.endlessBest;
 $("stagesec").textContent=endl?"무한 모드 코스 (모두 같은 순서)":"스테이지 고르기";
 $("stagegrid").innerHTML=(endl?COURSE:STAGES.map((_,i)=>i)).map((s,i)=>{ const st=STAGES[s], lock=!endl&&s>meta.unlocked, bestD=[3,2,1,0].find(d=>(meta.clears||{})[s+"-"+d]);
  return '<button class="stagetile pxf'+(!endl&&sel.stage===s?" sel":"")+'" data-stage="'+s+'"'+(lock||endl?" disabled":"")+(endl?' style="filter:none;background-image:url('+pxImg.map(s)+')"':' style="background-image:url('+pxImg.map(s)+')"')+'><img src="'+pxImg.boss(s)+'" alt="">'
   +"<b><small>"+(endl?(i+1)+"번째 무대":stageLabel(s))+"</small>"+(lock?"잠김":esc(st.short))+"</b><em>"+(endl?(best>=i*300&&best>0?"가 봤어요":""):meta.cleared[s]?"클리어"+(bestD!=null?" · "+DIFFS[bestD].name:""):"")+"</em></button>"; }).join("");
 document.querySelectorAll("#stagegrid [data-stage]").forEach(b=>b.onclick=()=>{ sel.stage=+b.dataset.stage; click(); $("stagepop").classList.remove("open"); renderMenu(); }); }

/* ================= SHOP ================= */
let refundArm=0;
function renderShop(){
 const group=g=>'<h2>'+META_GROUPS[g]+'</h2><div class="shopgrid">'+META.filter(m=>(m.grp||0)===g).map(m=>{ const lv=meta.up[m.id], n=m.cost.length, max=lv>=n, cost=m.cost[lv];
   return '<div class="ware pxf"><div class="icell">'+iconImg(m.icon,"")+"</div><div><h4>"+m.name+"</h4><p>"+m.desc+'</p></div><div class="foot"><span class="pips" title="'+lv+" / "+n+'단계">'+m.cost.map((_,i)=>'<i class="'+(i<lv?"on":"")+'"></i>').join("")+"</span>"
    +'<button class="btn" data-buy="'+m.id+'"'+(max||meta.gold<cost?" disabled":"")+">"+(max?"최대":iconImg("goldpouch")+cost.toLocaleString())+"</button></div></div>"; }).join("")+"</div>";
 const keep=document.querySelector(".shoplist"), top=keep?keep.scrollTop:0, spent=META.some(m=>meta.up[m.id]>0);
 $("tab-shop").innerHTML='<div class="keeper"><div class="bubble pxf">'+(refundArm?"정말 되돌릴까? 산 강화가 모두 0단계가 되고 쓴 골드를 전부 돌려줄게.":"어서 와! 여기서 산 강화는 <b>모든 판</b>에서 계속 쓰여. 쓰러져도 골드는 안 사라져.")+'</div><img class="owlimg" src="'+PX.url("owl:right",PX.owl("right",0),1)+'" alt="부엉 박사"><div class="counter"></div>'
  +'<button class="btn '+(refundArm?"danger":"sub")+'" id="refundbtn"'+(spent?"":" disabled")+">"+(refundArm?"네, 전부 환불":"강화 되돌리기")+"</button></div>"
  +'<div class="shoplist">'+[0,1,2].map(group).join("")+"</div>";
 document.querySelector(".shoplist").scrollTop=top;
 document.querySelectorAll("[data-buy]").forEach(el=>el.onclick=()=>{ const m=META.find(x=>x.id===el.dataset.buy), lv=meta.up[m.id]; if(lv>=m.cost.length||meta.gold<m.cost[lv])return;
   meta.gold-=m.cost[lv]; meta.up[m.id]++; refundArm=0; AudioSys.init(); AudioSys.play("coin"); renderMenu(); });
 $("refundbtn").onclick=()=>{ if(!refundArm){ refundArm=1; click(); renderShop(); setTimeout(()=>{ if(refundArm){ refundArm=0; if(tabOpen("shop"))renderShop(); } },5000); return; }
   refundArm=0; let back=0; META.forEach(m=>{ for(let i=0;i<meta.up[m.id];i++)back+=m.cost[i]; meta.up[m.id]=0; }); meta.gold+=back; AudioSys.play("coin"); toast("골드 "+back.toLocaleString()+"을 돌려받았어요"); renderMenu(); }; }

/* ================= ITEMS: tiles and detail card ================= */
let equipFilter="all",equipPulse=null,equipSel=null;
const isEq=it=>meta.equipped[it.slot]===it.id, eqItem=slot=>meta.inventory.find(x=>x.id===meta.equipped[slot]);
const bySort=(a,b)=>isEq(b)-isEq(a)||b.rarity-a.rarity||itemPower(b)-itemPower(a);
function itemTile(it,attr,cls){ const cur=eqItem(it.slot), up=!isEq(it)&&(!cur||itemPower(it)>itemPower(cur));
 return '<button class="tile r-'+RARITIES[it.rarity].id+(cls||"")+'" '+(attr||"")+' title="'+esc(it.name)+'" aria-label="'+esc(it.name)+(it.plus?" +"+it.plus:"")+'">'+ItemArt.img(it,"")+(it.plus?'<span class="plusbadge">+'+it.plus+"</span>":"")
  +(isEq(it)?'<span class="mk">착용</span>':"")+(it.locked?'<span class="mk lock">잠금</span>':up?'<span class="mk up">▲</span>':"")+"</button>"; }
function filterChips(attr,cur){ const inv=meta.inventory; return '<button data-'+attr+'="all" class="pxf'+(cur==="all"?" sel":"")+'">전체 '+inv.length+"</button>"
 +Object.keys(SLOTS).map(s=>'<button data-'+attr+'="'+s+'" class="pxf'+(cur===s?" sel":"")+'" aria-label="'+SLOTS[s].name+'">'+iconImg(SLOTS[s].icon,"")+inv.filter(x=>x.slot===s).length+"</button>").join(""); }
const fmtStat=(v,k)=>"+"+v+ITEM_STATS[k].unit;
/* each stat with the range its rarity can roll, and where this one landed */
function statRows(it){ return itemStatRows(it).map(r=>'<div class="srow r-'+RARITIES[it.rarity].id+(r.main?" main":"")+'"><span>'+r.name+"</span><b>"+fmtStat(r.val,r.k)+'</b><div class="rng" title="'+RARITIES[it.rarity].name+' 등급에서 나올 수 있는 범위"><span>'+r.lo+'</span><i style="--q:'+Math.max(6,Math.round(r.q*100))+'%"></i><span>'+r.hi+"</span></div></div>").join("")
 +(it.sp&&Gear.SP[it.sp]?'<div class="spline">'+(it.rarity>=4?"고유 능력":"특수 능력")+": "+Gear.line(it)+"</div>":""); }
function itemHead(it){ const rar=RARITIES[it.rarity];
 return '<div class="top"><div class="tile r-'+rar.id+'">'+ItemArt.img(it,"")+(it.plus?'<span class="plusbadge">+'+it.plus+"</span>":"")+"</div><div><h3>"+esc(it.name)+'</h3><div class="meta"><b class="rarity-'+rar.id+'">'+rar.name+"</b> · "+SLOTS[it.slot].name+"<br>전투력 "+itemPower(it)+" · 품질 "+itemQuality(it)+"%</div></div></div>"; }
function itemDetail(it){ const eq=isEq(it), cur=eqItem(it.slot), d=cur?itemPower(it)-itemPower(cur):0;
 const cmp=eq?'<span class="cmp">지금 착용하고 있어요</span>':!cur?'<span class="cmp up">비어 있는 부위예요!</span>':d>0?'<span class="cmp up">▲ 착용 중인 장비보다 전투력 +'+d+"</span>":d<0?'<span class="cmp down">▼ 착용 중인 장비보다 전투력 '+d+"</span>":'<span class="cmp">착용 중인 장비와 전투력이 같아요</span>';
 return itemHead(it)+cmp+statRows(it)+'<div class="acts">'+(eq?'<button class="btn sub" data-unequip="'+it.slot+'">벗기</button>':'<button class="btn" data-equip="'+it.id+'">장착</button>')
  +'<button class="btn sub" data-goforge="'+it.id+'">'+((it.plus||0)>=9?"+9 완성":"강화")+'</button><button class="btn sub" data-sell="'+it.id+'"'+(eq||it.locked?" disabled":"")+">판매 "+iconImg("goldpouch")+sellPrice(it)+'</button><button class="btn sub" data-lock="'+it.id+'">'+(it.locked?"잠금 풀기":"잠그기")+"</button></div>"
  +'<p class="mini-note" style="margin-top:8px">막대는 '+RARITIES[it.rarity].name+" 등급에서 나올 수 있는 범위예요. 오른쪽에 가까울수록 좋은 장비예요.</p>"; }
function renderEquip(){
 const eq=equipStats(), raw=equipStatsRaw(), ch=CHARS[sel.char], pulse=equipPulse; equipPulse=null; let power=0; for(const s in SLOTS)if(eqItem(s))power+=itemPower(eqItem(s));
 const box=slot=>{ const it=eqItem(slot), c=(equipFilter===slot?" sel":"")+(pulse===slot?" pulse":""); return it?itemTile(it,'data-slotfilter="'+slot+'"',c).replace('<span class="mk">착용</span>',""):'<button class="tile empty'+c+'" data-slotfilter="'+slot+'" title="'+SLOTS[slot].name+'">'+iconImg(SLOTS[slot].icon,"")+"</button>"; };
 const keys=Object.keys(ITEM_STATS).filter(k=>eq[k]), sps=Object.keys(SLOTS).map(eqItem).filter(it=>it&&it.sp&&Gear.SP[it.sp]), soft=keys.some(k=>raw[k]>eq[k]);
 const shown=meta.inventory.filter(it=>equipFilter==="all"||it.slot===equipFilter).sort(bySort);
 const it=shown.find(x=>x.id===equipSel)||shown.find(x=>!isEq(x))||shown[0]; if(it)equipSel=it.id;
 const bg=document.querySelector("#tab-equip .baggrid"), top=bg?bg.scrollTop:0;
 $("tab-equip").innerHTML='<div class="equipwrap blue pxf"><div class="dollrow"><div class="col">'+box("weapon")+box("armor")+box("boots")+'</div><div class="mid">'+ch.name+"<small>"+ch.role+"</small>"+pxHeroHtml(ch.id,"",ch.name)+'</div><div class="col">'+box("amulet")+box("ring")+"</div></div>"
   +'<div class="power">전투력<b>'+power+"</b></div>"
   +(keys.length?keys.map(k=>'<div class="sumrow'+(raw[k]>eq[k]?" soft":"")+'"><span>'+ITEM_STATS[k].name+"</span><b>"+fmtStat(eq[k],k)+"</b></div>").join(""):"<p>아직 착용한 장비가 없어요. 중간보스와 보스가 장비를 떨어뜨려요.</p>")
   +(soft?'<p class="mini-note" style="color:#ffe0a0;margin-top:6px">노란 능력치는 많이 모여서 조금씩 덜 올라요. 멈추지는 않아요.</p>':"")
   +sps.map(x=>'<div class="spnow">★ '+Gear.line(x)+"</div>").join("")+"</div>"
  +'<div class="bagcol"><div class="chips tight">'+filterChips("efilter",equipFilter)+'</div>'
   +(shown.length?'<div class="baggrid">'+shown.map(x=>itemTile(x,'data-itemsel="'+x.id+'"',x===it?" sel":"")).join("")+"</div>":'<div class="empty-note" style="flex:1">'+(meta.inventory.length?"이 부위 장비가 아직 없어요.":"가방이 비어 있어요.<br>중간보스(왕관 몬스터)와 보스를 잡거나<br>뽑기로 장비를 모아 보세요!")+"</div>")
   +'<div class="chips"><span class="mini-note" style="align-self:center">가방 '+meta.inventory.length+" / "+INV_MAX+'</span><button class="right pxf" id="bulkopen"'+(meta.inventory.length?"":" disabled")+">"+iconImg("goldpouch","")+"한꺼번에 팔기</button></div></div>"
  +'<div class="idet pxf">'+(it?itemDetail(it):'<div class="empty-note">장비를 누르면 자세히 볼 수 있어요.</div>')+"</div>";
 const b2=document.querySelector("#tab-equip .baggrid"); if(b2)b2.scrollTop=top;
 const on=(k,f)=>document.querySelectorAll("#tab-equip [data-"+k.replace(/[A-Z]/g,c=>"-"+c.toLowerCase())+"]").forEach(el=>el.onclick=()=>f(el.dataset[k],el)), find=id=>meta.inventory.find(x=>x.id===+id);
 on("slotfilter",v=>{ equipFilter=equipFilter===v?"all":v; const e=eqItem(v); if(e)equipSel=e.id; click(); renderEquip(); });
 on("itemsel",v=>{ equipSel=+v; click(); renderEquip(); }); on("efilter",v=>{ equipFilter=v; click(); renderEquip(); });
 on("equip",v=>{ const x=find(v); if(!x)return; meta.equipped[x.slot]=x.id; equipPulse=x.slot; _pStatCache=null; AudioSys.init(); AudioSys.play("equip"); renderMenu(); });
 on("unequip",v=>{ delete meta.equipped[v]; _pStatCache=null; click(); renderMenu(); });
 on("lock",v=>{ const x=find(v); if(!x)return; x.locked=!x.locked; AudioSys.play(x.locked?"equip":"click"); renderMenu(); });
 on("goforge",v=>{ forgeMode="up"; forgeSel=+v; forgeArm=false; forgeResult=null; forgeFilter="all"; click(); goTab("forge"); });
 on("sell",v=>{ const x=find(v); if(!x||isEq(x)||x.locked)return; const go=()=>{ meta.inventory=meta.inventory.filter(i=>i!==x); meta.gold+=sellPrice(x); AudioSys.play("sell"); closeDialog(); renderMenu(); };
   if(x.rarity<3&&!(x.plus>=5))return go();
   dialog("<h3>정말 팔까요?</h3><p>"+RARITIES[x.rarity].name+" 등급 <b>"+esc(x.name)+(x.plus?" +"+x.plus:"")+"</b> 장비를 골드 "+sellPrice(x)+'에 팔아요. 되돌릴 수 없어요.</p><div class="bdbtns"><button class="btn sub" id="dno">취소</button><button class="btn danger" id="dyes">팔기</button></div>',()=>{ $("dno").onclick=closeDialog; $("dyes").onclick=go; }); });
 $("bulkopen").onclick=()=>{ click(); openBulkSell(); }; }
/* ---- sell many at once ---- */
const bulkOpt={rar:[true,true,false,false,false],keepPlus:true};
const inScope=it=>(equipFilter==="all"||it.slot===equipFilter)&&!isEq(it)&&!it.locked;
function bulkTargets(){ return meta.inventory.filter(it=>inScope(it)&&bulkOpt.rar[it.rarity]&&!(bulkOpt.keepPlus&&(it.plus||0)>0)); }
function bulkBox(html){ let d=$("bulkdlg"); if(!d){ d=document.createElement("div"); d.id="bulkdlg"; document.body.append(d); d.addEventListener("click",e=>{ if(e.target===d)closeBulkSell(); }); } d.innerHTML='<div class="bd">'+html+"</div>"; d.classList.add("on"); return d; }
function closeBulkSell(){ const d=$("bulkdlg"); if(d)d.classList.remove("on"); window._overlayClosedAt=performance.now(); }
function openBulkSell(){
 const pool=meta.inventory.filter(inScope), t=bulkTargets(), gold=t.reduce((a,it)=>a+sellPrice(it),0);
 const d=bulkBox("<h3>한꺼번에 팔기</h3><p>"+(equipFilter==="all"?"모든 부위":SLOTS[equipFilter].name+" 부위")+'에서 고른 등급을 팔아요. 착용 중이거나 잠근 장비는 팔지 않아요.</p><div class="rarchips">'
  +RARITIES.map((r,i)=>'<button class="r-'+r.id+(bulkOpt.rar[i]?" on":"")+'" data-bulkrar="'+i+'">'+r.name+"<small>"+pool.filter(it=>it.rarity===i).length+"개</small></button>").join("")+"</div>"
  +'<label><input type="checkbox" id="bulkkeep"'+(bulkOpt.keepPlus?" checked":"")+'> 강화한 장비(+1 이상)는 남기기</label><div class="bdsum"><span>'+t.length+"개</span><span>골드 +"+gold.toLocaleString()+'</span></div><div class="bdbtns"><button class="btn sub" id="bulkcancel">취소</button><button class="btn" id="bulkgo"'+(t.length?"":" disabled")+">"+(t.length?t.length+"개 팔기":"팔 장비 없음")+"</button></div>");
 d.querySelectorAll("[data-bulkrar]").forEach(b=>b.onclick=()=>{ const i=+b.dataset.bulkrar; bulkOpt.rar[i]=!bulkOpt.rar[i]; click(); openBulkSell(); });
 $("bulkkeep").onchange=e=>{ bulkOpt.keepPlus=e.target.checked; click(); openBulkSell(); }; $("bulkcancel").onclick=closeBulkSell;
 $("bulkgo").onclick=()=>{ const list=bulkTargets(), ids=new Set(list.map(it=>it.id)); let g=0; for(const it of list)g+=sellPrice(it); meta.inventory=meta.inventory.filter(it=>!ids.has(it.id)); meta.gold+=g;
   closeBulkSell(); AudioSys.play("sell"); toast(list.length+"개 판매! 골드 +"+g.toLocaleString()); saveStore(); renderMenu(); }; }
function gachaBagWarn(count,n,free){
 bulkBox("<h3>가방이 "+(free<=0?"가득 찼어요":"거의 찼어요")+"</h3><p>가방 "+meta.inventory.length+" / "+INV_MAX+"칸이에요. 지금 "+n+"개를 뽑으면 <b>"+(n-Math.max(0,free))+'개</b>는 가방에 못 들어가고 골드로 바뀌어요.</p><div class="bdbtns"><button class="btn sub" id="bulkcancel">취소</button><button class="btn sub" id="bagsell">가방 비우기</button><button class="btn" id="baggo">그래도 뽑기</button></div>');
 AudioSys.play("denied"); $("bulkcancel").onclick=closeBulkSell; $("bagsell").onclick=()=>{ closeBulkSell(); equipFilter="all"; goTab("equip"); setTimeout(openBulkSell,120); }; $("baggo").onclick=()=>{ closeBulkSell(); doGacha(count,true); }; }

/* ================= FORGE: enhance + fusion ================= */
let forgeMode="up",forgeSel=null,forgeBusy=false,forgeArm=false,forgeResult=null,forgeFilter="all",fuse={a:null,b:null,out:null,arm:false};
function renderForge(){ if(forgeBusy)return; const ready=meta.inventory.filter(fuseReady).length;
 $("tab-forge").innerHTML='<div class="chips"><button class="pxf'+(forgeMode==="up"?" sel":"")+'" data-fmode="up">'+iconImg("hammer","")+'강화</button><button class="pxf'+(forgeMode==="fuse"?" sel":"")+'" data-fmode="fuse">'+iconImg("fuse","")+"합성"+(ready>1?" <small>재료 "+ready+"개</small>":"")+"</button></div>"+(forgeMode==="up"?forgeUpHtml():fuseHtml());
 document.querySelectorAll("[data-fmode]").forEach(b=>b.onclick=()=>{ forgeMode=b.dataset.fmode; forgeResult=null; fuse.out=null; click(); renderForge(); });
 (forgeMode==="up"?bindForgeUp:bindFuse)(); }
function forgeUpHtml(){ const inv=meta.inventory; if(!inv.find(i=>i.id===forgeSel))forgeSel=(inv.slice().sort(bySort)[0]||{}).id;
 const it=inv.find(i=>i.id===forgeSel), list=inv.filter(i=>forgeFilter==="all"||i.slot===forgeFilter).sort(bySort), res=forgeResult, rar=it&&RARITIES[it.rarity], plus=it?it.plus||0:0, max=plus>=9, rate=it&&!max?ENHANCE[plus+1]:null, cost=it&&!max?enhanceCost(it):0;
 let info; if(!it)info='<div class="empty-note">강화할 장비가 없어요. 중간보스와 보스를 잡거나 뽑기로 모아 보세요!</div>';
 else{ const now=effStats(it), nx=max?null:effStats(Object.assign({},it,{plus:plus+1})), sp=it.sp&&plus<9?(plus<5?"+5":"+9"):"";
  info="<h3>"+esc(it.name)+(plus?' <span class="plusbadge">+'+plus+"</span>":"")+'</h3><div class="mini-note"><b class="rarity-'+rar.id+'">'+rar.name+"</b> · "+SLOTS[it.slot].name+" · 전투력 "+itemPower(it)+(isEq(it)?" · 착용 중":"")+'</div><div class="nx">'
   +itemStatRows(it).map(r=>"<span>"+r.name+"</span><b>"+fmtStat(now[r.k],r.k)+"</b><em>"+(nx?"▶ "+fmtStat(nx[r.k],r.k):"")+"</em>").join("")+"</div>"+(sp?'<p class="mini-note">'+sp+"이 되면 특수 능력도 더 강해져요.</p>":"")
   +(max?"<p>최대 강화예요! 능력치가 처음의 "+plusMul(9).toFixed(1)+"배가 됐어요.</p>":'<div class="rate pxf"><i class="ok" style="flex:'+rate[0]+'">성공 '+rate[0]+"%</i>"+(100-rate[0]-rate[1]>0?'<i class="no" style="flex:'+(100-rate[0]-rate[1])+'">유지 '+(100-rate[0]-rate[1])+"%</i>":"")+(rate[1]?'<i class="bad" style="flex:'+rate[1]+'">파괴 '+rate[1]+"%</i>":"")+"</div>")
   +'<div class="forge-bar" id="forgebar"><i></i></div><button class="btn big'+(forgeArm?" danger":"")+'" id="forgebtn"'+(max||meta.gold<cost?" disabled":"")+">"+(max?"+9 완성":forgeArm?"깨질 수 있어요. 그래도 강화":"+"+(plus+1)+" 강화 "+iconImg("goldpouch")+cost.toLocaleString())+"</button>"+(!max&&meta.gold<cost?'<p class="cmp down">골드가 부족해요.</p>':""); }
 return '<div class="forge"><div class="bagcol"><div class="chips tight">'+filterChips("ffilter",forgeFilter)+'</div><div class="forge-items">'+list.map(x=>itemTile(x,'data-forgesel="'+x.id+'"',x===it?" sel":"")).join("")+"</div></div>"
  +'<div class="workshop pxf r-'+(rar?rar.id:"common")+'" id="anvilwrap"><img class="anvil" src="'+PX.labUrl("anvil")+'" alt="">'+(it?'<div id="anvilitem">'+ItemArt.img(it,"")+(plus?'<span class="plusbadge">+'+plus+"</span>":"")+"</div>":"")+'<img id="hammer" src="'+PX.labUrl("mallet")+'" alt=""><canvas class="forgefx" id="forgefx"></canvas>'
  +(res?'<div class="forge-res pxf res-'+res.kind+'" role="status">'+res.text+"</div>":"")+'</div><div class="forge-info">'+info+"</div></div>"; }
function bindForgeUp(){
 document.querySelectorAll("[data-ffilter]").forEach(b=>b.onclick=()=>{ forgeFilter=b.dataset.ffilter; click(); renderForge(); });
 document.querySelectorAll("[data-forgesel]").forEach(b=>b.onclick=()=>{ forgeSel=+b.dataset.forgesel; forgeArm=false; forgeResult=null; click(); renderForge(); });
 if($("forgebtn"))$("forgebtn").onclick=doForge; }
/* square pixel sparks */
const forgeFx={parts:[],run:false,last:0};
function forgeBurst(n,color,power){ const cv=$("forgefx"); if(!cv)return; const cx=cv.clientWidth/2, cy=cv.clientHeight*.55;
 for(let i=0;i<n;i++){ const a=rand(0,6.283), sp=rand(.35,1)*(power||420); forgeFx.parts.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-120,t:0,ttl:rand(.35,.9),color:pick(color||["#ffe27a","#ffb03a","#fff6d0"]),w:pick([4,6,8])}); }
 if(!forgeFx.run){ forgeFx.run=true; forgeFx.last=performance.now(); requestAnimationFrame(forgeTick); } }
function forgeTick(now){ const cv=$("forgefx"); if(!cv||!forgeFx.parts.length){ forgeFx.run=false; forgeFx.parts=[]; return; }
 const dt=Math.min(.05,(now-forgeFx.last)/1000), W=cv.clientWidth, H=cv.clientHeight; forgeFx.last=now; if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
 const c=cv.getContext("2d"); c.clearRect(0,0,W,H); for(const q of forgeFx.parts){ q.t+=dt; q.vy+=900*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; const w=q.t>q.ttl*.6?q.w/2:q.w; c.fillStyle=q.color; c.fillRect(Math.round(q.x/2)*2,Math.round(q.y/2)*2,w,w); }
 forgeFx.parts=forgeFx.parts.filter(q=>q.t<q.ttl); requestAnimationFrame(forgeTick); }
function doForge(){
 if(forgeBusy)return; const it=meta.inventory.find(i=>i.id===forgeSel); if(!it)return; const plus=it.plus||0; if(plus>=9)return; const cost=enhanceCost(it); if(meta.gold<cost)return; const rates=ENHANCE[plus+1];
 if(rates[1]>0&&!forgeArm){ forgeArm=true; click(); renderForge(); return; }
 forgeArm=false; forgeResult=null; const old=document.querySelector(".forge-res"); if(old)old.remove(); meta.gold-=cost; $("menugold").textContent=meta.gold.toLocaleString();
 const roll=Math.random()*100, kind=roll<rates[0]?"ok":roll<rates[0]+rates[1]?"break":"fail"; forgeBusy=true; AudioSys.init();
 const wrap=$("anvilwrap"), btn=$("forgebtn"); btn.disabled=true; btn.textContent="강화 중…"; wrap.classList.add("hammering"); $("forgebar").classList.add("run");
 let hits=0; const iv=setInterval(()=>{ hits++; AudioSys.play("forgehit"); forgeBurst(8+hits*2); },300);
 setTimeout(()=>{ clearInterval(iv); wrap.classList.remove("hammering");
  if(kind==="ok"){ it.plus=plus+1; forgeBurst(60,["#fff6d0","#ffe27a","#8ff0b0"],560); AudioSys.play("forgeok"); forgeResult={kind,text:"강화 성공! +"+it.plus}; }
  else if(kind==="fail"){ AudioSys.play("forgefail"); forgeResult={kind,text:"강화 실패<small>+"+plus+" 그대로예요</small>"}; }
  else{ meta.inventory=meta.inventory.filter(x=>x!==it); if(isEq(it))delete meta.equipped[it.slot]; AudioSys.play("forgebreak"); forgeBurst(46,["#76849c","#cfd9e8","#ff8fa0"],480); forgeResult={kind,text:"장비가 깨졌어요<small>"+esc(it.name)+" +"+plus+"</small>"}; }
  _pStatCache=null; wrap.classList.add("res-"+kind); saveStore();
  setTimeout(()=>{ forgeBusy=false; if(kind==="break")forgeSel=null; renderMenu(); },kind==="ok"?650:900); },1500); }
/* ---- fusion ---- */
const fusePick=k=>meta.inventory.find(i=>i.id===fuse[k]&&fuseReady(i))||null;
function fuseHtml(){ const a=fusePick("a"), b=fusePick("b"), out=fuse.out; if(!a)fuse.a=null; if(!b)fuse.b=null;
 const cand=meta.inventory.filter(i=>i.rarity<4&&(i.plus||0)>=FUSE.plus).sort((x,y)=>fuseReady(y)-fuseReady(x)||x.rarity-y.rarity||itemPower(x)-itemPower(y)), base=a||b, next=base&&RARITIES[base.rarity+1];
 const slot=(it,k,label)=>'<div class="side '+k+'">'+(it?itemTile(it,'data-fuseoff="'+k+'"',""):'<div class="tile empty">+</div>')+label+"</div>";
 return '<div class="forge"><div class="bagcol"><div class="chips"><button class="pxf" id="fuseauto">자동으로 고르기</button></div>'
  +(cand.length?'<div class="forge-items">'+cand.map(x=>itemTile(x,'data-fusesel="'+x.id+'"'+(fuseReady(x)&&(!base||x.rarity===base.rarity)?"":' disabled style="opacity:.35"'),x===a||x===b?" sel":"")).join("")+"</div>":'<div class="empty-note" style="flex:1">+'+FUSE.plus+" 이상으로 강화한 장비가 없어요.<br>먼저 강화를 해 보세요!</div>")
  +'<p class="mini-note">착용 중이거나 잠근 장비는 재료로 쓸 수 없어요.</p></div>'
  +'<div class="workshop pxf" id="fusewrap"><div class="fuserow">'+slot(a,"a","지키는 장비")+'<img class="furn" src="'+PX.labUrl("furnace")+'" alt="">'+slot(b,"b","재료 장비")+'</div><canvas class="forgefx" id="forgefx"></canvas>'
  +(out?'<div class="forge-res pxf res-'+(out.ok?"ok":"fail2")+'" role="status">'+out.text+"</div>"+(out.item?'<div class="tile fuseout r-'+RARITIES[out.item.rarity].id+'">'+ItemArt.img(out.item,"")+"</div>":""):"")+"</div>"
  +'<div class="forge-info">'+(out&&out.item?'<h3>새로 얻은 장비</h3><div>'+itemHead(out.item).replace('class="top"','class="top idet-top" style="display:flex;gap:12px;align-items:center"').replace('class="tile','style="width:76px;flex:none" class="tile')+statRows(out.item)+"</div>"
   :"<h3>같은 등급 +"+FUSE.plus+" 장비 2개를 합쳐요</h3><p>성공하면 <b"+(next?' class="rarity-'+next.id+'"':"")+">"+(next?next.name+" 등급":"한 등급 위")+"</b> 장비가 +0으로 나와요. 부위는 두 장비 중 하나예요.</p><p>실패하면 <b>재료 장비만</b> 사라지고, 지키는 장비는 그대로 남아요.</p>")
  +'<div class="rate pxf"><i class="ok" style="flex:'+FUSE.rate+'">성공 '+FUSE.rate+'%</i><i class="bad" style="flex:'+(100-FUSE.rate)+'">실패 '+(100-FUSE.rate)+"%</i></div>"
  +'<button class="btn big'+(fuse.arm?" danger":"")+'" id="fusebtn"'+(a&&b?"":" disabled")+">"+(!a||!b?"장비 2개를 골라 주세요":fuse.arm?"재료가 사라져요. 합성":"합성하기")+"</button></div></div>"; }
function bindFuse(){
 document.querySelectorAll("[data-fusesel]").forEach(b=>b.onclick=()=>{ const id=+b.dataset.fusesel; fuse.out=null; fuse.arm=false; if(fuse.a===id)fuse.a=null; else if(fuse.b===id)fuse.b=null; else if(fuse.a==null)fuse.a=id; else fuse.b=id; click(); renderForge(); });
 document.querySelectorAll("[data-fuseoff]").forEach(b=>b.onclick=()=>{ fuse[b.dataset.fuseoff]=null; fuse.arm=false; click(); renderForge(); });
 $("fuseauto").onclick=()=>{ click(); const r=meta.inventory.filter(fuseReady); fuse.out=null; fuse.arm=false; for(let ri=0;ri<4;ri++){ const l=r.filter(i=>i.rarity===ri).sort((x,y)=>itemPower(x)-itemPower(y)); if(l.length>1){ fuse.b=l[0].id; fuse.a=l[1].id; renderForge(); return; } } toast("같은 등급의 +"+FUSE.plus+" 장비가 2개 있어야 해요"); };
 $("fusebtn").onclick=doFuse; }
function doFuse(){ const a=fusePick("a"), b=fusePick("b"); if(forgeBusy||!a||!b)return; if(!fuse.arm){ fuse.arm=true; click(); renderForge(); return; }
 forgeBusy=true; fuse.arm=false; AudioSys.init(); AudioSys.play("riser"); const lost=b.name+" +"+b.plus, kept=a.name, r=fuseItems(a,b); if(!r){ forgeBusy=false; return renderForge(); } saveStore();
 $("fusewrap").classList.add("fusing"); $("fusebtn").disabled=true; $("fusebtn").textContent="합성 중…"; const iv=setInterval(()=>forgeBurst(10,["#ffc87a","#f08f4f","#fff0c0"]),180);
 setTimeout(()=>{ clearInterval(iv); forgeBusy=false; fuse.b=null; if(r.ok)fuse.a=null; const rar=r.ok&&RARITIES[r.item.rarity];
  fuse.out=r.ok?{ok:true,item:r.item,text:"합성 성공! "+rar.name+" 등급"}:{ok:false,text:"합성 실패<small>"+"사라진 재료: "+esc(lost)+"<br>남은 장비: "+esc(kept)+"</small>"};
  AudioSys.play(r.ok?(r.item.rarity>=3?"legend":"epic"):"forgebreak"); renderMenu(); if(r.ok)forgeBurst(90,["#fff6d0","#ffe27a",RARITY_COL[r.item.rarity]],620); },1700); }

/* ================= GACHA ================= */
let gachaSlot="any",gachaState=null;
function rubyIcon(){ return '<img class="rubyicon" src="'+iconPath("gem")+'" alt="">'; }
function renderGacha(){
 const slots=[["any","모든 부위","chest"]].concat(Object.keys(SLOTS).map(s=>[s,SLOTS[s].name,SLOTS[s].icon])), full=meta.inventory.length>=INV_MAX;
 $("tab-gacha").innerHTML='<div class="machine pxf"><div class="gpouch"><i class="gl"></i><img src="'+pouchUrl(3)+'" alt="보물 주머니"></div></div><div class="gside"><h2>어느 부위를 뽑을까요?</h2><div class="gacha-slots">'
  +slots.map(s=>'<button data-gslot="'+s[0]+'" class="pxf'+(gachaSlot===s[0]?" sel":"")+'">'+iconImg(s[2],"")+s[1]+"</button>").join("")+"</div>"
  +'<div><h2>나올 확률</h2><div class="odds pxf">'+RARITIES.map((r,i)=>'<i class="r-'+r.id+'" style="flex:'+GACHA_RATES[i]+'"></i>').join("")+'</div><div class="oddtxt">'+RARITIES.map((r,i)=>'<span class="rarity-'+r.id+'">'+r.name+" "+GACHA_RATES[i]+"%</span>").join("")+"</div></div>"
  +"<p>루비는 스테이지 클리어, 퀴즈 던전, 도전 과제에서 받아요. 가방 "+meta.inventory.length+" / "+INV_MAX+(full?" <b class='cmp down'>가득 찼어요!</b>":"")+"</p>"
  +'<div class="gbtns"><button class="btn" id="gacha1"'+(meta.ruby<2?" disabled":"")+">1번 뽑기 "+rubyIcon()+'2</button><button class="btn gold10" id="gacha10"'+(meta.ruby<20?" disabled":"")+">10번 뽑기 "+rubyIcon()+"20<small>1개 더 (희귀 이상)</small></button></div></div>";
 document.querySelectorAll("[data-gslot]").forEach(b=>b.onclick=()=>{ gachaSlot=b.dataset.gslot; click(); renderGacha(); });
 $("gacha1").onclick=()=>doGacha(1); $("gacha10").onclick=()=>doGacha(10); }

/* ================= CODEX ================= */
let codexCat="mon",codexSel=null;
function codexEntries(cat){ const c=meta.codex;
 if(cat==="mon")return Object.keys(ETYPES).map(t=>{ const info=MON_INFO[t], kills=c.mon[t]||0, seen=kills>0||c.monSeen[t];
   return {key:t,img:()=>pxImg.mon(t),name:info[0],found:!!seen,body:"<p>"+(seen?info[1]+(MON_HINT[t]?"<br><b>공략</b> "+MON_HINT[t]:""):"아직 만나지 못했어요. 스테이지를 진행하면 만날 수 있어요.")+"</p>",sci:seen?info[2]:"",stat:seen?"처치 "+kills.toLocaleString()+"마리":""}; });
 if(cat==="boss")return STAGES.map((st,i)=>{ const seen=!!c.bossSeen[i], kills=c.boss[i]||0;
   return {key:"b"+i,img:()=>pxImg.boss(i),name:st.bossName,found:seen,body:seen?"<p>"+st.name+"의 보스예요. "+st.story+"</p><p class='cdx-pats'>"+BossFight.names(i).map(n=>"<span>"+n+"</span>").join("")+"</p>":"<p>"+st.name+"에서 5분을 버티면 만날 수 있어요.</p>",
    sci:seen?st.sci:"",stat:seen?(kills?"처치 "+kills+"번":"아직 쓰러뜨리지 못했어요"):""}; });
 if(cat==="wpn")return Object.keys(WEAPONS).map(id=>{ const w=WEAPONS[id], used=!!c.wpn[id], evo=!!c.evo[id], open=weaponUnlocked(id);
   return {key:id,img:()=>iconPath(evo?id+"_evo":id),name:w.name,found:used,half:open&&!used,evo,body:open?"<p>"+w.desc(1)+"</p><p><b>진화</b> "+(evo?w.evoName:"???")+"<br>"+iconImg(w.pair)+PASSIVES[w.pair].name+" Lv.2 + 이 무기 Lv."+WMAX+"</p>"+(used?"":"<p>열렸어요! 레벨업에서 골라 써 보세요.</p>"):"<p><b>여는 방법</b><br>"+unlockText(id)+"</p>",
    sci:used?w.sci:"",stat:open?(evo?"진화 성공":used?"사용해 봄":"아직 사용 전"):"잠김"}; });
 return Object.keys(PASSIVES).map(id=>{ const ps=PASSIVES[id], got=!!c.psv[id], wid=Object.keys(WEAPONS).find(k=>WEAPONS[k].pair===id);
   return {key:id,img:()=>iconPath(id),name:ps.name,found:got,body:got?"<p>"+ps.desc+"</p>"+(wid?"<p><b>진화 짝꿍</b> "+iconImg(wid)+WEAPONS[wid].name+"</p>":""):"<p>레벨업에서 한 번 골라 보면 기록돼요.</p>",sci:got?ps.sci:"",stat:got?"얻어 봄":""}; }); }
function renderCodex(){
 const cats=[["mon","몬스터"],["boss","보스"],["wpn","무기"],["psv","능력"]], cnt={}; let all=0, got=0; for(const [k] of cats){ const es=codexEntries(k); cnt[k]=[es.filter(e=>e.found).length,es.length]; got+=cnt[k][0]; all+=cnt[k][1]; }
 const es=codexEntries(codexCat); if(!es.some(e=>e.key===codexSel))codexSel=(es.find(e=>e.found)||es[0]).key; const cur=es.find(e=>e.key===codexSel), known=e=>e.found||e.half, g0=document.querySelector(".cdx-grid"), top=g0&&g0.dataset.c===codexCat?g0.scrollTop:0;
 $("tab-codex").innerHTML='<div class="cdx-l"><div class="chips">'+cats.map(c=>'<button class="pxf'+(codexCat===c[0]?" sel":"")+'" data-cdxcat="'+c[0]+'">'+c[1]+" <small>"+cnt[c[0]][0]+"/"+cnt[c[0]][1]+'</small></button>').join("")+'<span class="right mini-note" style="align-self:center">완성 '+Math.floor(got/all*100)+"%</span></div>"
  +'<div class="cdx-grid" data-c="'+codexCat+'">'+es.map(e=>'<button class="spec pxf'+(e.found?"":e.half?" half":" unknown")+(e.key===codexSel?" sel":"")+(e.evo?" evo":"")+'" data-cdx="'+e.key+'"><img src="'+e.img()+'" alt=""><span>'+(known(e)?e.name:"???")+"</span></button>").join("")+"</div></div>"
  +'<div class="cdx-r"><div class="photo pxf'+(known(cur)?"":" unknown")+'"><img src="'+cur.img()+'" alt=""></div><h3>'+(known(cur)?cur.name:"???")+'</h3><div class="st">'+(cur.stat||"아직 몰라요")+"</div>"+cur.body+(cur.sci?'<div class="sci"><b>과학 노트</b>'+cur.sci+"</div>":"")+"</div>";
 document.querySelector(".cdx-grid").scrollTop=top;
 document.querySelectorAll("[data-cdxcat]").forEach(b=>b.onclick=()=>{ codexCat=b.dataset.cdxcat; codexSel=null; click(); renderCodex(); });
 document.querySelectorAll("[data-cdx]").forEach(b=>b.onclick=()=>{ codexSel=b.dataset.cdx; click(); renderCodex(); }); }

/* ================= MISSIONS ================= */
let misCat=0;
function renderMissions(){
 const done=m=>!!meta.missionsDone[m.id], rw=m=>iconImg("goldpouch")+m.reward.toLocaleString()+(m.ruby?" "+rubyIcon()+m.ruby:"")+(m.item!=null?' · <span class="rarity-'+RARITIES[m.item].id+'">'+RARITIES[m.item].name+" 장비</span>":"")+Object.keys(WEAPON_UNLOCK).filter(k=>WEAPON_UNLOCK[k].mission===m.id).map(k=>" · "+iconImg(k)+WEAPONS[k].name+" 해금").join("");
 const list=MISSIONS.filter(m=>m.cat===misCat).sort((a,b)=>done(a)-done(b));
 $("tab-mission").innerHTML='<div class="mside"><p class="mini-note">'+MISSIONS.filter(done).length+" / "+MISSIONS.length+" 달성<br>보상은 달성하면 바로 받아요.</p>"+MISSION_CATS.map((c,i)=>{ const ms=MISSIONS.filter(m=>m.cat===i); return '<button class="pxf'+(misCat===i?" sel":"")+'" data-miscat="'+i+'">'+c+"<small>"+ms.filter(done).length+" / "+ms.length+"</small></button>"; }).join("")+"</div>"
  +'<div class="mlist2">'+(meta._retroNotice?'<div class="mis pxf" style="background:#fff1c4"><div class="icell">'+iconImg("chest","")+"</div><div><h4>장비 보상 도착!</h4><p>전에 깬 과제의 장비 "+meta._retroNotice+"개를 가방에 넣었어요.</p></div></div>":"")
  +list.map(m=>{ let bar=""; if(!done(m)&&m.prog){ const [now,goal]=m.prog(), v=Math.min(now||0,goal); if(goal>1)bar='<div class="mprog"><i style="width:'+(v/goal*100).toFixed(1)+'%"></i><span>'+v.toLocaleString()+" / "+goal.toLocaleString()+"</span></div>"; }
   return '<div class="mis pxf'+(done(m)?" done":"")+'"><div class="icell">'+iconImg(m.icon,"")+"</div><div><h4>"+m.name+"</h4><p>"+m.desc+"</p></div>"+bar+'<div class="rw">'+rw(m)+"</div></div>"; }).join("")+"</div>";
 document.querySelectorAll("[data-miscat]").forEach(b=>b.onclick=()=>{ misCat=+b.dataset.miscat; click(); renderMissions(); }); }

/* ================= INFO: records · account · how to play ================= */
let infoSub="record";
function renderInfo(){ document.querySelectorAll("[data-infosub]").forEach(b=>{ b.classList.toggle("sel",b.dataset.infosub===infoSub); b.onclick=()=>{ infoSub=b.dataset.infosub; click(); renderInfo(); }; });
 document.querySelectorAll("#tab-info .subpage").forEach(p=>p.classList.toggle("on",p.id==="tab-"+infoSub));
 if(infoSub==="record")renderRecords(); if(infoSub==="save")renderAccount(); }
function renderRecords(){ const r=meta.records;
 $("tab-record").innerHTML='<div class="linkcard">'+iconImg("chest","")+"<p><b>튜토리얼</b>"+(meta.tutGift?"부엉 박사와 함께 게임 방법을 다시 배워요. 선물은 이미 받았어요.":"부엉 박사와 함께 배우고 선물도 받으세요! 희귀 +5 장비 세트, 루비 100개, 골드 1,000")+'</p><button class="btn" id="tutbtn">'+(meta.tutGift?"다시 하기":"시작하기")+"</button></div>"
  +(meta.endingSeen?'<div class="linkcard">'+iconImg("evo","")+'<p><b>엔딩</b>최종장을 클리어하고 본 장면을 다시 볼 수 있어요.</p><button class="btn sub" id="endingbtn">다시 보기</button></div>':"")
  +'<div class="recgrid">'+[["스토리 클리어",meta.cleared.filter(Boolean).length+" / 12"],["무한 모드 최고",r.endlessBest?fmtTime(r.endlessBest):"-"],["퀴즈 연속 정답",(r.quizStreakBest||0)+"개"],["플레이 횟수",r.runs+"번"],["지금까지 처치",r.kills.toLocaleString()],["한 판 최다 처치",r.bestRunKills.toLocaleString()],["한 판 최다 골드",r.bestRunGold.toLocaleString()],["모은 골드",r.goldEarned.toLocaleString()],["최고 레벨","Lv."+r.bestLevel],["최장 생존",fmtTime(r.bestTime)],["보스 처치",r.bossKills+"번"],["무기 진화",r.evolutions+"번"],["모은 장비",r.itemsFound+"개"],["최고 장비 등급",r.bestRarity>=0?RARITIES[r.bestRarity].name:"-"],["합성 성공",(r.fusions||0)+"번"],["맞힌 퀴즈",r.quizCorrect.toLocaleString()+"개"]].map(x=>'<div class="rec"><b>'+x[1]+"</b><span>"+x[0]+"</span></div>").join("")+"</div>";
 $("tutbtn").onclick=()=>{ if(window.Tut)Tut.start(); }; if($("endingbtn"))$("endingbtn").onclick=()=>{ AudioSys.init(); Ending.play(null); }; }

/* ================= PAUSE: what you own and what it does ================= */
let pauseTab="wpn";
function openPause(){ if(screen!=="playing")return; screen="paused"; pauseTab="wpn";
 $("pausesub").textContent=(G.mode==="endless"?"무한 모드 "+(G.depth+1)+"번째 무대":G.st.name)+" · "+fmtTime(G.time)+" 생존 · Lv."+G.level+(G.tut||Daily.today().quiz?"":" · 오늘의 임무 "+Daily.left()); renderPauseList(); renderSettings(); $("pause").classList.add("on"); }
function renderPauseList(){
 const wids=Object.keys(G.weapons), pids=Object.keys(G.passives), eq=Object.keys(SLOTS).map(eqItem).filter(Boolean);
 $("pausetabs").innerHTML=[["wpn","무기",wids.length],["psv","능력",pids.length],["eq","장비",eq.length],["hero","영웅",0]].map(t=>'<button class="pxf'+(pauseTab===t[0]?" sel":"")+'" data-pz="'+t[0]+'">'+t[1]+(t[0]==="hero"?" <small>Lv."+G.hero.lv+"</small>":" <small>"+t[2]+"개</small>")+"</button>").join("");
 const card=(cls,img,name,tag,body)=>'<div class="pz'+cls+'"><div class="icell">'+img+"</div><div><h4>"+name+(tag?"<em>"+tag+"</em>":"")+"</h4>"+body+"</div></div>"; let html="";
 if(pauseTab==="wpn")html=wids.map(id=>{ const w=G.weapons[id], W=WEAPONS[id], p=W.pair, pl=G.passives[p]||0;
   return card(w.evo?" evo":"",iconImg(w.evo?id+"_evo":id,""),w.evo?W.evoName:W.name,w.evo?"진화":"Lv."+w.lv+(w.lv>=WMAX?" 최대":""),"<p>"+(w.evo?(W.evoDesc||W.desc(wPow(WMAX))+" <b>진화해서 훨씬 강해졌어요.</b>"):W.desc(wPow(w.lv)))+"</p>"
    +(w.evo?"":'<p class="sub2">진화: <span class="'+(w.lv>=WMAX?"ok":"")+'">이 무기 Lv.'+WMAX+'</span> + <span class="'+(pl>=2?"ok":"")+'">'+iconImg(p)+PASSIVES[p].name+" Lv.2"+(pl?" (지금 Lv."+pl+")":"")+"</span>"+(evolutionReady(id)?' <b class="ok">준비 완료!</b>':"")+"</p>")); }).join("");
 else if(pauseTab==="psv")html=pids.map(id=>{ const lv=G.passives[id], ps=PASSIVES[id], wid=Object.keys(WEAPONS).find(k=>WEAPONS[k].pair===id);
   return card("",iconImg(id,""),ps.name,"Lv."+lv+(lv>=(ps.max||5)?" 최대":""),"<p>레벨마다 "+ps.desc+"</p>"+(wid?'<p class="sub2">진화 짝꿍: '+iconImg(wid)+WEAPONS[wid].name+(G.weapons[wid]?' <span class="ok">가지고 있어요</span>':"")+"</p>":"")); }).join("");
 else if(pauseTab==="hero"){ const S=HERO_SKILL[G.hero.id]; html=card(" evo",iconImg(S.icon,""),S.name,"고유 기술","<p>"+S.desc+"</p>")+S.t.map((t,i)=>G.hero.lv>=HERO_STEP[i]?card("",iconImg(S.icon,""),t[0],"Lv."+HERO_STEP[i],"<p>"+t[1]+"</p>"):"").join("")+(G.hero.lv<4?'<div class="empty-note">Lv.4가 되면 첫 특성이 열려요.</div>':""); }
 else html=eq.map(it=>card(" r-"+RARITIES[it.rarity].id,ItemArt.img(it,""),esc(it.name)+(it.plus?" +"+it.plus:""),RARITIES[it.rarity].name,"<ul>"+itemStatRows(it).map(r=>"<li>"+r.name+" <b>"+fmtStat(r.val,r.k)+"</b></li>").join("")+"</ul>"+(it.sp&&Gear.SP[it.sp]?'<div class="spline">'+Gear.line(it)+"</div>":""))).join("");
 $("pauseweapons").innerHTML=html||'<div class="empty-note">'+(pauseTab==="psv"?"아직 얻은 능력이 없어요. 레벨업에서 고를 수 있어요.":"착용한 장비가 없어요. 메뉴의 장비에서 입을 수 있어요.")+"</div>"; $("pauseweapons").scrollTop=0;
 document.querySelectorAll("[data-pz]").forEach(b=>b.onclick=()=>{ pauseTab=b.dataset.pz; AudioSys.play("click"); renderPauseList(); }); }
function closePause(){ $("pause").classList.remove("on"); if(screen==="paused")screen="playing"; }
