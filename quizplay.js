/* SD 서바이버 · 퀴즈 화면 (v2.2)
   같은 화면을 세 가지로 써요.
     dungeon : 과학 퀴즈 던전 (하루 5번, 생명 3개, 20문제, 골드와 루비)
     review  : 오답 노트 (틀린 문제 다시 풀기. 횟수·시간 제한 없음)
     daily   : 오늘의 과학 임무가 퀴즈인 날 (한 단원 5문제)
   문제: quiz.js (window.QUIZ_BANK) · 무대 그림: px/quiz.js · 모양: ui.css */
"use strict";
const QUIZ={max:20,lives:3,sec:30,perDay:5,gold:n=>n<=5?10:n<=10?15:n<=15?25:30,ruby:n=>n===10||n===15||n===20?1:0, // n-th correct answer; all 20 = 400 gold + 3 rubies
 review:10,fixGold:10,noteMax:100};
let Q=null;
const quizBank=()=>window.QUIZ_BANK||[];
/* a question is remembered by a short fingerprint of its text, so adding questions to quiz.js never mixes them up */
let QKEYS=null,QAT=null;
function quizKeys(){ if(!QKEYS){ QKEYS=quizBank().map(q=>strHash(q.q)); QAT={}; QKEYS.forEach((k,i)=>QAT[k]=i); } return QKEYS; }
const wrongNote=()=>{ quizKeys(); return (meta.quizWrong||[]).filter(k=>QAT[k]!=null); };
function noteWrong(i,ok){ const k=quizKeys()[i], L=(meta.quizWrong||[]).filter(x=>x!==k), had=L.length<(meta.quizWrong||[]).length; if(!ok)L.push(k); meta.quizWrong=L.slice(-QUIZ.noteMax); return had&&ok; }

const quizDay=()=>{ const d=new Date(serverNow()); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); };
function quizLeft(){ if(isMaster())return 99; const q=meta.quizDay; return q&&q.d>=quizDay()?Math.max(0,QUIZ.perDay-q.n):QUIZ.perDay; } // >= : turning the clock back gives nothing
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
/* 20 questions: ones this account saw longest ago come first, at most 2 from the same unit */
function pickQuiz(){
 const bank=quizBank(),seen=meta.quizSeen||[],units={},out=[];
 const fresh=shuffle(bank.map((_,i)=>i).filter(i=>!seen.includes(i))),old=seen.filter(i=>i<bank.length);
 for(const cap of [2,99])for(const i of fresh.concat(old)){ if(out.length>=QUIZ.max)break; if(out.includes(i))continue;
   const un=bank[i].u; if((units[un]||0)>=cap)continue; units[un]=(units[un]||0)+1; out.push(i); }
 return shuffle(out); }
function startQuiz(kind){
 kind=typeof kind==="string"?kind:"dungeon"; if(screen!=="menu"||!currentProfile||!quizBank().length)return; let list;
 if(kind==="dungeon"){ if(quizLeft()<1)return; const today=quizDay(),d=meta.quizDay; meta.quizDay=d&&d.d>=today?{d:d.d,n:d.n+1}:{d:today,n:1}; meta.records.quizRuns++; list=pickQuiz(); }
 else if(kind==="review")list=shuffle(wrongNote().slice(0,QUIZ.review).map(k=>QAT[k])); // oldest mistakes first
 else { const m=Daily.today(); if(!m.quiz||Daily.state().done)return; list=shuffle(quizBank().map((q,i)=>i).filter(i=>quizBank()[i].u===m.quiz)).slice(0,m.of); }
 if(!list.length)return;
 Q={kind,list,i:-1,lives:kind==="dungeon"?QUIZ.lives:0,sec:kind==="dungeon"?QUIZ.sec:0,right:0,fixed:0,gold:0,ruby:0,log:[],ans:[],miss:[],mood:"ask",since:0,t:0,state:"ask"};
 AudioSys.init(); AudioSys.play("start"); clearToasts(true); closeDialog();
 screen="quiz"; $("menu").style.display="none"; $("quiz").classList.add("on"); $("quiz").dataset.kind=kind; $("quiz").scrollTop=0; $("qzquit").hidden=false; $("qzquit").textContent="그만하기";
 nextQuestion(); saveStore(); quizLoop(performance.now()); }
