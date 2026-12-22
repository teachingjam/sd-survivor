/* SD 서바이버 · 순위 (v2.1)
   스토리: 난이도마다 누가 어디까지, 누가 먼저 돌파했는지 · 무한: 가장 오래 버틴 시간 · 퀴즈: 연속 정답 · 처치왕 · 골드왕
   반 대항전: 월요일마다 새로 시작. 기록은 로그인한 아이디로만 올라가요 (서버가 확인)
   온라인 기록(구글 시트, apps-script/Code.gs)에 이 기기의 내 기록을 합쳐서 보여 줘요. */
"use strict";
const LB_URL=((window.SD_CONFIG&&window.SD_CONFIG.leaderboardUrl)||"").trim();
const lbOnline={rows:[],clears:null,week:null,at:0,state:LB_URL?"idle":"off",busy:false}; // state: off | idle | ok | error
let lbCat="story",lbScope="all",lbDiff=1,lbStage=-1,pendingUploads=[];
/* "6학년 1반", "6학년1반", "6-1" are the same class (Code.gs clsKey_ does the same) */
const clsKey=c=>{ const m=/^\D*([1-6])\D+(\d{1,2})/.exec(String(c||"")); return m&&+m[2]>0?m[1]+"-"+ +m[2]:""; };
const clsName=c=>{ const m=/^(\d)-(\d+)$/.exec(clsKey(c)); return m?m[1]+"학년 "+m[2]+"반":String(c||""); };
function stageLabel(i){ return i>=11?"최종장":(i+1)+"장"; }
const lbShown=()=>screen==="menu"&&tabOpen("leaderboard");
function fetchLeaderboard(force){
 if(!LB_URL||lbOnline.busy||(!force&&Date.now()-lbOnline.at<15000))return;
 lbOnline.busy=true; if(lbShown())renderLeaderboard();
 fetch(LB_URL+(LB_URL.includes("?")?"&":"?")+"v=2&t="+Date.now()).then(r=>r.json()).then(d=>{
    if(!d||!d.ok||!Array.isArray(d.rows))throw new Error("bad");
    lbOnline.rows=d.rows; lbOnline.state="ok"; lbOnline.week=d.week&&Array.isArray(d.week.rows)?d.week:null; classPrize();
    // compact clears: people [cls,name,char], clears [person, stage, diff, seconds since t0, run seconds]
    lbOnline.clears=Array.isArray(d.clears)?d.clears.map(c=>{ const p=d.people[c[0]]; return {cls:p[0],name:p[1],char:p[2],stage:c[1],diff:c[2],t:(d.t0+c[3])*1000,sec:c[4]}; }):null; })
  .catch(()=>{ lbOnline.state="error"; })
  .finally(()=>{ lbOnline.busy=false; lbOnline.at=Date.now(); if(lbShown())renderLeaderboard(); }); }
function bestPayload(run){ const r=meta.records;
 return {v:2,cls:currentProfile.cls,name:currentProfile.name,char:sel.char,run:run||null,
   best:{bestStage:r.bestStage,bestStageClear:r.bestStageClear,bestStageDiff:r.bestStageDiff,bestRunKills:r.bestRunKills,bestRunKillsStage:r.bestRunKillsStage,
     bestRunGold:r.bestRunGold,bestRunGoldStage:r.bestRunGoldStage,endlessBest:r.endlessBest,endlessKills:r.endlessKills,endlessDepth:r.endlessDepth||0,
     quizStreak:r.quizStreakBest||0,quizCorrect:r.quizCorrect||0,quizBest:r.quizBest||0,runs:r.runs}}; }
/* the server only takes records with a valid login, and uses the name of that account */
const signed=p=>{ const k=profileKey(p.cls,p.name), a=currentProfile&&profileKey(currentProfile.cls,currentProfile.name)===k?currentProfile:profiles[k]; return Object.assign({},p,{id:a&&a.id||"",token:a&&a.token||""}); };
function postRecord(payload){ // "ago": a record sent late (no internet) still counts from when it happened
 const p=payload.run&&payload.run.at?Object.assign({},payload,{run:Object.assign({},payload.run,{ago:Math.max(0,Math.round((Date.now()-payload.run.at)/1000))})}):payload;
 return api(signed(p)).then(d=>{ if(!d||!d.ok)throw new Error(d&&d.error||"rejected"); }); }
