/**
 * SD 서바이버 온라인 서버 (구글 시트 + Apps Script)
 *
 * 시트 탭을 자동으로 만들어요.
 *   - 기록 : 학생이 한 판을 끝낼 때마다 한 줄씩 쌓이는 전체 기록 (선생님 확인용)
 *   - 순위 : 학생 한 명당 한 줄, 최고 기록만 남겨 두는 표 (게임 리더보드가 읽는 곳)
 *   - 돌파 : 학생이 어떤 장을 어떤 난이도로 처음 깬 순간 (누가 먼저 깼는지 순위에 쓰여요)
 *   - 반 점수 : 반 대항전 점수. 학생 한 명당 한 주에 한 줄 (월요일에 새로 시작해요)
 *   - 퀴즈 통계 : 문제마다 반별로 몇 번 풀고 몇 번 틀렸는지 (게임의 운영 탭에서 문제 이름과 함께 볼 수 있어요)
 *   - 계정 / 저장 : 아이디 로그인과 게임 진행 기록 (비밀번호 원문은 저장하지 않아요. 두 탭은 손으로 고치지 마세요)
 *   - 쿠폰 / 쿠폰 사용 : 운영 탭에서 만든 쿠폰과, 누가 언제 썼는지
 *   - 공지 / 수업 메시지 / 수업 메시지 보상 : 운영 탭에서 쓴 공지, 수업 시간에만 보이는 메시지, 선물 수령 기록
 *
 * 운영 기능(쿠폰 만들기·공지·메시지)을 쓰려면 비밀번호를 한 번 정해 두세요.
 *   Apps Script 편집기 → 왼쪽 톱니바퀴(프로젝트 설정) → 맨 아래 "스크립트 속성"
 *   → 속성 추가: 이름 ADMIN_PASSWORD, 값 = 운영자 비밀번호 → 저장.
 *   (비밀번호는 이 코드에 적지 않아요. 깃허브에 코드가 공개돼도 안전해요.)
 *
 * 기록은 로그인한 학생 것만 받아요. 반과 이름도 보낸 글자가 아니라 '계정' 탭에 있는 것을 써서, 다른 친구 이름으로 기록을 올릴 수 없어요.
 *
 * 설정 방법은 README의 "온라인 리더보드" 부분을 보세요.
 * 기록을 지우고 싶으면 시트에서 해당 줄을 지우면 돼요. (순위 탭 줄을 지우면 리더보드에서 빠져요)
 */

var RUN_SHEET = '기록';
var BOARD_SHEET = '순위';
var RUN_HEAD = ['시각', '반', '이름', '영웅', '모드', '난이도', '스테이지', '결과', '처치', '골드', '생존 시간', '레벨', '최대 콤보', '보스 처치'];
var BOARD_HEAD = ['반', '이름', '영웅', '최고 스테이지(장)', '최고 스테이지 클리어', '최고 스테이지 난이도',
  '판당 최대 킬', '최대 킬 스테이지(장)', '한 판 최다 골드', '최다 골드 스테이지(장)',
  '무한 최고 생존(초)', '무한 누적 처치', '플레이 횟수', '마지막 플레이',
  '퀴즈 최고 연속 정답', '퀴즈 누적 정답', '퀴즈 한 판 최고', '무한 최고 세운 시각', '무한 도달 무대'];
var CLEAR_SHEET = '돌파';
var CLEAR_HEAD = ['처음 돌파한 시각', '반', '이름', '영웅', '스테이지(장)', '난이도', '걸린 시간(초)', '레벨'];
var HEROES = ['현수', '춘식', '승영'];
var HEROES_OLD = ['한결', '볼트', '루미']; // 예전 이름으로 적힌 줄도 그대로 읽어요
function heroNo_(s) { s = String(s); return Math.max(0, HEROES.indexOf(s), HEROES_OLD.indexOf(s)); }
var DIFFS = ['쉬움', '보통', '어려움', '매우 어려움'];
var CACHE_KEY = 'board-v2';

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'feed') return json_(JSON.stringify(feed_(str_(p.cls), str_(p.name))));
  var cache = CacheService.getScriptCache();
  var hit = cache.get(CACHE_KEY);
  if (hit) return json_(hit);
  var c = readClears_();
  var out = JSON.stringify({ ok: true, updated: new Date().toISOString(), rows: readBoard_(), people: c.people, t0: c.t0, clears: c.clears, week: readWeeks_() });
  try { cache.put(CACHE_KEY, out, 20); } catch (err) { /* too big for cache: skip */ }
  return json_(out);
}

function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return json_(JSON.stringify({ ok: false, error: 'bad json' })); }
  if (data.action) return json_(JSON.stringify(action_(data)));
  // 로그인 표가 맞아야만 기록을 받아요 (needid = 아직 아이디가 없는 학생, auth = 다시 로그인해야 함)
  var who = authed_(data);
  if (!who) return json_(JSON.stringify({ ok: false, error: data.token ? 'auth' : 'needid' }));
  var cls = str_(who.cls), name = str_(who.name);
  if (!cls || !name) return json_(JSON.stringify({ ok: false, error: 'missing name' }));
  if (data.run) data.run = fair_(data.run);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    // 인터넷이 불안하면 같은 판이 두 번 올 수 있어요. 번호가 같으면 한 번만 세요
    var seen = CacheService.getScriptCache(), rid = str_(data.rid), again = rid && seen.get('rid:' + rid);
    if (data.run && !again) {
      appendRun_(ss, cls, name, data); addClear_(cls, name, data); addPoints_(cls, name, data);
      if (data.run.mode === 'quiz') addQuiz_(cls, data.run.ans);
    }
    upsertBoard_(ss, cls, name, data);
    if (rid) seen.put('rid:' + rid, '1', 21600);
    CacheService.getScriptCache().remove(CACHE_KEY);
  } finally {
    lock.releaseLock();
  }
  return json_(JSON.stringify({ ok: true }));
}

/* ---------- helpers ---------- */
function json_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
/* 맨 앞의 = + - @ 는 시트에서 수식이 될 수 있어서 떼요 */
function str_(v) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').trim().replace(/^[=+\-@\s]+/, '').slice(0, 20); }
function num_(v, lo, hi) { v = Math.floor(Number(v)); if (!isFinite(v)) v = lo; return Math.max(lo, Math.min(hi, v)); }
function fmtTime_(s) { s = Math.max(0, Math.floor(s)); var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; }