function setMood(m,call,cls){ Q.mood=m; Q.since=0; const c=$("qzcall"); c.textContent=""; void c.offsetWidth; c.className="qz-call "+(cls||""); c.textContent=call||""; }
function quizTop(){
 const heart=iconPath("heart"), L=$("qzlives");
 if(Q.kind==="dungeon"){ L.innerHTML=Array.from({length:QUIZ.lives},(_,i)=>'<img src="'+heart+'" alt="" class="'+(i<Q.lives?"":"lost")+'">').join(""); L.setAttribute("aria-label","남은 생명 "+Q.lives+"개"); }
 else { L.textContent=Q.kind==="review"?"오답 노트":"오늘의 과학 임무"; L.removeAttribute("aria-label"); }
 $("qzcount").innerHTML="<b>"+Math.min(Q.i+1,Q.list.length)+"</b> / "+Q.list.length;
 $("qzgain").innerHTML=Q.kind==="daily"?"정답 "+Q.right+" / "+Daily.today().n:Q.kind==="review"?iconImg("goldpouch")+Q.gold:iconImg("goldpouch")+Q.gold+" "+rubyIcon()+Q.ruby;
 $("qzsteps").style.setProperty("--n",Q.list.length);
 $("qzsteps").innerHTML=Q.list.map((_,i)=>'<i class="'+(i<Q.log.length?(Q.log[i]?"ok":"no"):i===Q.i?"now":"")+'"></i>').join(""); }
function nextQuestion(){
 if((Q.kind==="dungeon"&&Q.lives<=0)||Q.i+1>=Q.list.length)return endQuiz();
 Q.i++; Q.state="ask"; $("quiz").classList.remove("ended"); const q=Q.q=quizBank()[Q.list[Q.i]];
 Q.opts=q.ox?["O","X"]:shuffle(q.a.slice()); Q.end=Date.now()+Q.sec*1000; Q.tick=6; setMood("ask"); quizTop(); $("qztimebox").hidden=!Q.sec;
 $("qzbody").innerHTML='<div class="qz-q pxf"><small>'+q.g+"학년 · "+(Q.kind==="dungeon"?"과학":esc(q.u))+(q.ox?" · OX 퀴즈":"")+"</small><b>"+esc(q.q)+"</b></div>"
  +'<div class="qz-opts'+(q.ox?" ox":"")+'">'+Q.opts.map((a,i)=>'<button class="qz-opt pxf'+(q.ox?(a==="O"?" o":" x"):"")+'" data-qo="'+i+'"><i>'+(i+1)+"</i><span>"+esc(a)+"</span></button>").join("")+"</div>";
 document.querySelectorAll("[data-qo]").forEach(b=>b.onclick=()=>answerQuiz(+b.dataset.qo)); }