function uploadRecord(run){ // when a run, a quiz or the daily mission ends and when a student logs in
 if(!LB_URL||!currentProfile||isMaster())return; if(run){ addClassPoints(run); if(run.mode==="daily"&&!lbOnline.week)return; run.at=Date.now(); } // an old server does not know the daily mission
 const payload=bestPayload(run); payload.rid=newNonce();
 postRecord(payload).then(()=>{ lbOnline.at=0; flushUploads(); }).catch(()=>{ if(!run)return; pendingUploads.push(payload); pendingUploads=pendingUploads.slice(-40); scheduleSave(); }); }
let flushing=false;
async function flushUploads(){ if(!LB_URL||flushing||!pendingUploads.length)return; flushing=true; // records kept while offline or before the student had an id
 for(const p of pendingUploads.slice()){ if(lbOnline.week&&!signed(p).token)continue;
   try{ await postRecord(p); pendingUploads=pendingUploads.filter(x=>x!==p); scheduleSave(); }catch(e){ if(!["auth","needid"].includes(e.message))break; } }
 flushing=false; }
setInterval(flushUploads,60000);

/* ================= 반 대항전 =================
   점수 규칙은 서버(apps-script/Code.gs points_)와 같아야 해요. 실제 순위는 서버가 센 점수예요. */
const WEEK_CAP=300, weekNo=t=>{ const d=dayNo(t); return d-(d+3)%7; };
function classPoints(r){ if(r.mode==="quiz")return Math.min(20,r.right||0); if(r.mode==="daily")return 15;
 const k=Math.min(20,Math.floor((r.kills||0)/50)); return r.mode==="endless"?k+Math.min(30,Math.floor((r.time||0)/60)):k+(r.cleared?10+5*(r.diff||0):0); }
function myWeek(){ const w=weekNo(serverNow()), m=meta.classWk; if(!m||m.w<w)meta.classWk={w,p:0,pw:m&&m.w===w-7?m.w:0,pp:m&&m.w===w-7?m.p:0}; return meta.classWk; }
function addClassPoints(run){ if(!lbOnline.week||!currentProfile.token||!clsKey(currentProfile.cls))return; const m=myWeek(), n=Math.min(WEEK_CAP-m.p,classPoints(run)); if(n<=0)return; m.p+=n; if(G&&run.mode!=="quiz"&&run.mode!=="daily")G.classGain=n; }
/* last week's result: rubies once per account for everyone who took part */
const PRIZE=[10,5,3];
function classPrize(){ const W=lbOnline.week; if(!W||!currentProfile||isMaster()||screen==="login")return; const m=myWeek(), key=clsKey(currentProfile.cls); if(!key||!m.pp||meta.classClaim===m.pw||m.pw!==W.now-7)return;
 const at=W.last.findIndex(r=>r[0]===key); if(at<0)return; meta.classClaim=m.pw; const place=1+W.last.filter(r=>r[1]>W.last[at][1]).length, rb=W.last.length>1?PRIZE[Math.min(2,place-1)]:PRIZE[2]; meta.ruby+=rb;
 logReward("luck","지난주 반 대항전 "+place+"위!",clsName(currentProfile.cls)+"이 "+W.last[at][1].toLocaleString()+"점을 모았어요. 내가 보탠 점수는 "+m.pp+"점이에요.",{ruby:rb}); toast("지난주 반 대항전 "+place+"위! 루비 +"+rb); if(screen==="menu")renderMenu(); }
