/* SD 서바이버 · 오늘의 과학 임무 (v2.2)
   날짜마다 하나씩, 모두 같은 임무예요. 하루는 한 단원 퀴즈, 다음 날은 전투 실험으로 번갈아 나와요.
   끝내면 골드·루비와 도장 1개. 도장 7개를 모으면 루비를 더 줘요. (매일 하지 않아도 도장은 사라지지 않아요)
   전투 임무 k: kill 처치 · gem 보석 · elite 중간보스 · dash 구르기 · time 버틴 초 (합쳐서 셈) / level · combo · evo (한 판에서) */
"use strict";
const DAILY={gold:150,ruby:2,card:7,cardRuby:10};
const DAILY_FIGHT=[
 {k:"kill",hero:0,n:200,t:"현수로 몬스터 200마리 처치하기",s:"열은 온도가 높은 곳에서 낮은 곳으로 이동해요. 뜨거운 국에 담긴 숟가락이 점점 뜨거워지는 것도 같은 까닭이에요."},
 {k:"gem",n:300,t:"에너지 보석 300개 모으기",s:"에너지는 다른 모습으로 바뀔 수 있어요. 전등은 전기 에너지를 빛에너지로 바꿔요."},
 {k:"time",n:480,t:"모두 합쳐 8분 동안 버티기",s:"운동을 하면 심장이 빨리 뛰어요. 온몸에 산소와 영양소를 더 많이 보내기 위해서예요."},
 {k:"kill",hero:1,n:200,t:"춘식으로 몬스터 200마리 처치하기",s:"전지, 전선, 전구가 끊기지 않고 이어져야 전구에 불이 켜져요."},
 {k:"dash",n:40,t:"구르기 40번 하기",s:"눈으로 본 것이 뇌에 전해지고, 뇌가 근육에 명령을 내려야 몸이 움직여요."},
 {k:"level",max:1,n:15,t:"한 판에서 레벨 15 되기",s:"식물이 잘 자라려면 물과 빛, 알맞은 온도가 필요해요. 영웅에게는 에너지 보석이 필요하고요!"},
 {k:"kill",hero:2,n:200,t:"승영으로 몬스터 200마리 처치하기",s:"빛은 곧게 나아가다가 유리나 물을 비스듬히 만나면 꺾여요. 이것을 빛의 굴절이라고 해요."},
 {k:"combo",max:1,n:100,t:"100마리 연속으로 처치하기",s:"먹이 사슬에서는 한 생물의 수가 변하면 다른 생물의 수도 차례로 변해요."},
 {k:"elite",n:2,t:"중간보스 2마리 처치하기",s:"무거운 물체를 움직이려면 더 큰 힘이 필요해요. 바퀴나 빗면을 쓰면 힘이 덜 들어요."},
 {k:"evo",max:1,n:1,t:"한 판에서 무기 진화시키기",s:"얼음, 물, 수증기는 모습이 달라도 모두 물이에요. 온도에 따라 상태가 변한 거예요."}];
