/* SD 서바이버 · 계정과 저장 (v2.1)
   아이디 + 비밀번호로 어느 기기에서든 로그인해요. 진행 기록은 이 기기(localStorage)와 온라인 서버(apps-script/Code.gs)에 함께 저장돼요.
   인터넷이 안 되면 기기 기록으로 계속하고, 연결되면 다시 올려요. 비밀번호 원문은 기기에도 시트에도 남기지 않아요. */
"use strict";
function hashPass(str){ let h=5381; const s2="sd-survivor:"+str; for(let i=0;i<s2.length;i++)h=((h<<5)+h+s2.charCodeAt(i))>>>0; return h.toString(36); }
function profileKey(cls,name){ return String(cls).trim()+"|"+String(name).trim(); }
const normId=s=>String(s||"").trim().toLowerCase().replace(/\s+/g,"");
const ID_RE=/^[a-z0-9가-힣_]{2,16}$/;
/* teacher test account (id 마스터): everything unlocked, stays on this device, kept off the leaderboard */
const MASTER={id:"마스터",cls:"선생님",name:"마스터",hash:"1ed2o8x"};
function isMaster(){ return !!(currentProfile&&currentProfile.master); }
function grantMaster(m){ m.cleared=Array.from({length:12},()=>true); m.unlocked=11; m.heroXp={hangyeol:99999,bolt:99999,lumi:99999}; m.gold=Math.max(m.gold||0,999999); m.ruby=Math.max(m.ruby||0,9999); }

/* ================= DEVICE STORAGE ================= */
const STORE_KEY="sd-survivor:v1", CLOUD_FIELDS=["id","token","rev","sig","pend"];
let saveTimer=null,lastClass="",lastKey=null;
function persistProfile(){ if(!currentProfile)return; const p=currentProfile, rec={cls:p.cls,name:p.name,passHash:p.passHash,master:!!p.master,meta:JSON.parse(JSON.stringify(meta)),sel:{...sel}};
 CLOUD_FIELDS.forEach(f=>{ if(p[f]!=null)rec[f]=p[f]; }); profiles[profileKey(p.cls,p.name)]=rec; }
function saveStore(){ clearTimeout(saveTimer); saveTimer=null; persistProfile(); if(currentProfile)lastClass=currentProfile.cls;
 try{ localStorage.setItem(STORE_KEY,JSON.stringify({v:1,profiles,settings,lastClass,pendingUploads,lastKey:currentProfile?profileKey(currentProfile.cls,currentProfile.name):null})); }catch(e){ /* storage blocked or full: the cloud still has it */ } }
function scheduleSave(){ if(!saveTimer)saveTimer=setTimeout(saveStore,400); }
function loadStore(){ try{ const data=JSON.parse(localStorage.getItem(STORE_KEY)||"null"); if(!data)return;
   if(data.profiles)for(const k in data.profiles){ const p=data.profiles[k]; if(p&&p.cls&&p.name&&p.meta)profiles[k]=p; }
   if(data.settings)Object.keys(settings).forEach(k=>{ if(typeof data.settings[k]==="boolean")settings[k]=data.settings[k]; });
   lastClass=data.lastClass||""; lastKey=data.lastKey||null; if(Array.isArray(data.pendingUploads))pendingUploads=data.pendingUploads.slice(-40); }catch(e){} }
setInterval(()=>{ if(currentProfile)saveStore(); },15000);
addEventListener("pagehide",()=>{ saveStore(); cloudSave(true); });
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"){ saveStore(); cloudSave(true); } });