function classBoard(){ const W=lbOnline.week, key=currentProfile&&!isMaster()?clsKey(currentProfile.cls):"", m=currentProfile?myWeek():{p:0};
 if(!W)return '<div class="empty-note">'+(lbOnline.busy?"점수를 불러오는 중이에요…":lbOnline.state==="ok"?"선생님이 서버를 새 버전으로 바꾸면 반 대항전이 시작돼요.":"인터넷에 연결되면 반 대항전 점수를 볼 수 있어요.")+"</div>";
 const at=W.rows.findIndex(r=>r[0]===key), max=Math.max(1,...W.rows.map(r=>r[1])), left=7-(dayNo(serverNow())-weekNo(serverNow())), up=at>0?W.rows[at-1]:null, me=at>=0?W.rows[at]:null;
 const how=[["quiz","퀴즈 정답 1개","1점"],["skull","몬스터 50마리","1점"],["story","스테이지 돌파","10~25점"],["endless","무한 모드 1분","1점"],["evo","오늘의 과학 임무","15점"]];
 return '<div class="lbmain"><div class="lbl"><div class="mecard pxf">'+(!key?"<b>반을 알 수 없어요</b><br>반 이름이 '6학년 1반'처럼 되어 있어야 해요. 선생님께 말씀드려 주세요.":me?"<b>우리 반 "+(at+1)+"위</b> · "+me[1].toLocaleString()+"점<br>"+(up?esc(clsName(up[0]))+"까지 "+(up[1]-me[1]+1).toLocaleString()+"점 차이예요.":W.rows.length>1?"지금 1등이에요! 끝까지 지켜 봐요.":"첫 점수를 냈어요! 다른 반도 곧 따라올 거예요."):"<b>우리 반은 아직 점수가 없어요</b><br>한 판만 해도 첫 점수를 낼 수 있어요!")
  +(currentProfile&&currentProfile.token&&key?'<div class="mycap"><span>내가 보탠 점수</span><b>'+m.p+" / "+WEEK_CAP+'</b><i class="hxp" style="--q:'+Math.round(m.p/WEEK_CAP*100)+'%"></i></div>':"")+"</div>"
  +'<div class="chow"><h2>점수 모으는 법</h2>'+how.map(h=>"<p>"+iconImg(h[0])+"<span>"+h[1]+"</span><b>"+h[2]+"</b></p>").join("")+"</div>"
  +'<p class="mini-note">월요일마다 새로 시작해요 ('+(left>1?left+"일 남음":"오늘까지")+"). 지난주에 함께한 학생은 1위 루비 "+PRIZE[0]+", 2위 "+PRIZE[1]+", 나머지 "+PRIZE[2]+"개를 받아요.</p>"
  +(W.last.length?'<div class="chow"><h2>지난주 결과</h2>'+W.last.slice(0,3).map((r,i)=>"<p><em>"+(i+1)+"위</em><span>"+esc(clsName(r[0]))+"</span><b>"+r[1].toLocaleString()+"점</b></p>").join("")+"</div>":"")+"</div>"
  +'<div class="lblist clslist">'+(W.rows.length?W.rows.map((r,i)=>'<div class="clsrow'+(r[0]===key?" me":"")+'"><span class="n">'+(i+1)+"</span><div><h4>"+esc(clsName(r[0]))+(r[0]===key?" (우리 반)":"")+"<b>"+r[1].toLocaleString()+'점</b></h4><i class="hxp" style="--q:'+Math.max(2,Math.round(r[1]/max*100))+'%"></i><small>'+r[2]+"명 참여 · 퀴즈 "+r[3].toLocaleString()+"개 · 처치 "+r[4].toLocaleString()+"마리 · 돌파 "+r[5]+"번</small>"+(r[7]&&r[7].length?"<small>많이 보탠 친구: "+r[7].map(x=>esc(x[0])+" "+x[1]).join(", ")+"</small>":"")+"</div></div>").join(""):'<div class="empty-note">이번 주 점수가 아직 없어요. 우리 반이 첫 점수를 내 볼까요?</div>')+"</div></div>"; }

/* everyone's records in one shape; my own (newest) values win over the sheet */
function lbPeople(){ const by=new Map(), key=(c,n)=>profileKey(c,n), mine=currentProfile&&!isMaster()?key(currentProfile.cls,currentProfile.name):null;
 const add=(cls,name,char,o)=>{ const k=key(cls,name), cur=by.get(k); if(!cur)by.set(k,Object.assign({key:k,cls,name,char:CHARS[char]?char:0,me:k===mine},o)); else { const rank=x=>(x.stage||0)*100+(x.clear?10:0)+(x.diff||0), top=rank(o)>rank(cur)?o:cur, {stage,clear,diff}=top; // these three describe one run, so they move together
   for(const f in o)if(typeof o[f]==="number"&&o[f]>(cur[f]||0))cur[f]=o[f]; Object.assign(cur,{stage,clear,diff}); } };
 for(const o of lbOnline.rows)add(o.cls,o.name,o.char,{stage:o.stage||0,clear:o.clear?1:0,diff:o.diff||0,kills:o.kills||0,killsStage:o.killsStage||0,gold:o.gold||0,goldStage:o.goldStage||0,endless:o.endless||0,endlessAt:o.endlessAt||0,depth:o.endlessDepth||0,streak:o.quizStreak||0,quiz:o.quizCorrect||0,quizBest:o.quizBest||0});
 const rec=(r)=>({stage:(r.bestStage==null?-1:r.bestStage)+1,clear:r.bestStageClear?1:0,diff:r.bestStageDiff||0,kills:r.bestRunKills||0,killsStage:(r.bestRunKillsStage||0)+1,gold:r.bestRunGold||0,goldStage:(r.bestRunGoldStage||0)+1,endless:r.endlessBest||0,depth:r.endlessDepth||0,streak:r.quizStreakBest||0,quiz:r.quizCorrect||0,quizBest:r.quizBest||0});
 if(mine)add(currentProfile.cls,currentProfile.name,sel.char,rec(meta.records));
 for(const k in profiles){ const p=profiles[k]; if(!p.master&&k!==mine&&p.meta&&p.meta.records)add(p.cls,p.name,p.sel?p.sel.char:0,rec(p.meta.records)); }
 return [...by.values()]; }