const dayNo=t=>Math.floor((t+324e5)/864e5); // days in Korean time, the same count the server uses
const Daily=(()=>{
 let cache=null;
 function plan(d){ if(cache&&cache.d===d)return cache.m; let m;
  if(d%2===0&&quizBank().length){ const U=[...new Set(quizBank().map(q=>q.u))], u=U[(d/2*7)%U.length], have=quizBank().filter(q=>q.u===u).length, of=Math.min(5,have); m={quiz:u,of,n:Math.max(1,of-1),t:"「"+u+"」 "+of+"문제 중 "+Math.max(1,of-1)+"개 맞히기",s:"수업에서 배운 「"+u+"」 단원을 떠올려 보세요. 시간 제한이 없고, 틀려도 바로 다시 할 수 있어요."}; }
  else m=DAILY_FIGHT[((d-1)/2*3)%DAILY_FIGHT.length];
  cache={d,m}; return m; }
 function state(){ const d=dayNo(serverNow()); if(!meta.daily||meta.daily.d<d)meta.daily={d,p:0,done:false}; return meta.daily; } // a clock turned back keeps the newer day
 const today=()=>plan(state().d);
 function finish(){ const s=state(); if(s.done)return; s.done=true; s.p=today().n; meta.gold+=DAILY.gold; meta.ruby+=DAILY.ruby; meta.stamps=(meta.stamps||0)+1;
  const card=meta.stamps%DAILY.card===0; if(card)meta.ruby+=DAILY.cardRuby;
  logReward("evo","오늘의 과학 임무 완료!",today().t,{gold:DAILY.gold,ruby:DAILY.ruby,read:true}); if(card)logReward("gem","도장 "+DAILY.card+"개를 모았어요!","오늘의 과학 임무 도장판을 다 채웠어요.",{ruby:DAILY.cardRuby});
  toast("오늘의 과학 임무 완료! 골드 +"+DAILY.gold+" · 루비 +"+(DAILY.ruby+(card?DAILY.cardRuby:0))); AudioSys.play("unlock"); uploadRecord({mode:"daily"}); saveStore(); }
 function add(k,n){ if(!G||G.tut)return; const s=state(); if(s.done)return; const m=today(); if(m.k!==k||(m.hero!=null&&CHARS.indexOf(G.ch)!==m.hero))return; s.p=m.max?Math.max(s.p,n):s.p+n; if(s.p>=m.n)finish(); }
 let acc=0;
 function tick(dt){ acc+=dt; if(acc<1)return; acc-=1; add("time",1); add("combo",G.maxCombo); add("level",G.level); add("evo",G.evolutions); }
 const quizDone=right=>{ if(right<today().n)return false; finish(); return true; };
 const left=()=>{ const s=state(), m=today(); return s.done?"완료!":m.quiz?"아직 안 했어요":m.k==="time"?fmtTime(Math.min(s.p,m.n))+" / "+fmtTime(m.n):Math.min(s.p,m.n).toLocaleString()+" / "+m.n.toLocaleString(); };
 return {today,state,add,tick,quizDone,left,plan}; })();

/* lobby: a slip of paper at the top of the wall, and the page it opens */
function renderDailyBar(){ const b=$("dailybar"); if(!b)return; const s=Daily.state(), m=Daily.today(), p=s.done?1:m.quiz?0:Math.min(1,s.p/m.n);
 b.className="pxf only-lobby"+(s.done?" done":""); b.innerHTML='<img src="'+iconPath(m.quiz?"quiz":m.hero!=null?CHARS[m.hero].weapon:"evo")+'" alt=""><span><small>오늘의 과학 임무</small><b>'+esc(m.t)+'</b></span><em>'+Daily.left()+'</em><i style="--q:'+Math.round(p*100)+'%"></i>'; b.onclick=()=>{ click(); openDaily(); }; }
function openDaily(){ const s=Daily.state(), m=Daily.today(), n=meta.stamps||0, on=n%DAILY.card||(n&&s.done?DAILY.card:0);
 dialog('<h3>오늘의 과학 임무</h3><p class="dl-t">'+esc(m.t)+'</p><p class="dl-s">'+esc(m.s)+"</p>"
  +'<div class="dl-row"><span>'+(s.done?"오늘 임무를 끝냈어요!":m.quiz?"한 번에 "+m.n+"개를 맞히면 완료":"지금까지 <b>"+Daily.left()+"</b>"+(m.max?" (한 판 최고)":" (여러 판을 합쳐요)"))+"</span><span>"+iconImg("goldpouch")+DAILY.gold+" "+rubyIcon()+DAILY.ruby+"</span></div>"
  +'<div class="dl-card" aria-label="도장 '+on+"개 / "+DAILY.card+'개">'+Array.from({length:DAILY.card},(_,i)=>'<i class="'+(i<on?"on":"")+'">'+(i<on?"참 잘했어요":i+1)+"</i>").join("")+'</div><p class="dl-n">도장 '+DAILY.card+"개를 모으면 루비 "+DAILY.cardRuby+"개! 하루를 쉬어도 도장은 사라지지 않아요.</p>"
  +'<div class="bdbtns"><button class="btn sub" id="dl-no">닫기</button>'+(s.done?"":'<button class="btn" id="dl-go">'+(m.quiz?"문제 풀기":m.hero!=null?CHARS[m.hero].name+" 고르기":"출전 준비")+"</button>")+"</div>",()=>{
   $("dl-no").onclick=()=>{ click(); closeDialog(); };
   if($("dl-go"))$("dl-go").onclick=()=>{ click(); closeDialog(); if(m.quiz)return startQuiz("daily"); if(m.hero!=null)sel.char=m.hero; if(sel.mode==="quiz")sel.mode="story"; renderMenu(); toast("이제 '게임 시작'을 누르면 돼요!"); }; }); }