function sheet_(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    // 반·이름 칸은 글자로 고정 ("5-1" 같은 반 이름이 날짜로 바뀌지 않게)
    var textCols = { '기록': 'B:C', '순위': 'A:B', '쿠폰': 'A:A', '쿠폰 사용': 'B:D', '공지': 'C:D', '수업 메시지': 'C:D', '수업 메시지 보상': 'C:D', '돌파': 'B:C', '계정': 'A:G', '저장': 'A:Z', '반 점수': 'B:C', '퀴즈 통계': 'A:B' };
    sh.getRange(textCols[name] || 'A:B').setNumberFormat('@');
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#dbeafe');
  }
  return sh;
}

function appendRun_(ss, cls, name, data) {
  var r = data.run;
  if (r.mode !== 'story' && r.mode !== 'endless') return; // 퀴즈와 오늘의 임무는 다른 탭에 남겨요
  var mode = r.mode === 'endless' ? '무한' : '스토리';
  var stage = r.mode === 'endless' ? '-' : (num_(r.stage, 0, 11) + 1) + '장';
  var result = r.mode === 'endless' ? fmtTime_(num_(r.time, 0, 36000)) + ' 생존' : (r.cleared ? '클리어' : '실패');
  sheet_(ss, RUN_SHEET, RUN_HEAD).appendRow([
    new Date(), cls, name, HEROES[num_(data.char, 0, 2)], mode, DIFFS[num_(r.diff, 0, 3)], stage, result,
    num_(r.kills, 0, 1e6), num_(r.gold, 0, 1e7), fmtTime_(num_(r.time, 0, 36000)),
    num_(r.level, 1, 999), num_(r.combo, 0, 1e5), num_(r.bossKills, 0, 999)
  ]);
}

/* one row per student; every field only ever goes up, so an old tablet can't lower a record */
function upsertBoard_(ss, cls, name, data) {
  var sh = sheet_(ss, BOARD_SHEET, BOARD_HEAD);
  var b = data.best || {};
  var incoming = {
    char: num_(data.char, 0, 2),
    stage: b.bestStage == null || b.bestStage < 0 ? 0 : num_(b.bestStage, 0, 11) + 1,
    clear: !!b.bestStageClear, diff: num_(b.bestStageDiff, 0, 3),
    kills: num_(b.bestRunKills, 0, 1e6), killsStage: b.bestRunKillsStage >= 0 ? num_(b.bestRunKillsStage, 0, 11) + 1 : 0,
    gold: num_(b.bestRunGold, 0, 1e7), goldStage: b.bestRunGoldStage >= 0 ? num_(b.bestRunGoldStage, 0, 11) + 1 : 0,
    endless: num_(b.endlessBest, 0, 36000), endlessKills: num_(b.endlessKills, 0, 1e7), runs: num_(b.runs, 0, 1e6),
    quizStreak: num_(b.quizStreak, 0, 1e5), quizCorrect: num_(b.quizCorrect, 0, 1e6), quizBest: num_(b.quizBest, 0, 100), endlessDepth: num_(b.endlessDepth, 0, 1000)
  };
  incoming.endlessAt = incoming.endless > 0 ? Date.now() - ago_(data) : 0;
  if (sh.getLastColumn() < BOARD_HEAD.length) sh.getRange(1, 1, 1, BOARD_HEAD.length).setValues([BOARD_HEAD]);
  var values = sh.getDataRange().getValues();
  var rowIdx = -1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim() === cls && String(values[i][1]).trim() === name) { rowIdx = i; break; }
  }
  var cur = rowIdx > 0 ? rowToObj_(values[rowIdx]) : null;
  var m = incoming;
  if (cur) {
    var stageKey = function (o) { return o.stage * 100 + (o.clear ? 10 : 0) + o.diff; };
    var better = stageKey(incoming) >= stageKey(cur) ? incoming : cur;
    m = {
      char: incoming.char,
      stage: better.stage, clear: better.clear, diff: better.diff,
      kills: Math.max(cur.kills, incoming.kills), killsStage: incoming.kills > cur.kills ? incoming.killsStage : cur.killsStage,
      gold: Math.max(cur.gold, incoming.gold), goldStage: incoming.gold > cur.gold ? incoming.goldStage : cur.goldStage,
      endless: Math.max(cur.endless, incoming.endless), endlessKills: Math.max(cur.endlessKills, incoming.endlessKills),
      runs: Math.max(cur.runs, incoming.runs),
      quizStreak: Math.max(cur.quizStreak, incoming.quizStreak), quizCorrect: Math.max(cur.quizCorrect, incoming.quizCorrect), quizBest: Math.max(cur.quizBest, incoming.quizBest),
      endlessDepth: Math.max(cur.endlessDepth, incoming.endlessDepth), endlessAt: incoming.endless > cur.endless ? incoming.endlessAt : cur.endlessAt
    };
  }
  var row = [cls, name, HEROES[m.char], m.stage, m.clear ? 'O' : '', DIFFS[m.diff],
    m.kills, m.killsStage || '', m.gold, m.goldStage || '', m.endless, m.endlessKills, m.runs, new Date(),
    m.quizStreak, m.quizCorrect, m.quizBest, m.endlessAt ? new Date(m.endlessAt) : '', m.endlessDepth];
  if (rowIdx > 0) sh.getRange(rowIdx + 1, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

function rowToObj_(v) {
  return {
    cls: String(v[0]).trim(), name: String(v[1]).trim(),
    char: heroNo_(v[2]),
    stage: Number(v[3]) || 0, clear: String(v[4]).trim() !== '', diff: Math.max(0, DIFFS.indexOf(String(v[5]))),
    kills: Number(v[6]) || 0, killsStage: Number(v[7]) || 0,
    gold: Number(v[8]) || 0, goldStage: Number(v[9]) || 0,
    endless: Number(v[10]) || 0, endlessKills: Number(v[11]) || 0, runs: Number(v[12]) || 0,
    last: v[13] instanceof Date ? v[13].toISOString() : String(v[13] || ''),
    quizStreak: Number(v[14]) || 0, quizCorrect: Number(v[15]) || 0, quizBest: Number(v[16]) || 0,
    endlessAt: v[17] instanceof Date ? v[17].getTime() : 0, endlessDepth: Number(v[18]) || 0
  };
}

/* 인터넷이 끊겨 늦게 올라온 기록은 실제로 깬 시각으로 (최대 7일 전까지) */
function ago_(data) { return data.run ? num_(data.run.ago, 0, 7 * 24 * 3600) * 1000 : 0; }

/* 게임에서 나올 수 없는 기록은 걸러요: 보스는 5분에 나오니까 그보다 빨리 깰 수 없어요 */
function fair_(r) {
  if (r.cleared && !(num_(r.time, 0, 36000) >= 290)) r.cleared = false;
  return r;
}

/* ---------- 반 대항전: 학생 × 주마다 한 줄 ---------- */
var POINT_SHEET = '반 점수';
var POINT_HEAD = ['주 시작(월요일)', '반', '이름', '점수', '퀴즈 정답', '처치', '스테이지 돌파', '오늘의 임무', '마지막 임무 날'];
var WEEK_CAP = 300; // 한 학생이 한 주에 반에 보탤 수 있는 점수 (여럿이 함께해야 이겨요)
var DAY = 86400000, KST = 9 * 3600000;
function dayNo_(ms) { return Math.floor((ms + KST) / DAY); }               // 한국 시각으로 며칠째인지
function weekNo_(ms) { var d = dayNo_(ms); return d - (d + 3) % 7; }         // 그 주 월요일의 날 번호
function dayDate_(n) { return Utilities.formatDate(new Date(n * DAY - KST + DAY / 2), 'Asia/Seoul', 'yyyy-MM-dd'); }
/* "6학년 1반", "6학년1반", "6-1" 을 모두 "6-1"로 */
function clsKey_(c) { var m = /^\D*([1-6])\D+(\d{1,2})/.exec(String(c || '')); return m && Number(m[2]) > 0 ? m[1] + '-' + Number(m[2]) : ''; }
/* 점수 규칙은 게임의 board.js(classPoints)와 같아야 해요 */
function points_(r) {
  if (r.mode === 'quiz') return num_(r.right, 0, 20);
  if (r.mode === 'daily') return 15;
  var k = Math.min(20, Math.floor(num_(r.kills, 0, 1e6) / 50));
  if (r.mode === 'endless') return k + Math.min(30, Math.floor(num_(r.time, 0, 36000) / 60));
  return k + (r.cleared ? 10 + 5 * num_(r.diff, 0, 3) : 0);
}
function weekOf_(v) { return v instanceof Date ? dayNo_(v.getTime()) : dayNo_(Date.parse(String(v) + 'T00:00:00+09:00')); }
function addPoints_(cls, name, data) {
  var r = data.run, at = Date.now() - ago_(data), week = weekNo_(at), today = dayDate_(dayNo_(at)), p = points_(r);
  if (!clsKey_(cls) || !p) return;
  var t = rows_(POINT_SHEET, POINT_HEAD), row = 0, cur = [dayDate_(week), cls, name, 0, 0, 0, 0, 0, ''];
  for (var i = t.v.length - 1; i >= 1; i--)
    if (String(t.v[i][2]).trim() === name && String(t.v[i][1]).trim() === cls && weekOf_(t.v[i][0]) === week) { row = i + 1; cur = t.v[i].slice(0, POINT_HEAD.length); break; }
  if (r.mode === 'daily') {
    var last = cur[8] instanceof Date ? dayDate_(dayNo_(cur[8].getTime())) : String(cur[8]);
    if (last === today) return; // 하루에 한 번
    cur[7] = (Number(cur[7]) || 0) + 1; cur[8] = today;
  } else if (r.mode === 'quiz') cur[4] = (Number(cur[4]) || 0) + num_(r.right, 0, 20);
  else { cur[5] = (Number(cur[5]) || 0) + num_(r.kills, 0, 1e6); if (r.cleared && r.mode === 'story') cur[6] = (Number(cur[6]) || 0) + 1; }
  cur[3] = (Number(cur[3]) || 0) + p;
  if (row) t.sh.getRange(row, 1, 1, cur.length).setValues([cur]); else t.sh.appendRow(cur);
}
/* 이번 주와 지난주: [반, 점수, 참여한 학생 수, 퀴즈 정답, 처치, 돌파, 임무, [[이름, 점수] 3명]] */
function readWeeks_() {
  var now = weekNo_(Date.now()), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(POINT_SHEET), v = sh ? sh.getDataRange().getValues() : [], W = {};
  W[now] = {}; W[now - 7] = {};
  for (var i = 1; i < v.length; i++) {
    var w = weekOf_(v[i][0]), k = clsKey_(v[i][1]);
    if (!W[w] || !k) continue;
    var c = W[w][k] || (W[w][k] = [k, 0, 0, 0, 0, 0, 0, []]), p = Math.min(WEEK_CAP, Number(v[i][3]) || 0);
    c[1] += p; c[2]++;
    for (var j = 0; j < 4; j++) c[3 + j] += Number(v[i][4 + j]) || 0;
    c[7].push([String(v[i][2]).trim(), p]);
  }
  var list = function (o) {
    return Object.keys(o).map(function (k) { o[k][7] = o[k][7].sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3); return o[k]; }).sort(function (a, b) { return b[1] - a[1]; });
  };
  return { now: now, cap: WEEK_CAP, rows: list(W[now]), last: list(W[now - 7]) };
}