function answerQuiz(i){ // i<0: time is up
 if(!Q||Q.state!=="ask"||i>=Q.opts.length)return; Q.state="shown"; Q.shownAt=performance.now();
 const at=Q.list[Q.i],q=Q.q,ok=i>=0&&Q.opts[i]===q.a[0],rec=meta.records; let got="";
 const fixed=noteWrong(at,ok); Q.log.push(ok); Q.ans.push([quizKeys()[at],ok?1:0]);
 if(Q.kind==="dungeon")meta.quizSeen=(meta.quizSeen||[]).filter(x=>x!==at).concat([at]);
 if(ok){ Q.right++;
   if(Q.kind==="dungeon"){ const g=QUIZ.gold(Q.right),rb=QUIZ.ruby(Q.right); Q.gold+=g; Q.ruby+=rb; meta.gold+=g; meta.ruby+=rb; // paid at once, so closing the tab halfway never loses it
     rec.quizCorrect++; rec.quizBest=Math.max(rec.quizBest,Q.right); rec.quizStreak=(rec.quizStreak||0)+1; rec.quizStreakBest=Math.max(rec.quizStreakBest||0,rec.quizStreak);
     got="골드 +"+g+(rb?" · 루비 +"+rb:""); AudioSys.play(rb?"unlock":"levelup"); setMood("right",rec.quizStreak>=3?rec.quizStreak+"연속 정답!":"정답!","ok"); }
   else { if(Q.kind==="review"&&fixed){ Q.fixed++; Q.gold+=QUIZ.fixGold; meta.gold+=QUIZ.fixGold; got="오답 노트에서 지웠어요! 골드 +"+QUIZ.fixGold; } else got="잘했어요!"; AudioSys.play("levelup"); setMood("right","정답!","ok"); } }
 else{ if(Q.kind==="dungeon"){ rec.quizStreak=0; Q.lives--; } Q.miss.push(q); AudioSys.play("hurt"); setMood("wrong",i<0?"시간 끝!":Q.kind==="dungeon"?"땡!":"아쉬워요!","no"); }
 scheduleSave(); quizTop();
 document.querySelectorAll("[data-qo]").forEach(b=>{ const k=+b.dataset.qo; b.disabled=true; if(Q.opts[k]===q.a[0])b.classList.add("right"); else if(k===i)b.classList.add("wrong"); });
 const last=(Q.kind==="dungeon"&&Q.lives<=0)||Q.i+1>=Q.list.length;
 $("qzbody").insertAdjacentHTML("beforeend",'<div class="qz-ex pxf '+(ok?"ok":"no")+'" role="status"><p>'+(ok?"<b>"+got+"</b><br>":"정답: <b>"+esc(q.a[0])+"</b><br>")+esc(q.e)+" <small>["+esc(q.u)+']</small></p><button class="btn" id="qznext">'+(last?"결과 보기":"다음 문제")+" ▶</button></div>");
 $("qznext").onclick=quizNext; $("qznext").scrollIntoView({block:"nearest"}); }
// a short guard so the key or tap that answered does not also skip the explanation
function quizNext(){ if(Q&&Q.state==="shown"&&performance.now()-Q.shownAt>450){ AudioSys.play("click"); nextQuestion(); } }
function endQuiz(){
 if(!Q||Q.state==="end")return; Q.state="end"; $("quiz").classList.add("ended"); const kind=Q.kind, all=Q.log.length>=Q.list.length, rec=meta.records; let win,title,text;
 if(kind==="dungeon"){ win=Q.lives>0&&all; if(win)rec.quizClears++;
   if(Q.log.length)logReward("quiz","과학 퀴즈 던전 · "+Q.log.length+"문제 중 "+Q.right+"개 정답","",{gold:Q.gold,ruby:Q.ruby,read:true});
   title=win?(Q.miss.length?"퀴즈 던전 통과!":"완벽해요! 전부 맞혔어요!"):Q.lives<=0?"아쉽지만 탈락!":"여기까지!";
   text=Q.log.length+"문제 중 <b>"+Q.right+"개</b>를 맞혔어요. 모은 보상은 그대로 가져가요.<br>지금 연속 정답 <b>"+(rec.quizStreak||0)+"개</b> · 최고 <b>"+(rec.quizStreakBest||0)+"개</b>"; }
 else if(kind==="review"){ win=all&&!Q.miss.length; const n=wrongNote().length; title=win?"모두 고쳤어요!":"오답 노트 정리 끝!";
   text="<b>"+Q.fixed+"문제</b>를 노트에서 지웠어요. "+(n?"아직 "+n+"문제가 남아 있어요.":"오답 노트가 깨끗해졌어요!"); }
 else { win=all&&Daily.quizDone(Q.right); title=win?"오늘의 임무 완료!":"조금만 더!"; const m=Daily.today();
   text=win?"「"+esc(m.quiz)+"」 단원을 잘 알고 있네요. 내일은 새로운 임무가 나와요.":m.of+"문제 중 "+m.n+"개를 맞히면 완료예요. 해설을 읽고 바로 다시 할 수 있어요."; }
 setMood(win?"win":"ask",win?(kind==="dungeon"?"던전 정복!":"참 잘했어요!"):"","ok"); quizTop(); AudioSys.play(win?"clear":"over");
 checkMissions(); saveStore(); if(kind==="dungeon")uploadRecord({mode:"quiz",right:Q.right,ans:Q.ans}); cloudSave(); $("qzquit").hidden=true; $("qztimebox").hidden=true;
 const left=quizLeft(), note=wrongNote().length, st=Daily.state(), prize=kind==="daily"?(win?[DAILY.gold,DAILY.ruby]:[0,0]):[Q.gold,Q.ruby];
 const btn=[]; if(kind==="dungeon"&&left>0)btn.push(["again","한 번 더"+(isMaster()?"":" ("+left+"번 남음)"),""]); if(kind==="daily"&&!st.done)btn.push(["daily","다시 도전",""]);
 if(note)btn.push(["review",kind==="review"?"남은 문제 풀기":"틀린 문제 다시 풀기",btn.length?"sub":""]); btn.push(["menu","메뉴로","sub"]);
 $("quiz").scrollTop=0; $("qzbody").innerHTML='<div class="qz-end pxf"><h2>'+title+"</h2><p>"+text+"</p>"
  +(prize[0]||prize[1]?'<div class="qz-prize"><span>'+iconImg("goldpouch")+" 골드 "+prize[0]+"</span>"+(prize[1]?"<span>"+rubyIcon()+" 루비 "+prize[1]+"</span>":"")+"</div>":"")
  +(Q.miss.length?'<ul class="qz-miss">'+Q.miss.map(q=>"<li>"+esc(q.q)+"<br><b>"+esc(q.a[0])+"</b> · "+esc(q.e)+"</li>").join("")+"</ul>":"")
  +'<div class="rowbtns">'+btn.map(b=>'<button class="btn '+b[2]+'" data-qe="'+b[0]+'">'+b[1]+"</button>").join("")+"</div></div>";
 document.querySelectorAll("[data-qe]").forEach(b=>b.onclick=()=>{ const k=b.dataset.qe; closeQuiz(); if(k!=="menu")startQuiz(k==="again"?"dungeon":k); }); }