/* first clears, one per student × stage × difficulty */
function lbClears(){ const by=new Map(), put=c=>{ const k=profileKey(c.cls,c.name)+"|"+c.stage+"|"+c.diff, o=by.get(k); if(!o||(c.t&&c.t<o.t))by.set(k,Object.assign(c,{key:profileKey(c.cls,c.name)})); };
 (lbOnline.clears||[]).forEach(c=>put(Object.assign({},c)));
 const local=(cls,name,char,m)=>{ for(const k in (m.clears||{})){ const [s,d]=k.split("-").map(Number), c=m.clears[k], id=profileKey(cls,name)+"|"+s+"|"+d; if(!by.has(id))put({cls,name,char,stage:s,diff:d,t:c.t||0,sec:c.s||0}); } };
 if(currentProfile&&!isMaster())local(currentProfile.cls,currentProfile.name,sel.char,meta);
 for(const k in profiles){ const p=profiles[k]; if(!p.master&&p.meta&&!(currentProfile&&k===profileKey(currentProfile.cls,currentProfile.name)))local(p.cls,p.name,p.sel?p.sel.char:0,p.meta); }
 return [...by.values()]; }
const tOf=c=>c.t||Infinity;
/* ranked rows of a board: {key, cls, name, char, me, v, sub, tag} */
function boardRows(cat,diff,stage,scope){
 const me=currentProfile&&!isMaster()?profileKey(currentProfile.cls,currentProfile.name):null, inScope=x=>!scope||scope==="all"||clsName(x.cls)===scope, when=c=>c.t?fmtDate(c.t):"날짜 기록 전";
 if(cat==="story"){ const every=lbClears(), dated=new Set(every.map(c=>c.key+"|"+c.stage)), all=every.filter(c=>c.diff===diff&&inScope(c)); let rows;
   if(stage>=0){ rows=all.filter(c=>c.stage===stage).sort((a,b)=>tOf(a)-tOf(b)||a.sec-b.sec).map((c,i)=>Object.assign({},c,{v:when(c),sub:c.sec?"걸린 시간 "+fmtTime(c.sec):"",tag:i===0&&c.t?"최초 돌파":""})); }
   else{ const best=new Map(); for(const c of all){ const o=best.get(c.key); if(!o||c.stage>o.stage)best.set(c.key,c); }
     for(const p of lbPeople())if(p.diff===diff&&p.stage>0&&p.clear&&inScope(p)&&!dated.has(p.key+"|"+(p.stage-1))&&!(best.has(p.key)&&best.get(p.key).stage>=p.stage-1))best.set(p.key,{key:p.key,cls:p.cls,name:p.name,char:p.char,stage:p.stage-1,t:0,sec:0}); // records from before clear dates were kept. A dated clear of that stage says the real difficulty: the summary row may only name one that was tried
     rows=[...best.values()].sort((a,b)=>b.stage-a.stage||tOf(a)-tOf(b)).map(c=>Object.assign({},c,{v:stageLabel(c.stage)+" 돌파",sub:when(c)})); }
   return rows.map(r=>Object.assign(r,{me:r.key===me})); }
 const P=lbPeople().filter(inScope), S={
  endless:[p=>p.endless,(a,b)=>b.endless-a.endless||(a.endlessAt||Infinity)-(b.endlessAt||Infinity),p=>[fmtTime(p.endless)+" 생존",(p.depth?p.depth+"번째 무대까지":"")+(p.endlessAt?(p.depth?" · ":"")+fmtDate(p.endlessAt):"")]],
  quiz:[p=>p.streak||p.quiz,(a,b)=>b.streak-a.streak||b.quiz-a.quiz,p=>[p.streak+"개 연속","모두 "+p.quiz.toLocaleString()+"개 정답"]],
  kills:[p=>p.kills,(a,b)=>b.kills-a.kills,p=>[p.kills.toLocaleString()+"마리",p.killsStage?stageLabel(p.killsStage-1):""]],
  gold:[p=>p.gold,(a,b)=>b.gold-a.gold,p=>[p.gold.toLocaleString()+"골드",p.goldStage?stageLabel(p.goldStage-1):""]]}[cat];
 return P.filter(S[0]).sort(S[1]).map(p=>{ const [v,sub]=S[2](p); return Object.assign({},p,{v,sub}); }); }