/* ---------- 퀴즈 통계: 문제 × 반마다 한 줄 ---------- */
var QUIZ_SHEET = '퀴즈 통계', QUIZ_HEAD = ['문제 번호', '반', '푼 횟수', '틀린 횟수', '마지막으로 푼 때'];
function addQuiz_(cls, ans) {
  cls = clsKey_(cls) || '기타';
  if (!Array.isArray(ans) || !ans.length) return;
  var t = rows_(QUIZ_SHEET, QUIZ_HEAD), at = {}, fresh = [], now = new Date(), touched = false;
  for (var i = 1; i < t.v.length; i++) at[String(t.v[i][0]) + '|' + String(t.v[i][1])] = t.v[i];
  ans.slice(0, 20).forEach(function (a) {
    var id = String((a && a[0]) || ''), wrong = a && a[1] ? 0 : 1, k = id + '|' + cls;
    if (!/^[a-z0-9]{3,8}$/.test(id)) return;
    var r = at[k];
    if (!r) { r = at[k] = [id, cls, 0, 0, now]; fresh.push(r); } else if (fresh.indexOf(r) < 0) touched = true;
    r[2] = (Number(r[2]) || 0) + 1; r[3] = (Number(r[3]) || 0) + wrong; r[4] = now;
  });
  if (touched) t.sh.getRange(2, 3, t.v.length - 1, 3).setValues(t.v.slice(1).map(function (r) { return [r[2], r[3], r[4]]; }));
  if (fresh.length) {
    var need = t.v.length + fresh.length;
    if (t.sh.getMaxRows() < need) t.sh.insertRowsAfter(t.sh.getMaxRows(), need - t.sh.getMaxRows());
    t.sh.getRange(t.v.length + 1, 1, fresh.length, QUIZ_HEAD.length).setValues(fresh);
  }
}
function quizStats_() {
  var v = rows_(QUIZ_SHEET, QUIZ_HEAD).v, out = [];
  for (var i = 1; i < v.length; i++) if (Number(v[i][2]) > 0) out.push([String(v[i][0]), String(v[i][1]), Number(v[i][2]), Number(v[i][3]) || 0]);
  return { ok: true, admin: true, quiz: out };
}