function activateProfile(rec){
 currentProfile={cls:rec.cls,name:rec.name,passHash:rec.passHash,master:!!rec.master}; CLOUD_FIELDS.forEach(f=>{ if(rec[f]!=null)currentProfile[f]=rec[f]; });
 meta=Object.assign(makeMeta(),JSON.parse(JSON.stringify(rec.meta||{})));
 meta.records=Object.assign(makeMeta().records,meta.records||{}); meta.missionsDone=meta.missionsDone||{}; meta.inventory=meta.inventory||[]; meta.clears=meta.clears||{};
 meta.equipped=meta.equipped||{}; meta.up=Object.assign(makeMeta().up,meta.up||{}); meta.codex=Object.assign(makeMeta().codex,meta.codex||{}); meta.ruby=meta.ruby||0; Gear.migrate(meta); _pStatCache=null;
 if(!Array.isArray(meta.cleared)||meta.cleared.length<12)meta.cleared=Array.from({length:12},(_,i)=>!!(meta.cleared&&meta.cleared[i]));
 if(rec.master)grantMaster(meta);
 if(meta.records.bestStage<0){ let bs=-1; meta.cleared.forEach((c,i)=>{ if(c)bs=i; }); if(bs>=0){ meta.records.bestStage=bs; meta.records.bestStageClear=true; } }
 if(rec.sel)Object.assign(sel,rec.sel); sel.stage=clamp(sel.stage||0,0,meta.unlocked); lbDiff=sel.diff||0;
 if(!meta.missionItemV2){ meta.missionItemV2=true; let granted=0; for(const m of MISSIONS)if(m.item!=null&&meta.missionsDone[m.id]){ grantMissionReward(Object.assign({},m,{reward:0})); granted++; } if(granted)meta._retroNotice=granted; }
 $("login").classList.remove("on"); screen="menu"; $("menu").style.display=""; $("hud").classList.remove("on");
 // operator tab only for the master account; news is per account, so reset it on every login
 $("admintab").hidden=!isMaster(); adminData=null; adminErr=""; if(!isMaster()&&tabOpen("admin"))curTab="play";
 news.notices=[]; news.messages=[]; news.at=0; news.state=LB_URL?"idle":"off"; updateNewsBadge(); goTab(curTab);
 uploadRecord(null); fetchLeaderboard(true); fetchNews(true); if(window.Tut)Tut.maybeStart(); }
function showLogin(){ screen="login"; $("in-pass").value=$("in-newpass").value=""; linkKey=null; setLoginMode("login"); $("login").classList.add("on"); $("menu").style.display="none"; }
function logout(){ saveStore(); cloudSave(true); currentProfile=null; saveStore(); showLogin(); }

/* ================= CLOUD SAVE =================
   rev = how many times the server copy was saved. A save only goes through when this device has seen the newest copy;
   otherwise the student picks which progress to keep. */
const cloud={state:"idle",at:0,busy:false,asked:false}; // idle | ok | busy | error | auth | old
const strHash=s=>{ let h=5381; for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0; return (h>>>0).toString(36); };
const sigOf=m=>strHash(JSON.stringify([m.gold,m.ruby,m.up,m.unlocked,m.cleared,m.clears,m.missionsDone,m.inventory,m.equipped,m.coupons,m.msgClaimed,m.tutGift,m.tut,m.endingSeen,m.quizDay,m.records,m.heroXp,m.quizWrong,m.stamps,m.classWk&&m.classWk.p,m.classClaim,m.daily&&(m.daily.p||m.daily.done)?m.daily:0]));
const newNonce=()=>"n"+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const sumOf=m=>({n:(m.cleared||[]).filter(Boolean).length,gold:m.gold||0,ruby:m.ruby||0,items:(m.inventory||[]).length,runs:(m.records||{}).runs||0});
const sumText=s=>s?"스토리 "+(s.n||0)+" / 12 · "+(s.runs||0)+"판<br>골드 "+(s.gold||0).toLocaleString()+" · 루비 "+(s.ruby||0).toLocaleString()+"<br>장비 "+(s.items||0)+"개":"";
function cloudState(s){ cloud.state=s; if(screen==="menu"&&tabOpen("info")&&infoSub==="save"&&!["INPUT"].includes((document.activeElement||{}).tagName))renderAccount(); }
/* the server copy moved on: ours (an answer we never saw), or someone else's? */
function adoptOwn(p,d){ const x=d.nonce&&(p.pend||[]).find(q=>q[0]===d.nonce); if(!x)return false; p.rev=d.rev; p.sig=x[1]; p.pend=[]; return true; }
function cloudSave(leaving,force){ const p=currentProfile;
 if(!p||p.master||!p.id||!p.token||!LB_URL||(cloud.busy&&!leaving)||cloud.asked)return Promise.resolve(false);
 const sig=sigOf(meta); if(sig===p.sig&&!force)return Promise.resolve(true);
 if(leaving&&p.pend&&p.pend.some(q=>q[1]===sig&&Date.now()-q[2]<20000))return Promise.resolve(false); // already on its way
 const nonce=newNonce(), body={action:"save",id:p.id,token:p.token,rev:p.rev||0,nonce,force:!!force&&force!=="retry",sum:sumOf(meta),save:JSON.stringify({meta,sel})}; p.pend=(p.pend||[]).slice(-5).concat([[nonce,sig,Date.now()]]); persistProfile();
 if(leaving){ const t=JSON.stringify(body); saveStore(); try{ fetch(LB_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:t,keepalive:new Blob([t]).size<60000}).then(r=>r.json()).then(d=>{ if(d&&d.ok){ p.rev=d.rev; p.sig=sig; p.pend=[]; cloud.at=Date.now(); scheduleSave(); } }).catch(()=>{}); }catch(e){} return Promise.resolve(false); }
 cloud.busy=true; cloudState("busy");
 return api(body).then(d=>{ cloud.busy=false; if(currentProfile!==p)return false;
   if(d&&d.ok){ p.rev=d.rev; p.sig=sig; p.pend=[]; cloud.at=Date.now(); saveStore(); cloudState("ok"); return true; }
   if(d&&d.error==="conflict"){ if(adoptOwn(p,d)){ cloudState("ok"); return cloudSave(false,"retry"); } cloudState("error"); askConflict(d); return false; }
   cloudState(d&&d.error==="auth"?"auth":isOldServer(d)||(d&&d.error==="unknown action")?"old":"error"); return false; })
  .catch(()=>{ cloud.busy=false; cloudState("error"); return false; }); }