const LB_CATS=[["story","스토리"],["class","반 대항전"],["endless","무한 모드"],["quiz","과학 퀴즈"],["kills","처치왕"],["gold","골드왕"]];
const LB_RULE={story:"높은 장까지 깬 순서예요. 같은 장이면 먼저 돌파한 사람이 위예요.",endless:"모두 같은 코스에서 가장 오래 버틴 시간이에요. 같으면 먼저 세운 사람이 위예요.",
 quiz:"틀리지 않고 이어서 맞힌 문제 수예요. 다음 판까지 이어져요! 같으면 모두 맞힌 수로 정해요.",kills:"한 판에서 가장 많이 처치한 수예요.",gold:"한 판에서 가장 많이 모은 골드예요."};
/* what it takes to move up one place */
function lbNext(rows,i){ const me=rows[i], up=rows[i-1]; if(!up)return "지금 1등이에요! 기록을 지켜 보세요.";
 const n=esc(up.name); if(lbCat==="endless")return n+"까지 "+fmtTime(up.endless-me.endless+1)+" 더 버티면 돼요."; if(lbCat==="quiz")return n+"까지 연속 정답 "+Math.max(1,up.streak-me.streak+(up.streak>me.streak?0:1))+"개 차이예요.";
 if(lbCat==="kills")return n+"까지 "+(up.kills-me.kills+1).toLocaleString()+"마리 차이예요."; if(lbCat==="gold")return n+"까지 "+(up.gold-me.gold+1).toLocaleString()+"골드 차이예요.";
 if(lbStage>=0)return josa(n,"이가")+" 바로 앞이에요. 다른 장은 먼저 돌파해 보세요!"; return up.stage>me.stage?stageLabel(me.stage+1)+"을 깨면 "+josa(n,"을를")+" 따라잡을 수 있어요.":stageLabel(Math.min(11,me.stage+1))+"을 먼저 깨면 "+josa(n,"을를")+" 앞질러요!"; }