/* ---------- 돌파: 학생 × 장 × 난이도마다 처음 깬 순간 한 줄 ---------- */
function clears_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(CLEAR_SHEET);
  if (sh) return { sh: sh, v: sh.getDataRange().getValues() };
  // 처음 한 번: 지금까지 쌓인 '기록' 탭에서 처음 깬 순간을 찾아 채워요
  sh = sheet_(ss, CLEAR_SHEET, CLEAR_HEAD);
  var runs = ss.getSheetByName(RUN_SHEET), out = [], seen = {};
  if (runs && runs.getLastRow() > 1) {
    var v = runs.getDataRange().getValues(), txt = runs.getRange(1, 11, v.length, 1).getDisplayValues();
    for (var i = 1; i < v.length; i++) {
      var r = v[i], stage = parseInt(r[6], 10), di = DIFFS.indexOf(String(r[5]));
      if (String(r[7]).trim() !== '클리어' || !(stage >= 1 && stage <= 12) || di < 0 || !(r[0] instanceof Date) || !(Number(r[8]) > 0)) continue; // 처치 0 = 잘못 저장된 줄
      var key = [String(r[1]).trim(), String(r[2]).trim(), stage, di].join('|');
      if (seen[key]) continue;
      seen[key] = 1;
      var t = /(\d+):(\d+)/.exec(String(txt[i][0]));
      out.push([r[0], String(r[1]).trim(), String(r[2]).trim(), r[3], stage, r[5], t ? Number(t[1]) * 60 + Number(t[2]) : '', Number(r[11]) || '']);
    }
  }
  if (out.length) sh.getRange(2, 1, out.length, CLEAR_HEAD.length).setValues(out);
  return { sh: sh, v: [CLEAR_HEAD].concat(out) };
}
function addClear_(cls, name, data) {
  var r = data.run;
  if (r.mode !== 'story' || !r.cleared) return;
  var c = clears_(), stage = num_(r.stage, 0, 11) + 1, diff = DIFFS[num_(r.diff, 0, 3)];
  for (var i = 1; i < c.v.length; i++)
    if (Number(c.v[i][4]) === stage && String(c.v[i][5]) === diff && String(c.v[i][1]).trim() === cls && String(c.v[i][2]).trim() === name) return;
  c.sh.appendRow([new Date(Date.now() - ago_(data)), cls, name, HEROES[num_(data.char, 0, 2)], stage, diff, num_(r.time, 0, 36000), num_(r.level, 1, 999)]);
}
/* 짧게 줄인 모양: people [반, 이름, 영웅], clears [사람 번호, 장(0부터), 난이도, t0부터 지난 초, 걸린 초] */
function readClears_() {
  var lock = LockService.getScriptLock(), v;
  if (SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CLEAR_SHEET)) v = clears_().v;
  else { lock.waitLock(20000); try { v = clears_().v; } finally { lock.releaseLock(); } }
  var t0 = 1760000000, people = [], idx = {}, clears = [];
  for (var i = 1; i < v.length; i++) {
    var cls = String(v[i][1]).trim(), name = String(v[i][2]).trim(), d = DIFFS.indexOf(String(v[i][5])), s = Number(v[i][4]);
    if (!cls || !name || d < 0 || !(s >= 1 && s <= 12) || !(v[i][0] instanceof Date)) continue;
    var k = cls + '|' + name;
    if (idx[k] == null) { idx[k] = people.length; people.push([cls, name, 0]); }
    people[idx[k]][2] = heroNo_(v[i][3]);
    clears.push([idx[k], s - 1, d, Math.floor(v[i][0].getTime() / 1000) - t0, Number(v[i][6]) || 0]);
  }
  return { t0: t0, people: people, clears: clears };
}

function readBoard_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BOARD_SHEET);
  if (!sh) return [];
  var values = sh.getDataRange().getValues(), rows = [];
  for (var i = 1; i < values.length; i++) {
    if (!String(values[i][0]).trim() || !String(values[i][1]).trim()) continue;
    rows.push(rowToObj_(values[i]));
  }
  return rows;
}

/* =====================================================================
 * 쿠폰 · 공지 · 수업 메시지 · 운영
 * ===================================================================== */
var COUPON_SHEET = '쿠폰', REDEEM_SHEET = '쿠폰 사용', NOTICE_SHEET = '공지', MSG_SHEET = '수업 메시지', CLAIM_SHEET = '수업 메시지 보상';
var COUPON_HEAD = ['코드', '루비', '최대 사용 횟수(빈칸=무제한)', '사용 횟수', '마감일(빈칸=없음)', '메모', '만든 시각', '사용 중(O/X)', '골드'];
var REDEEM_HEAD = ['시각', '코드', '반', '이름', '루비', '골드'];
var NOTICE_HEAD = ['번호', '시각', '제목', '내용', '표시(O/X)'];
var MSG_HEAD = ['번호', '보낸 시각', '제목', '내용', '루비', '골드', '보이기 시작', '보이기 끝', '표시(O/X)'];
var CLAIM_HEAD = ['시각', '메시지 번호', '반', '이름', '루비', '골드'];
var MAX_RUBY = 10000, MAX_GOLD = 1000000;

/* 기본 쿠폰: 코드 원문 대신 지문(SHA-256)만 적어 둬서, 이 코드를 읽어도 쿠폰을 알 수 없어요.
   코드 원문은 선생님만 가진 쿠폰 목록 파일에 있어요. 한 계정은 같은 쿠폰을 한 번만 쓸 수 있어요. */
var BUILTIN_COUPONS = {
  '169024228a65de9ed8bfd4fc076588f9e5e9eba7085252836cc163f82dc28dd3': 20,
  'e7e87294241df286ec709123b93f2c987bd8a08b924154bb2a55582aa075c203': 20,
  '6062a125a2f3e93ed5653f53c9f66677f7e754a96a0e383e978ca62682872ffa': 20,
  '4788309de62040901eee8e20b645647b4939ae58ac8a61b1f899f6083eb4721d': 40,
  'adf554db0b26da31148364d6895ec62ad4b5ec2384d9a43086ce067964a6258c': 40,
  '97c43fec68f34b1065d6ca9dcb73b9affb6196dca9135c9bc9df9fa9a2038c85': 40,
  '35cc614b45236c319f7ac6d7a903c4a34ed62ee7fe95b0b402b413d7f7c4f149': 60,
  '975af6fc3676a7b03f5b62b8d644b6504159f6168ea0ac732b62110e3f68b1ee': 60,
  '52e787b0b885da42f58cf47076011ed075e99ed849b197bf54f0d04d64046fe3': 100,
  'b324db5fa8747df09e0811175d9af43041ae6128474ed5409e9b9c3be368bd32': 100
};