function closeQuiz(){ Q=null; $("quiz").classList.remove("on"); window._overlayClosedAt=performance.now(); toMenu(); }
let quitArmed=0;
function quitQuiz(){ if(!Q||Q.state==="end")return; if(Q.kind!=="dungeon"){ if(Q.log.length)endQuiz(); else closeQuiz(); return; }
 if(performance.now()-quitArmed<4000){ quitArmed=0; endQuiz(); return; }
 quitArmed=performance.now(); $("qzquit").textContent="정말요? 한 번 더"; setTimeout(()=>{ $("qzquit").textContent="그만하기"; },4000); }
function quizKey(k,repeat){
 if(repeat||!Q)return;
 if(Q.state==="ask"){ if(["1","2","3","4"].includes(k))answerQuiz(+k-1); else if(Q.q.ox&&(k==="o"||k==="x"))answerQuiz(k==="o"?0:1); else if(k==="escape")quitQuiz(); }
 else if(k===" "||k==="enter"){ if(Q.state==="shown")quizNext(); }
 else if(k==="escape"){ if(Q.state==="end")closeQuiz(); else quitQuiz(); } }
function quizLoop(now){
 if(!Q||screen!=="quiz")return; if(Q.raf&&now===Q.last)return; Q.raf=1; requestAnimationFrame(quizLoop);
 const dt=Math.min(.05,Math.max(0,(now-(Q.last||now))/1000)); Q.last=now; Q.t+=dt; Q.since+=dt;
 PX.quizScene($("qzcanvas").getContext("2d"),{t:Q.t,hero:CHARS[sel.char].id,mood:Q.mood,since:Q.since});
 if(Q.state==="ask"&&Q.sec){ const left=Math.max(0,(Q.end-Date.now())/1000),bar=$("qztime"),s=Math.ceil(left);
   bar.style.width=(left/Q.sec*100).toFixed(1)+"%"; bar.className=left<=5?"low":""; $("qzsec").textContent=s+"초";
   if(s<Q.tick&&s>0){ Q.tick=s; AudioSys.play("tick"); }
   if(left<=0)answerQuiz(-1); }
 else $("qzsec").textContent=""; }