function renderLeaderboard(){
 const el=$("tab-leaderboard"); if(!el)return; const cats='<div class="chips">'+LB_CATS.map(c=>'<button class="pxf'+(lbCat===c[0]?" sel":"")+'" data-lbcat="'+c[0]+'">'+c[1]+"</button>").join(""), pickCat=()=>el.querySelectorAll("[data-lbcat]").forEach(b=>b.onclick=()=>{ lbCat=b.dataset.lbcat; lbStage=-1; click(); renderLeaderboard(); });
 if(lbCat==="class"){ el.innerHTML=cats+'</div><p class="lbsub mini-note">이번 주에 우리 반이 모은 점수예요. 월요일마다 새로 시작해요.</p>'+classBoard()+'<div class="lbstatus"></div>'; pickCat(); return; }
 const story=lbCat==="story", rows=boardRows(lbCat,lbDiff,story?lbStage:-1,lbScope), mi=rows.findIndex(r=>r.me), hero=c=>pxImg.hero(CHARS[c]?CHARS[c].id:CHARS[0].id);
 const classes=[...new Set(lbOnline.rows.map(r=>clsName(r.cls)).concat(currentProfile&&!isMaster()?[clsName(currentProfile.cls)]:[]))].sort(), old=document.querySelector(".lblist"), top=old?old.scrollTop:0;
 const pod=[1,0,2].map(i=>{ const r=rows[i]; return '<div class="p p'+(i+1)+'">'+(r?'<img src="'+hero(r.char)+'" alt=""><b>'+esc(r.name)+"</b><span>"+esc(r.v)+"</span>":"<span>비어 있어요</span>")+'<div class="st">'+(i+1)+"</div></div>"; }).join("");
 const first=story?lbClears().filter(c=>c.diff===lbDiff&&(lbScope==="all"||clsName(c.cls)===lbScope)):[], firsts=STAGES.map((_,s)=>first.filter(c=>c.stage===s).sort((a,b)=>tOf(a)-tOf(b))[0]);
 el.innerHTML=cats+'<select class="right pxf" id="lbscope" aria-label="반 고르기"><option value="all">모든 반</option>'+classes.map(c=>'<option value="'+esc(c)+'"'+(lbScope===c?" selected":"")+">"+esc(c)+"</option>").join("")+"</select></div>"
  +(story?'<div class="chips">'+DIFFS.map((d,i)=>'<button class="pxf'+(lbDiff===i?" sel":"")+'" data-lbdiff="'+i+'">'+d.name+"</button>").join("")+"</div>":'<p class="lbsub mini-note">'+LB_RULE[lbCat]+"</p>")
  +'<div class="lbmain"><div class="lbl">'+(story?"":'<div class="podium pxf">'+pod+"</div>")
  +(currentProfile&&!isMaster()?'<div class="mecard pxf">'+(mi>=0?"<b>나는 "+(mi+1)+"위</b> · "+esc(rows[mi].v)+"<br>"+lbNext(rows,mi):"<b>아직 내 기록이 없어요</b><br>"+(story?DIFFS[lbDiff].name+" 난이도 "+(lbStage>=0?stageLabel(lbStage)+"을":"스테이지를")+" 돌파하면 여기에 올라와요.":lbCat==="quiz"?"퀴즈 던전에서 문제를 맞혀 보세요!":lbCat==="endless"?"무한 모드에 도전해 보세요!":"한 판을 끝내면 기록돼요."))+"</div>":"")
  +(story?'<div><h2>장마다 최초 돌파</h2><div class="lbstages">'+STAGES.map((s,i)=>'<button class="pxf'+(lbStage===i?" sel":"")+'" data-lbstage="'+i+'">'+stageLabel(i)+"<small>"+(firsts[i]?esc(firsts[i].name):"도전!")+"</small></button>").join("")+"</div></div>":"")
  +(story?'<p class="mini-note">'+(lbStage>=0?stageLabel(lbStage)+" "+DIFFS[lbDiff].name+"을 먼저 돌파한 순서예요. 한 번 더 누르면 전체 순위로 돌아가요.":LB_RULE[lbCat])+"</p>":"")+"</div>"
  +'<div class="lblist">'+(rows.length?rows.slice(0,100).map((r,i)=>'<div class="lbrow'+(r.me?" me":"")+'"><span class="n">'+(i+1)+'</span><img src="'+hero(r.char)+'" alt=""><div><h4>'+esc(r.name)+(r.me?" (나)":"")+"</h4><small>"+esc(clsName(r.cls))+(r.tag?' · <b class="cmp up">'+r.tag+"</b>":"")+'</small></div><div class="v">'+esc(r.v)+"<small>"+esc(r.sub||"")+"</small></div></div>").join("")
    :'<div class="empty-note">'+(lbOnline.busy?"기록을 불러오는 중이에요…":story?"아직 "+DIFFS[lbDiff].name+(lbStage>=0?" "+stageLabel(lbStage):"")+" 돌파자가 없어요.<br>첫 번째 돌파자가 되어 보세요!":"아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!")+"</div>")+"</div></div>"
  +'<div class="lbstatus">'+(lbOnline.busy?"새 기록을 불러오는 중…":lbOnline.state==="ok"?(currentProfile&&!isMaster()&&lbOnline.week&&!currentProfile.token?"아이디로 로그인해야 내 기록이 모두의 순위에 올라가요. 내 정보 → 계정에서 만들 수 있어요.":lbOnline.clears||!story?"모든 기기의 기록을 모은 순위예요.":"돌파 날짜는 선생님이 서버를 새 버전으로 바꾼 뒤부터 모두에게 보여요."):lbOnline.state==="off"?"온라인 순위가 꺼져 있어 이 기기의 기록만 보여요.":"인터넷에 연결되지 않아 이 기기의 기록만 보여요.")+(pendingUploads.length?" 아직 못 올린 기록 "+pendingUploads.length+"개는 연결되거나 로그인하면 보내요.":"")+"</div>";
 const l2=document.querySelector(".lblist"); if(l2)l2.scrollTop=top; const re=()=>{ click(); renderLeaderboard(); };
 pickCat();
 el.querySelectorAll("[data-lbdiff]").forEach(b=>b.onclick=()=>{ lbDiff=+b.dataset.lbdiff; re(); });
 el.querySelectorAll("[data-lbstage]").forEach(b=>b.onclick=()=>{ const s=+b.dataset.lbstage; lbStage=lbStage===s?-1:s; re(); });
 $("lbscope").onchange=e=>{ lbScope=e.target.value; renderLeaderboard(); }; }