function action_(d) {
  var a = String(d.action);
  try {
    if (a === 'feed') { var w = who_(d); return feed_(w.cls, w.name); }
    if (a === 'ticker') return ticker_();
    if (a === 'cheer') return cheer_(d);
    if (a === 'redeem') return redeem_(d);
    if (a === 'claim') return claim_(d);
    if (a === 'signup') return signup_(d);
    if (a === 'login') return login_(d);
    if (a === 'check') return check_(d);
    if (a === 'load') return load_(d);
    if (a === 'save') return save_(d);
    if (a === 'passwd') return passwd_(d);
    if (a === 'admin') return admin_(d);
  } catch (err) {
    return { ok: false, error: 'server', detail: String(err) };
  }
  return { ok: false, error: 'unknown action' };
}

function text_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 200); }
/* 쿠폰 코드: 영문은 대문자로, 띄어쓰기·하이픈 등은 무시 (한글 코드도 가능) */
function normCode_(v) { return String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9가-힣]/g, '').slice(0, 24); }
function hashCode_(code) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'sd-survivor-coupon:' + code, Utilities.Charset.UTF_8);
  return raw.map(function (b) { var v = (b + 256) % 256; return (v < 16 ? '0' : '') + v.toString(16); }).join('');
}
/* 쿠폰·메시지용 0~max 정수. (예전에 이름이 num_ 이라 기록용 num_(v, lo, hi)를 덮어써서 처치·골드가 0으로 저장되던 문제가 있었어요) */
function cap_(v, max) { return Math.max(0, Math.min(max, Math.floor(Number(v) || 0))); }
function who_(d) { var w = d.who || {}; return { cls: str_(w.cls), name: str_(w.name) }; }
function rows_(name, head) {
  var sh = sheet_(SpreadsheetApp.getActiveSpreadsheet(), name, head);
  if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]); // 예전 시트에 새 칸 머리글 추가
  return { sh: sh, v: sh.getDataRange().getValues() };
}
function on_(v) { return String(v).trim().toUpperCase() !== 'X'; }
function iso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }
function time_(v) { var t = v instanceof Date ? v.getTime() : new Date(v).getTime(); return isNaN(t) ? 0 : t; }
function nextId_(values) { var m = 0; for (var i = 1; i < values.length; i++) m = Math.max(m, Number(values[i][0]) || 0); return m + 1; }
function msgOf_(r, k) {
  return { id: Number(r[0]) || k, at: iso_(r[1]), title: String(r[2]), body: String(r[3]),
    ruby: cap_(r[4], MAX_RUBY), gold: cap_(r[5], MAX_GOLD), start: time_(r[6]), end: time_(r[7]), on: on_(r[8]) };
}
function live_(m, now) { return m.on && m.start <= now && now < m.end; }

/* =====================================================================
 * 계정: 아이디 + 비밀번호 로그인, 진행 기록 저장
 *   비밀번호는 소금(salt)을 섞어 여러 번 돌린 SHA-256 지문만 남겨요. 원문은 어디에도 없어요.
 * ===================================================================== */
var ACC_SHEET = '계정', SAVE_SHEET = '저장';
var ACC_HEAD = ['아이디', '반', '이름', '비밀번호 지문', '소금', '로그인 표', '저장 요약', '저장 번호', '저장 시각', '만든 시각', '마지막 로그인', '저장 표시'];
var SAVE_HEAD = ['아이디', '저장 내용 (고치지 마세요)'];
var CELL = 45000, MAX_SAVE = 600000, KEEP_LOGINS = 5;

function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { var v = (b + 256) % 256; return (v < 16 ? '0' : '') + v.toString(16); }).join('');
}
function passHash_(pass, salt) { var h = salt + ':' + pass; for (var i = 0; i < 120; i++) h = sha_(salt + h); return h; }
function normId_(v) { return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ''); }
function goodId_(id) { return /^[a-z0-9가-힣_]{2,16}$/.test(id) && id !== '마스터'; }
function accSheet_() { return sheet_(SpreadsheetApp.getActiveSpreadsheet(), ACC_SHEET, ACC_HEAD); }
/* 한 열에서 정확히 같은 값을 가진 줄 번호 (없으면 0) */
function findRow_(sh, value) {
  if (sh.getLastRow() < 2) return 0;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === value) return i + 2;
  return 0;
}
function account_(id) {
  var sh = accSheet_(), row = id ? findRow_(sh, id) : 0;
  if (!row) return null;
  var v = sh.getRange(row, 1, 1, ACC_HEAD.length).getValues()[0];
  return { sh: sh, row: row, id: id, cls: String(v[1]), name: String(v[2]), hash: String(v[3]), salt: String(v[4]), tokens: String(v[5] || '').split(',').filter(Boolean),
    sum: v[6], rev: Number(v[7]) || 0, at: time_(v[8]), nonce: String(v[11] || '') };
}
function sum_(v) { try { return typeof v === 'string' && v ? JSON.parse(v) : null; } catch (e) { return null; } }
function sumText_(s) { s = s || {}; return JSON.stringify({ n: cap_(s.n, 12), gold: cap_(s.gold, 1e9), ruby: cap_(s.ruby, 1e9), items: cap_(s.items, 1000), runs: cap_(s.runs, 1e6) }); }
function token_(a) { // 새 로그인 표를 만들고 최근 몇 개만 남겨요 (학교 태블릿과 집 컴퓨터에서 함께 쓸 수 있게)
  var t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  a.tokens = a.tokens.concat([sha_(t).slice(0, 32)]).slice(-KEEP_LOGINS);
  return t;
}
function authed_(d) {
  var a = account_(normId_(d.id));
  return a && d.token && a.tokens.indexOf(sha_(String(d.token)).slice(0, 32)) >= 0 ? a : null;
}
function writeSave_(id, text) {
  var sh = sheet_(SpreadsheetApp.getActiveSpreadsheet(), SAVE_SHEET, SAVE_HEAD), row = findRow_(sh, id), parts = [id];
  for (var i = 0; i < text.length; i += CELL) parts.push(text.slice(i, i + CELL));
  if (!row) row = sh.getLastRow() + 1;
  var width = Math.max(parts.length, sh.getLastColumn());
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  if (sh.getMaxRows() < row) sh.insertRowsAfter(sh.getMaxRows(), row - sh.getMaxRows());
  while (parts.length < width) parts.push('');
  sh.getRange(row, 1, 1, width).setNumberFormat('@').setValues([parts]);
}
function readSave_(id) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SAVE_SHEET), row = sh ? findRow_(sh, id) : 0;
  return row ? sh.getRange(row, 2, 1, Math.max(1, sh.getLastColumn() - 1)).getValues()[0].join('') : '';
}
function goodSave_(s) { s = String(s || ''); if (!s || s.length > MAX_SAVE) return false; try { var o = JSON.parse(s); return !!(o && o.meta); } catch (e) { return false; } }