/* after a reload: did another device play since? */
function cloudCheck(){ const p=currentProfile; if(!p||p.master||!p.id||!p.token||!LB_URL||cloud.busy||cloud.asked)return;
 api({action:"check",id:p.id,token:p.token}).then(d=>{ if(currentProfile!==p)return;
   if(!d||!d.ok)return cloudState(d&&d.error==="auth"?"auth":isOldServer(d)||(d&&d.error==="unknown action")?"old":"error");
   if(d.rev===(p.rev||0)||adoptOwn(p,d)){ cloudState("ok"); return cloudSave(); }
   if(d.rev<(p.rev||0)){ p.rev=d.rev; return cloudSave(false,true); }
   if(sigOf(meta)===p.sig)return cloudLoad(); askConflict(d); }).catch(()=>cloudState("error")); }
function cloudLoad(){ const p=currentProfile; if(!p)return Promise.resolve();
 return api({action:"load",id:p.id,token:p.token}).then(d=>{ if(currentProfile!==p||!d||!d.ok||!d.save)return;
   whenMenu(()=>{ if(currentProfile!==p)return; applyCloud(p,d); toast("다른 기기에서 하던 기록을 불러왔어요"); }); }).catch(()=>cloudState("error")); }
function applyCloud(p,d){ const s=JSON.parse(d.save), rec=Object.assign({},p,{meta:s.meta,sel:s.sel,rev:d.rev,sig:sigOf(s.meta),pend:[]}); activateProfile(rec); currentProfile.sig=sigOf(meta); cloud.at=Date.now(); cloudState("ok"); saveStore(); }
function whenMenu(fn){ if(screen==="menu"&&!(window.Tut&&Tut.active()))fn(); else setTimeout(()=>whenMenu(fn),1500); }
function askConflict(d){ const p=currentProfile; if(cloud.asked)return; cloud.asked=true;
 whenMenu(()=>{ if(currentProfile!==p){ cloud.asked=false; return; }
  dialog("<h3>어느 기록으로 이어서 할까요?</h3><p>이 아이디로 다른 기기에서도 게임을 했어요. 고르지 않은 기록은 사라져요.</p><div class=\"pickcards\"><button id=\"pk-dev\"><b>이 기기 기록</b>"+sumText(sumOf(meta))+'</button><button id="pk-cloud"><b>클라우드 기록</b>'+sumText(d.sum)+(d.at?"<br>"+fmtDate(d.at)+" 저장":"")+"</button></div>",()=>{
   $("pk-dev").onclick=()=>{ closeDialog(); cloud.asked=false; p.rev=d.rev; cloudSave(false,true).then(ok=>toast(ok?"이 기기 기록으로 저장했어요":"아직 올리지 못했어요. 곧 다시 저장할게요")); };
   $("pk-cloud").onclick=()=>{ closeDialog(); cloud.asked=false; cloudLoad(); }; }); }); }
setInterval(()=>{ if(screen==="menu"||screen==="result")cloudSave(); },75000);