/* ================= 운영 탭: 퀴즈 오답 통계 =================
   서버의 '퀴즈 통계' 탭 [문제 번호, 반, 푼 횟수, 틀린 횟수] 를 문제 은행과 맞춰서 보여 줘요. 학생 이름은 모으지 않아요. */
const quizStat={rows:null,cls:"all",view:"q",busy:false,err:""};
function loadQuizStats(){ if(quizStat.busy)return; quizStat.busy=true; quizStat.err=""; renderQuizStats();
 api({action:"admin",pass:adminPass,op:"quizStats"}).then(d=>{ if(d&&d.ok&&Array.isArray(d.quiz))quizStat.rows=d.quiz; else quizStat.err=d&&d.error==="badpass"?ADMIN_ERR.badpass:ADMIN_ERR.old; }).catch(()=>{ quizStat.err=ADMIN_ERR.net; }).finally(()=>{ quizStat.busy=false; renderQuizStats(); }); }
const clsLabel=k=>{ const m=/^(\d)-(\d+)$/.exec(k); return m?m[1]+"학년 "+m[2]+"반":k; };
function quizStatRows(){ quizKeys(); const by={}, bank=quizBank();
 for(const [k,c,n,w] of quizStat.rows||[]){ if(QAT[k]==null||(quizStat.cls!=="all"&&c!==quizStat.cls))continue; const q=bank[QAT[k]], id=quizStat.view==="q"?k:q.u, o=by[id]||(by[id]={q,n:0,w:0}); o.n+=n; o.w+=w; }
 const L=Object.values(by), min=quizStat.view==="q"?Math.min(3,Math.max(1,...L.map(o=>o.n))):1; // a question one student missed once says little
 return L.filter(o=>o.n>=min&&(quizStat.view==="u"||o.w>0)).sort((a,b)=>b.w/b.n-a.w/a.n||b.n-a.n); }
function renderQuizStats(){ const el=$("quizstats"); if(!el)return; const S=quizStat, rows=S.rows?quizStatRows():[], classes=[...new Set((S.rows||[]).map(r=>r[1]))].sort();
 el.innerHTML='<div class="chips"><button class="pxf'+(S.view==="q"?" sel":"")+'" data-qsv="q">많이 틀린 문제</button><button class="pxf'+(S.view==="u"?" sel":"")+'" data-qsv="u">단원별</button>'
  +'<select class="pxf" id="qs-cls" aria-label="반 고르기"><option value="all">모든 반</option>'+classes.map(c=>'<option value="'+esc(c)+'"'+(S.cls===c?" selected":"")+">"+esc(clsLabel(c))+"</option>").join("")+'</select><button class="pxf right" id="qs-load"'+(S.busy?" disabled":"")+">"+(S.busy?"불러오는 중…":S.rows?"새로고침":"통계 불러오기")+"</button></div>"
  +(S.err?'<p class="couponmsg err">'+esc(S.err)+"</p>":"")
  +(!S.rows?"":rows.length?'<div class="admlist qslist">'+rows.slice(0,S.view==="q"?40:99).map(o=>{ const p=Math.round(o.w/o.n*100);
     return '<div class="qsrow"><div class="qst">'+(S.view==="q"?"<b>"+esc(o.q.q)+"</b><small>정답 "+esc(o.q.a[0])+" · "+o.q.g+"학년 "+esc(o.q.u)+"</small>":"<b>"+esc(o.q.u)+"</b><small>"+o.q.g+"학년</small>")+'</div><div class="qsv"><b>'+p+"% 틀림</b><small>"+o.n.toLocaleString()+"번 중 "+o.w.toLocaleString()+'번</small></div><i style="--q:'+p+'%"></i></div>'; }).join("")+"</div>"
    :'<div class="newsempty">'+(S.rows.length?"이 반에서 틀린 문제가 아직 없어요.":"아직 모인 기록이 없어요. 학생들이 퀴즈 던전을 하면 쌓이기 시작해요.")+"</div>");
 el.querySelectorAll("[data-qsv]").forEach(b=>b.onclick=()=>{ S.view=b.dataset.qsv; renderQuizStats(); }); $("qs-cls").onchange=e=>{ S.cls=e.target.value; renderQuizStats(); }; $("qs-load").onclick=loadQuizStats; }