function signup_(d) {
  var id = normId_(d.id), pass = String(d.pass || ''), cls = str_(d.cls), name = str_(d.name);
  if (!goodId_(id)) return { ok: false, error: 'badid' };
  if (pass.length < 4 || pass.length > 60) return { ok: false, error: 'shortpass' };
  if (!cls || !name || cls === '선생님' || !goodSave_(d.save)) return { ok: false, error: 'server' };
  var salt = Utilities.getUuid(), hash = passHash_(pass, salt), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = accSheet_(), v = sh.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) {
      if (String(v[i][0]) === id) return { ok: false, error: 'idtaken' };
      if (String(v[i][1]).trim() === cls && String(v[i][2]).trim() === name) return { ok: false, error: 'nametaken' };
    }
    var a = { tokens: [] }, t = token_(a), now = new Date();
    writeSave_(id, String(d.save));
    sh.appendRow([id, cls, name, hash, salt, a.tokens.join(','), sumText_(d.sum), 1, now, now, now, str_(d.nonce)]);
    return { ok: true, token: t, rev: 1 };
  } finally { lock.releaseLock(); }
}
/* 비밀번호를 8번 틀리면 5분 동안 막아요 */
function checkPass_(a, id, pass) {
  var cache = CacheService.getScriptCache(), key = 'try:' + id, n = Number(cache.get(key)) || 0;
  if (n >= 8) return 'locked';
  if (passHash_(String(pass || ''), a.salt) !== a.hash) { cache.put(key, String(n + 1), 300); return 'badpass'; }
  cache.remove(key);
  return '';
}
function login_(d) {
  var id = normId_(d.id), a = account_(id);
  if (!a) return { ok: false, error: 'noid' };
  var err = checkPass_(a, id, d.pass);
  if (err) return { ok: false, error: err };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    a = account_(id);
    if (!a) return { ok: false, error: 'noid' };
    var t = token_(a);
    a.sh.getRange(a.row, 6).setValue(a.tokens.join(','));
    a.sh.getRange(a.row, 11).setValue(new Date());
    return { ok: true, cls: a.cls, name: a.name, token: t, rev: a.rev, nonce: a.nonce, at: a.at, sum: sum_(a.sum), save: readSave_(id) };
  } finally { lock.releaseLock(); }
}
function check_(d) {
  var a = authed_(d);
  return a ? { ok: true, rev: a.rev, nonce: a.nonce, at: a.at, sum: sum_(a.sum) } : { ok: false, error: 'auth' };
}
function load_(d) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var a = authed_(d);
    return a ? { ok: true, rev: a.rev, save: readSave_(a.id) } : { ok: false, error: 'auth' };
  } finally { lock.releaseLock(); }
}
/* 이 기기가 가장 새 기록을 본 뒤에만 덮어써요. 아니면 conflict 로 알려서 학생이 고르게 해요 */
function save_(d) {
  if (!goodSave_(d.save)) return { ok: false, error: 'badsave' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var a = authed_(d);
    if (!a) return { ok: false, error: 'auth' };
    if (cap_(d.rev, 1e9) !== a.rev) return { ok: false, error: 'conflict', rev: a.rev, nonce: a.nonce, at: a.at, sum: sum_(a.sum) };
    writeSave_(a.id, String(d.save));
    a.sh.getRange(a.row, 7, 1, 3).setValues([[sumText_(d.sum), a.rev + 1, new Date()]]);
    a.sh.getRange(a.row, 12).setValue(str_(d.nonce));
    return { ok: true, rev: a.rev + 1 };
  } finally { lock.releaseLock(); }
}
function setPass_(a, pass) {
  var salt = Utilities.getUuid();
  a.sh.getRange(a.row, 4, 1, 3).setValues([[passHash_(pass, salt), salt, a.tokens.join(',')]]);
}
function passwd_(d) {
  var id = normId_(d.id), np = String(d.newPass || ''), a = account_(id);
  if (!a) return { ok: false, error: 'noid' };
  if (np.length < 4 || np.length > 60) return { ok: false, error: 'shortpass' };
  var err = checkPass_(a, id, d.pass);
  if (err) return { ok: false, error: err };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    a = account_(id); a.tokens = []; // 다른 기기는 새 비밀번호로 다시 로그인
    var t = token_(a); setPass_(a, np);
    return { ok: true, token: t };
  } finally { lock.releaseLock(); }
}
function accounts_() {
  var v = accSheet_().getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) if (String(v[i][0])) out.push({ id: String(v[i][0]), cls: String(v[i][1]), name: String(v[i][2]), login: iso_(v[i][10]), saved: iso_(v[i][8]) });
  return out;
}

/* 학생 화면: 공지 + 지금 보이는 수업 메시지 */
function feed_(cls, name) {
  var now = Date.now();
  var n = rows_(NOTICE_SHEET, NOTICE_HEAD).v, notices = [];
  for (var i = n.length - 1; i >= 1 && notices.length < 20; i--) {
    if (!on_(n[i][4]) || !String(n[i][2]).trim()) continue;
    notices.push({ id: Number(n[i][0]) || i, at: iso_(n[i][1]), title: String(n[i][2]), body: String(n[i][3]) });
  }
  var claimed = {};
  if (cls && name) {
    var c = rows_(CLAIM_SHEET, CLAIM_HEAD).v;
    for (var j = 1; j < c.length; j++) if (String(c[j][2]).trim() === cls && String(c[j][3]).trim() === name) claimed[String(c[j][1])] = true;
  }
  var m = rows_(MSG_SHEET, MSG_HEAD).v, messages = [];
  for (var k = m.length - 1; k >= 1 && messages.length < 20; k--) {
    var msg = msgOf_(m[k], k);
    if (!live_(msg, now) || !msg.title) continue;
    messages.push({ id: msg.id, at: msg.at, title: msg.title, body: msg.body, ruby: msg.ruby, gold: msg.gold,
      ends: new Date(msg.end).toISOString(), claimed: !!claimed[String(msg.id)] });
  }
  return { ok: true, feed: true, now: new Date(now).toISOString(), notices: notices, messages: messages };
}