/* ================= LOGIN SCREEN ================= */
let loginMode="login",loginBusy=false,linkKey=null; // linkKey: an old class+name profile on this device that is getting an id
const LOGIN_ERR={badpass:"비밀번호가 맞지 않아요. 다시 확인해 주세요.",noid:"없는 아이디예요. 처음이라면 회원가입을 눌러 주세요.",idtaken:"이미 다른 친구가 쓰는 아이디예요. 다른 아이디로 정해 주세요.",
 nametaken:"이 반과 이름으로 만든 아이디가 이미 있어요. 그 아이디로 로그인하거나 선생님께 물어보세요.",locked:"비밀번호를 여러 번 틀렸어요. 5분 뒤에 다시 해 주세요.",badid:"아이디는 한글·영어·숫자 2~16글자로 정해 주세요.",shortpass:"비밀번호는 4글자 이상으로 정해 주세요.",
 auth:"다시 로그인해 주세요.",server:"서버가 잠깐 바빠요. 조금 뒤에 다시 해 주세요."};
const legacyProfiles=()=>Object.keys(profiles).filter(k=>!profiles[k].id&&!profiles[k].master);
/* the box keeps the height of the longer form, so switching tabs does not move it */
function setLoginMode(m){ const box=document.querySelector(".loginpanel"); if(box&&box.offsetHeight){ box.style.minHeight=""; fillLogin("register"); const h=box.offsetHeight; box.style.minHeight=h+"px"; } fillLogin(m); }
function fillLogin(m){ loginMode=m; const reg=m==="register", old=linkKey&&profiles[linkKey];
 $("tab-login").classList.toggle("sel",!reg); $("tab-register").classList.toggle("sel",reg); $("regfields").hidden=!reg||!!old; $("newpassfield").hidden=true;
 $("passlabel").textContent=old?"쓰던 비밀번호":"비밀번호"; $("loginbtn").textContent=reg?(old?"아이디 만들고 이어서 하기":"회원가입하고 시작"):"로그인"; $("loginerr").classList.remove("on");
 $("loginhint").innerHTML=old?"<b>"+esc(old.cls+" "+old.name)+"</b>의 기록을 그대로 가져가요. 새로 쓸 아이디를 정해 주세요.":reg?"아이디와 비밀번호는 꼭 기억해 두세요. 다른 곳에서 쓰는 비밀번호는 쓰지 마세요.":"아이디와 비밀번호만 있으면 학교, 집 어디서든 이어서 할 수 있어요.";
 $("in-class").value=$("in-class").value||lastClass; const L=legacyProfiles(); $("legacy").hidden=!L.length;
 $("legacylist").innerHTML=L.map(k=>'<button type="button" class="pxf'+(k===linkKey?" sel":"")+'" data-legacy="'+esc(k)+'">'+esc(profiles[k].cls+" "+profiles[k].name)+"</button>").join("");
 document.querySelectorAll("[data-legacy]").forEach(b=>b.onclick=()=>{ linkKey=b.dataset.legacy; setLoginMode("register"); $("in-id").focus(); }); }
function loginError(msg){ const el=$("loginerr"); el.textContent=msg; el.classList.add("on"); loginBusy=false; $("loginbtn").disabled=false; }
const newRec=(cls,name,hash)=>{ const rec={cls,name,passHash:hash,meta:makeMeta(),sel:{char:0,stage:0,diff:1,mode:"story"}}, it={id:rec.meta.nextItemId++,slot:"boots",rarity:0,plus:0,name:"낡은 신속 운동화",stats:{speed:1.8},v:3}; it.power=basePower(it);
 rec.meta.inventory.push(it); rec.meta.equipped.boots=it.id; rec.meta.tut="new"; return rec; }; // starter boots so the equipment tab is not empty; tut starts the tutorial
const serverCantDoAccounts=d=>isOldServer(d)||(d&&d.error==="unknown action");
/* returns null when it worked, or the message to show */
async function signup(id,pass,rec){ if(!ID_RE.test(id)||id===MASTER.id)return LOGIN_ERR.badid; if(pass.length<4)return LOGIN_ERR.shortpass;
 if(Object.values(profiles).some(p=>p.id===id&&!(p.cls===rec.cls&&p.name===rec.name)))return LOGIN_ERR.idtaken;
 rec.passHash=hashPass(pass); let off=!LB_URL, d=null; const nonce=newNonce();
 if(!off){ try{ d=await api({action:"signup",id,pass,cls:rec.cls,name:rec.name,nonce,sum:sumOf(rec.meta),save:JSON.stringify({meta:rec.meta,sel:rec.sel})}); }catch(e){ return "인터넷에 연결되지 않아 아이디를 만들 수 없어요. 연결을 확인해 주세요."; } off=serverCantDoAccounts(d); }
 if(off){ rec.id=id; cloud.state="old"; return null; } // the server is not updated yet: works on this device, moves to the cloud at a later login
 if(!d||!d.ok)return LOGIN_ERR[d&&d.error]||LOGIN_ERR.server;
 rec.id=id; rec.token=d.token; rec.rev=d.rev; rec.sig=sigOf(rec.meta); cloud.state="ok"; cloud.at=Date.now(); return null; }
async function submitLogin(){
 if(loginBusy)return; AudioSys.init(); $("loginerr").classList.remove("on"); const id=normId($("in-id").value), pass=$("in-pass").value;
 if(!id)return loginError("아이디를 입력해 주세요."); if(!pass)return loginError("비밀번호를 입력해 주세요.");
 if(id===MASTER.id){ if(hashPass(pass)!==MASTER.hash)return loginError(LOGIN_ERR.badpass); const key=profileKey(MASTER.cls,MASTER.name); let rec=profiles[key];
   if(!rec)rec=profiles[key]={cls:MASTER.cls,name:MASTER.name,meta:makeMeta(),sel:{char:0,stage:0,diff:1,mode:"story"}};
   rec.master=true; rec.passHash=MASTER.hash; activateProfile(rec); AudioSys.play("unlock"); toast("마스터 계정: 모든 스테이지·무기 열림"); return; }
 loginBusy=true; $("loginbtn").disabled=true; const label=$("loginbtn").textContent; $("loginbtn").textContent="확인하는 중…"; let err=null;
 try{ err=loginMode==="register"?await doRegister(id,pass):await doLogin(id,pass); }catch(e){ err=LOGIN_ERR.server; }
 loginBusy=false; $("loginbtn").disabled=false; $("loginbtn").textContent=label; if(err)loginError(err); }
async function doRegister(id,pass){ const old=linkKey&&profiles[linkKey];
 if(old){ if(hashPass(pass)!==old.passHash)return "쓰던 비밀번호가 맞지 않아요. 전에 쓰던 비밀번호를 넣어 주세요."; let np=pass;
   if(pass.length<4){ np=$("in-newpass").value; if($("newpassfield").hidden||np.length<4){ $("newpassfield").hidden=false; $("in-newpass").focus(); return "쓰던 비밀번호가 짧아서 새 비밀번호가 필요해요. 4글자 이상으로 정해 주세요."; } }
   const rec=Object.assign({},old), e=await signup(id,np,rec); if(e)return e; profiles[linkKey]=rec; linkKey=null; activateProfile(rec); AudioSys.play("levelup"); return null; }
 const cls=clsName($("in-class").value.trim()), name=$("in-name").value.trim(); if(!cls)return "반을 입력해 주세요. 예: 5학년 2반"; if(!name)return "이름을 입력해 주세요.";
 const key=profileKey(cls,name), same=Object.keys(profiles).find(k=>k===key||(profiles[k].name===name&&clsKey(cls)&&clsKey(profiles[k].cls)===clsKey(cls))); if(same)return profiles[same].id?LOGIN_ERR.nametaken:"이 기기에 이 이름의 기록이 있어요. 아래 '전에 하던 기록 이어서 하기'에서 골라 주세요.";
 const rec=newRec(cls,name,""), e=await signup(id,pass,rec); if(e)return e; profiles[key]=rec; activateProfile(rec); AudioSys.play("levelup"); return null; }