/* 전광판: 누가 뽑기로 고대 장비를 얻었는지 접속한 모두에게 잠깐 보여 줘요. 시트에는 적지 않고 10분 뒤 사라져요 */
var CHEER_KEY = 'cheers';
function cheers_(now) {
  var l; try { l = JSON.parse(CacheService.getScriptCache().get(CHEER_KEY) || '[]'); } catch (e) { l = []; }
  return l.filter(function (x) { return now - x.t < 600000; });
}
function ticker_() { var now = Date.now(); return { ok: true, ticker: true, now: new Date(now).toISOString(), list: cheers_(now) }; }
function cheer_(d) {
  var a = authed_(d);
  if (!a) return { ok: false, error: d.token ? 'auth' : 'needid' };
  var cache = CacheService.getScriptCache(), mine = 'cheer:' + a.id, n = Number(cache.get(mine)) || 0;
  if (n >= 6) return { ok: true, quiet: true }; // 한 학생이 한 시간에 6번까지만 (장난 막기)
  var item = String(d.item || ''), k = String(d.k || '');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var now = Date.now(), l = cheers_(now);
    l.push({ t: now, c: str_(a.cls), n: str_(a.name), i: /^[a-zA-Z]{2,14}$/.test(item) ? item : '', k: /^[a-z0-9]{4,12}$/.test(k) ? k : String(now) });
    cache.put(CHEER_KEY, JSON.stringify(l.slice(-12)), 600);
    cache.put(mine, String(n + 1), 3600);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* 쿠폰 사용: 계정(반+이름)마다 같은 쿠폰은 한 번만 */
function redeem_(d) {
  var u = who_(d), code = normCode_(d.code);
  if (!u.cls || !u.name) return { ok: false, error: 'login' };
  if (code.length < 2) return { ok: false, error: 'invalid' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cs = rows_(COUPON_SHEET, COUPON_HEAD), row = -1, ruby = 0, gold = 0;
    for (var i = 1; i < cs.v.length; i++) if (normCode_(cs.v[i][0]) === code) { row = i; break; }
    if (row > 0) {
      var r = cs.v[row];
      if (!on_(r[7])) return { ok: false, error: 'invalid' };
      if (r[4] instanceof Date && new Date() > endOfDay_(r[4])) return { ok: false, error: 'expired' };
      var max = Number(r[2]) || 0, used = Number(r[3]) || 0;
      if (max > 0 && used >= max) return { ok: false, error: 'soldout' };
      ruby = cap_(r[1], MAX_RUBY); gold = cap_(r[8], MAX_GOLD);
    } else {
      ruby = BUILTIN_COUPONS[hashCode_(code)] || 0;
    }
    if (!ruby && !gold) return { ok: false, error: 'invalid' };
    var rd = rows_(REDEEM_SHEET, REDEEM_HEAD);
    for (var j = 1; j < rd.v.length; j++)
      if (normCode_(rd.v[j][1]) === code && String(rd.v[j][2]).trim() === u.cls && String(rd.v[j][3]).trim() === u.name) return { ok: false, error: 'used' };
    rd.sh.appendRow([new Date(), code, u.cls, u.name, ruby, gold]);
    if (row > 0) cs.sh.getRange(row + 1, 4).setValue((Number(cs.v[row][3]) || 0) + 1);
    return { ok: true, ruby: ruby, gold: gold };
  } finally { lock.releaseLock(); }
}
function endOfDay_(dt) { var e = new Date(dt); e.setHours(23, 59, 59, 999); return e; }

/* 수업 메시지에 붙은 선물 받기: 보이는 시간 안에서만, 계정마다 한 번 */
function claim_(d) {
  var u = who_(d), id = String(Math.floor(Number(d.id) || 0));
  if (!u.cls || !u.name) return { ok: false, error: 'login' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var m = rows_(MSG_SHEET, MSG_HEAD).v, msg = null;
    for (var i = 1; i < m.length; i++) { var x = msgOf_(m[i], i); if (String(x.id) === id) { msg = x; break; } }
    if (!msg || !msg.on) return { ok: false, error: 'gone' };
    if (!live_(msg, Date.now())) return { ok: false, error: 'ended' };
    if (!msg.ruby && !msg.gold) return { ok: false, error: 'noreward' };
    var c = rows_(CLAIM_SHEET, CLAIM_HEAD);
    for (var j = 1; j < c.v.length; j++)
      if (String(c.v[j][1]) === id && String(c.v[j][2]).trim() === u.cls && String(c.v[j][3]).trim() === u.name) return { ok: false, error: 'used' };
    c.sh.appendRow([new Date(), Number(id), u.cls, u.name, msg.ruby, msg.gold]);
    return { ok: true, ruby: msg.ruby, gold: msg.gold };
  } finally { lock.releaseLock(); }
}

/* 운영 탭: 비밀번호는 스크립트 속성 ADMIN_PASSWORD 와 비교해요 */
function admin_(d) {
  var want = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!want) return { ok: false, error: 'nopass' };
  if (String(d.pass || '') !== want) { Utilities.sleep(800); return { ok: false, error: 'badpass' }; }
  var op = String(d.op || 'list');
  if (op === 'quizStats') return quizStats_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (op === 'addCoupon') {
      var code = normCode_(d.code), ruby = cap_(d.ruby, MAX_RUBY), gold = cap_(d.gold, MAX_GOLD);
      if (code.length < 2) return { ok: false, error: '쿠폰 코드는 영문·숫자·한글 2글자 이상이어야 해요.' };
      if (!ruby && !gold) return { ok: false, error: '루비나 골드 중 하나는 1 이상이어야 해요.' };
      if (BUILTIN_COUPONS[hashCode_(code)]) return { ok: false, error: '기본 쿠폰과 같은 코드예요. 다른 코드를 쓰세요.' };
      var cs = rows_(COUPON_SHEET, COUPON_HEAD);
      for (var i = 1; i < cs.v.length; i++) if (normCode_(cs.v[i][0]) === code) return { ok: false, error: '이미 있는 쿠폰 코드예요.' };
      var exp = d.expires ? new Date(String(d.expires) + 'T00:00:00') : '';
      cs.sh.appendRow([code, ruby || '', Math.max(0, Math.floor(Number(d.max) || 0)) || '', 0, exp && !isNaN(exp) ? exp : '', text_(d.memo, 60), new Date(), 'O', gold || '']);
    } else if (op === 'setCoupon') {
      var cs2 = rows_(COUPON_SHEET, COUPON_HEAD), c2 = normCode_(d.code);
      for (var k = 1; k < cs2.v.length; k++) if (normCode_(cs2.v[k][0]) === c2) cs2.sh.getRange(k + 1, 8).setValue(d.active ? 'O' : 'X');
    } else if (op === 'addNotice') {
      var title = text_(d.title, 60), body = text_(d.body, 1000);
      if (!title) return { ok: false, error: '제목을 써 주세요.' };
      var ns = rows_(NOTICE_SHEET, NOTICE_HEAD);
      ns.sh.appendRow([nextId_(ns.v), new Date(), title, body, 'O']);
    } else if (op === 'delNotice') {
      hide_(NOTICE_SHEET, NOTICE_HEAD, d.id, 5);
    } else if (op === 'addMessage') {
      var mt = text_(d.title, 60), mb = text_(d.body, 1000), now = new Date(), end = new Date(String(d.endsAt || ''));
      if (!mt) return { ok: false, error: '제목을 써 주세요.' };
      if (isNaN(end) || end <= now) return { ok: false, error: '보이는 시간이 이미 지났어요. 다시 골라 주세요.' };
      if (end - now > 7 * 24 * 3600 * 1000) return { ok: false, error: '메시지는 최대 7일까지 보이게 할 수 있어요.' };
      var ms = rows_(MSG_SHEET, MSG_HEAD);
      ms.sh.appendRow([nextId_(ms.v), now, mt, mb, cap_(d.ruby, MAX_RUBY) || '', cap_(d.gold, MAX_GOLD) || '', now, end, 'O']);
    } else if (op === 'endMessage') {
      var es = rows_(MSG_SHEET, MSG_HEAD), want2 = String(Math.floor(Number(d.id) || 0)), stop = new Date();
      for (var e = 1; e < es.v.length; e++) if (String(Number(es.v[e][0]) || e) === want2 && time_(es.v[e][7]) > stop.getTime()) es.sh.getRange(e + 1, 8).setValue(stop);
    } else if (op === 'delMessage') {
      hide_(MSG_SHEET, MSG_HEAD, d.id, 9);
    } else if (op === 'setPass') { // 비밀번호를 잊은 학생에게 새 비밀번호
      var sa = account_(normId_(d.id)), sp = String(d.newPass || '');
      if (!sa) return { ok: false, error: '없는 아이디예요.' };
      if (sp.length < 4 || sp.length > 60) return { ok: false, error: '새 비밀번호는 4글자 이상이어야 해요.' };
      sa.tokens = []; setPass_(sa, sp); CacheService.getScriptCache().remove('try:' + sa.id);
    } else if (op === 'delAccount') {
      var da = account_(normId_(d.id));
      if (!da) return { ok: false, error: '없는 아이디예요.' };
      var ssh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SAVE_SHEET), srow = ssh ? findRow_(ssh, da.id) : 0;
      if (srow) ssh.deleteRow(srow);
      da.sh.deleteRow(da.row);
    } else if (op !== 'list') {
      return { ok: false, error: 'unknown op' };
    }
    return adminList_();
  } finally { lock.releaseLock(); }
}
function hide_(name, head, id, col) {
  var t = rows_(name, head), want = String(Math.floor(Number(id) || 0));
  for (var i = 1; i < t.v.length; i++) if (String(Number(t.v[i][0]) || i) === want) t.sh.getRange(i + 1, col).setValue('X');
}
function adminList_() {
  var cs = rows_(COUPON_SHEET, COUPON_HEAD).v, coupons = [];
  for (var i = cs.length - 1; i >= 1; i--) if (String(cs[i][0]).trim())
    coupons.push({ code: String(cs[i][0]), ruby: cap_(cs[i][1], MAX_RUBY), gold: cap_(cs[i][8], MAX_GOLD), max: Number(cs[i][2]) || 0, used: Number(cs[i][3]) || 0,
      expires: iso_(cs[i][4]), memo: String(cs[i][5]), active: on_(cs[i][7]) });
  var rd = rows_(REDEEM_SHEET, REDEEM_HEAD).v, recent = [];
  for (var r = rd.length - 1; r >= 1 && recent.length < 30; r--)
    recent.push({ at: iso_(rd[r][0]), code: String(rd[r][1]), cls: String(rd[r][2]), name: String(rd[r][3]), ruby: cap_(rd[r][4], MAX_RUBY), gold: cap_(rd[r][5], MAX_GOLD) });
  var ns = rows_(NOTICE_SHEET, NOTICE_HEAD).v, notices = [];
  for (var n = ns.length - 1; n >= 1; n--) if (on_(ns[n][4]) && String(ns[n][2]).trim())
    notices.push({ id: Number(ns[n][0]) || n, at: iso_(ns[n][1]), title: String(ns[n][2]), body: String(ns[n][3]) });
  var ms = rows_(MSG_SHEET, MSG_HEAD).v, messages = [], cl = rows_(CLAIM_SHEET, CLAIM_HEAD).v, claims = {};
  for (var c = 1; c < cl.length; c++) { var key = String(cl[c][1]); claims[key] = (claims[key] || 0) + 1; }
  for (var m = ms.length - 1; m >= 1 && messages.length < 40; m--) {
    var x = msgOf_(ms[m], m);
    if (!x.on || !x.title) continue;
    messages.push({ id: x.id, at: x.at, title: x.title, body: x.body, ruby: x.ruby, gold: x.gold,
      ends: new Date(x.end).toISOString(), claims: claims[String(x.id)] || 0 });
  }
  return { ok: true, admin: true, now: new Date().toISOString(), coupons: coupons, recent: recent, notices: notices, messages: messages, accounts: accounts_() };
}

/**
 * 한 번만 실행하는 복구 함수 (2026-12-19 ~ 12-21 사이 잘못 저장된 기록 정리)
 * Apps Script 편집기 위쪽에서 함수 목록을 fixBrokenRecords 로 고르고 ▶ 실행을 누르세요.
 *  1) '순위' 탭의 학생 줄을 지워요. 학생이 다음에 게임을 켜면 기기에 남아 있는 진짜 최고 기록으로 다시 채워져요.
 *  2) '기록' 탭에서 2026-12-19 이후 처치 0 · 생존 0:00 · 레벨 1 로 잘못 남은 줄을 지워요.
 */
function fixBrokenRecords() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var board = ss.getSheetByName(BOARD_SHEET);
  var cleared = 0, removed = 0;
  if (board && board.getLastRow() > 1) { cleared = board.getLastRow() - 1; board.deleteRows(2, cleared); }
  var runs = ss.getSheetByName(RUN_SHEET);
  if (runs && runs.getLastRow() > 1) {
    var v = runs.getDataRange().getValues(), since = new Date(2026, 11, 19).getTime();
    for (var i = v.length - 1; i >= 1; i--) {
      var t = v[i][0] instanceof Date ? v[i][0].getTime() : 0;
      if (t >= since && Number(v[i][8]) === 0 && Number(v[i][9]) === 0 && String(v[i][10]).replace(/^0/, '') === '0:00' && Number(v[i][11]) <= 1) {
        runs.deleteRow(i + 1); removed++;
      }
    }
  }
  CacheService.getScriptCache().remove(CACHE_KEY);
  Logger.log('순위 줄 ' + cleared + '개 비움, 잘못된 기록 줄 ' + removed + '개 삭제');
}