async function doLogin(id,pass){ const local=Object.values(profiles).find(p=>p.id===id), offline=async msg=>{ if(!local)return msg; if(local.passHash!==hashPass(pass))return LOGIN_ERR.badpass; activateProfile(local); AudioSys.play("click"); return null; };
 if(!LB_URL)return offline(LOGIN_ERR.noid); let d;
 try{ d=await api({action:"login",id,pass}); }catch(e){ return offline("인터넷에 연결되지 않아 로그인할 수 없어요. 연결을 확인해 주세요."); }
 if(serverCantDoAccounts(d))return offline("온라인 서버가 아직 새 버전이 아니에요. 선생님께 알려 주세요.");
 if(!d||!d.ok){ if(d&&d.error==="noid"&&local&&!local.token&&local.passHash===hashPass(pass)){ const rec=Object.assign({},local), e=await signup(id,pass,rec); if(e)return e; profiles[profileKey(rec.cls,rec.name)]=rec; activateProfile(rec); return null; }
   return LOGIN_ERR[d&&d.error]||LOGIN_ERR.server; }
 const key=profileKey(d.cls,d.name), here=profiles[key], base={cls:d.cls,name:d.name,passHash:hashPass(pass),id,token:d.token,rev:d.rev}, s=d.save?JSON.parse(d.save):null; cloud.asked=false; cloud.at=Date.now();
 const dirty=here&&here.meta&&sigOf(here.meta)!==here.sig&&!(here.pend||[]).some(q=>q[0]===d.nonce&&sigOf(here.meta)===q[1]);
 if(here&&dirty&&s){ activateProfile(Object.assign({},here,base,{rev:here.rev})); cloud.state="ok"; AudioSys.play("click");
   if(here.id===id&&here.rev===d.rev){ currentProfile.rev=d.rev; cloudSave(); } else askConflict(d); return null; }
 const rec=Object.assign(s?{meta:s.meta,sel:s.sel}:here?{meta:here.meta,sel:here.sel}:newRec(d.cls,d.name,""),base); activateProfile(rec); currentProfile.sig=s?sigOf(meta):null; cloud.state="ok"; saveStore(); if(!s)cloudSave(); AudioSys.play("click"); return null; }

/* ================= ACCOUNT PAGE (내 정보 > 계정) ================= */
const linkForm=()=>'<div class="field"><label for="lk-id">새 아이디 (한글·영어·숫자 2~16글자)</label><input class="fld" id="lk-id" autocomplete="off" autocapitalize="none" maxlength="16"></div><div class="field"><label for="lk-pass">비밀번호 (4글자 이상)</label><input class="fld" id="lk-pass" type="password" autocomplete="new-password" maxlength="30"></div><div class="couponmsg err" id="lk-err"></div>';
async function submitLink(){ const p=currentProfile, b=$("lk-go"); if(!p||p.token)return; b.disabled=true; const e0=$("lk-err"); e0.textContent="만드는 중…"; persistProfile();
 const rec=Object.assign({},profiles[profileKey(p.cls,p.name)]), e=await signup(normId($("lk-id").value),$("lk-pass").value,rec); if(currentProfile!==p)return;
 if(e){ $("lk-err").textContent=e; b.disabled=false; return; }
 CLOUD_FIELDS.forEach(f=>{ if(rec[f]!=null)p[f]=rec[f]; }); p.passHash=rec.passHash; saveStore(); closeDialog(); AudioSys.play("levelup"); toast(p.token?"'"+p.id+"'로 아이디를 만들었어요. 이제 어디서든 로그인할 수 있어요!":"아이디를 이 기기에 만들었어요. 서버가 준비되면 클라우드에 올라가요"); renderMenu(); }
/* students who were already playing without an id: ask once per visit */
let linkAsked=false;
function askLink(){ if(linkAsked||!currentProfile||isMaster()||currentProfile.id||!LB_URL)return; linkAsked=true;
 whenMenu(()=>{ if(!currentProfile||currentProfile.id||isMaster())return; dialog("<h3>아이디를 만들어 주세요</h3><p>이제 <b>아이디와 비밀번호</b>만 있으면 학교에서도 집에서도 이어서 할 수 있어요. 지금까지의 기록은 그대로 가져가요.</p>"+linkForm()+'<div class="bdbtns"><button class="btn sub" id="lk-later">나중에</button><button class="btn" id="lk-go">아이디 만들기</button></div>',d=>{ $("lk-later").onclick=closeDialog; $("lk-go").onclick=submitLink; d.querySelectorAll("input").forEach(i=>i.onkeydown=e=>{ e.stopPropagation(); if(e.key==="Enter")submitLink(); }); }); }); }
function renderAccount(){ const el=$("tab-save"), p=currentProfile; if(!el||!p)return; const S={ok:["ok","클라우드에 저장됐어요"+(cloud.at?" ("+fmtDate(cloud.at)+")":"")],idle:["","저장 상태를 확인하는 중이에요"],busy:["busy","클라우드에 저장하는 중…"],error:["bad","지금은 이 기기에만 저장돼 있어요. 연결되면 다시 올려요."],auth:["bad","다시 로그인해야 클라우드에 저장돼요."],old:["bad","온라인 서버가 아직 새 버전이 아니라 이 기기에만 저장돼요."]}[cloud.state];
 el.innerHTML='<div class="acct"><div class="pbox"><h2>내 계정</h2><p><b>'+esc(p.cls)+" "+esc(p.name)+"</b>"+(p.id?"<br>아이디 <b>"+esc(p.id)+"</b>":"")+"</p>"
  +(p.master?"<p>선생님용 테스트 계정이에요. 이 기기에만 저장되고 순위에 올라가지 않아요.</p>":p.token?'<div class="syncline '+S[0]+'"><i></i><span>'+S[1]+"</span></div><p>한 판이 끝날 때와 메뉴에 있을 때 자동으로 저장돼요.</p>":p.id?'<div class="syncline bad"><i></i><span>이 기기에만 저장돼 있어요. 로그아웃한 뒤 다시 로그인하면 클라우드에 올라가요.</span></div>':"")
  +'<div class="rowbtns" style="justify-content:flex-start">'+(p.token?'<button class="btn" id="ac-save">지금 저장</button>':"")+'<button class="btn sub" id="ac-out">로그아웃</button></div></div>'
  +(p.master?"":p.token?'<div class="pbox"><h2>비밀번호 바꾸기</h2><div class="field"><label for="cp-old">지금 비밀번호</label><input class="fld" id="cp-old" type="password" autocomplete="current-password" maxlength="30"></div><div class="field"><label for="cp-new">새 비밀번호 (4글자 이상)</label><input class="fld" id="cp-new" type="password" autocomplete="new-password" maxlength="30"></div><div class="couponmsg" id="cp-msg"></div><button class="btn" id="cp-go">바꾸기</button></div>'
   :!p.id?'<div class="pbox"><h2>아이디 만들기</h2><p>아이디를 만들면 다른 기기에서도 이어서 할 수 있어요. 지금까지의 기록은 그대로 가져가요.</p>'+linkForm()+'<button class="btn" id="lk-go">아이디 만들기</button></div>':"")+"</div>";
 el.querySelectorAll("input").forEach(i=>i.onkeydown=e=>e.stopPropagation());
 $("ac-out").onclick=()=>{ click(); if(p.token||p.master)return logout(); dialog("<h3>로그아웃할까요?</h3><p>이 기록은 아직 <b>이 기기에만</b> 있어요. 이 기기에서 다시 이어서 할 수 있어요.</p><div class=\"bdbtns\"><button class=\"btn sub\" id=\"dno\">취소</button><button class=\"btn\" id=\"dyes\">로그아웃</button></div>",()=>{ $("dno").onclick=closeDialog; $("dyes").onclick=()=>{ closeDialog(); logout(); }; }); };
 if($("ac-save"))$("ac-save").onclick=()=>{ click(); cloudSave(false,"retry").then(ok=>{ if(ok)toast("클라우드에 저장했어요"); }); };
 if($("lk-go")&&!document.querySelector("#dlg.on"))$("lk-go").onclick=submitLink;
 if($("cp-go"))$("cp-go").onclick=()=>{ const o=$("cp-old").value, n=$("cp-new").value, m=(t,ok)=>{ const x=$("cp-msg"); if(x){ x.textContent=t; x.className="couponmsg "+(ok?"ok":"err"); } }; if(n.length<4)return m(LOGIN_ERR.shortpass); $("cp-go").disabled=true;
   api({action:"passwd",id:p.id,pass:o,newPass:n}).then(d=>{ if(d&&d.ok){ p.token=d.token; p.passHash=hashPass(n); saveStore(); m("비밀번호를 바꿨어요.",true); $("cp-old").value=$("cp-new").value=""; }else m(LOGIN_ERR[d&&d.error]||LOGIN_ERR.server); }).catch(()=>m("인터넷 연결을 확인해 주세요.")).finally(()=>{ if($("cp-go"))$("cp-go").disabled=false; }); }; }
function initLogin(){
 $("tab-login").onclick=()=>{ linkKey=null; setLoginMode("login"); }; $("tab-register").onclick=()=>{ linkKey=null; setLoginMode("register"); }; $("loginbtn").onclick=submitLogin; $("profilechip").onclick=()=>{ click(); infoSub="save"; goTab("info"); };
 ["in-id","in-pass","in-newpass","in-class","in-name"].forEach(id=>$(id).addEventListener("keydown",e=>{ if(e.key==="Enter")submitLogin(); e.stopPropagation(); })); setLoginMode("login"); }
