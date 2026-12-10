/**
 * SD 서바이버 온라인 리더보드 (구글 시트 + Apps Script)
 *
 * 시트 탭 2개를 자동으로 만들어요.
 *   - 기록 : 학생이 한 판을 끝낼 때마다 한 줄씩 쌓이는 전체 기록 (선생님 확인용)
 *   - 순위 : 학생 한 명당 한 줄, 최고 기록만 남겨 두는 표 (게임 리더보드가 읽는 곳)
 *
 * 설정 방법은 README의 "온라인 리더보드" 부분을 보세요.
 * 기록을 지우고 싶으면 시트에서 해당 줄을 지우면 돼요. (순위 탭 줄을 지우면 리더보드에서 빠져요)
 */

var RUN_SHEET = '기록';
var BOARD_SHEET = '순위';
var RUN_HEAD = ['시각', '반', '이름', '영웅', '모드', '난이도', '스테이지', '결과', '처치', '골드', '생존 시간', '레벨', '최대 콤보', '보스 처치'];
var BOARD_HEAD = ['반', '이름', '영웅', '최고 스테이지(장)', '최고 스테이지 클리어', '최고 스테이지 난이도',
  '판당 최대 킬', '최대 킬 스테이지(장)', '한 판 최다 골드', '최다 골드 스테이지(장)',
  '무한 최고 생존(초)', '무한 누적 처치', '플레이 횟수', '마지막 플레이'];
var HEROES = ['한결', '볼트', '루미'];
var DIFFS = ['쉬움', '보통', '어려움', '매우 어려움'];
var CACHE_KEY = 'board-v1';

function doGet(e) {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(CACHE_KEY);
  if (hit) return json_(hit);
  var out = JSON.stringify({ ok: true, updated: new Date().toISOString(), rows: readBoard_() });
  try { cache.put(CACHE_KEY, out, 20); } catch (err) { /* too big for cache: skip */ }
  return json_(out);
}

function doPost(e) {
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return json_(JSON.stringify({ ok: false, error: 'bad json' })); }
  var cls = str_(data.cls), name = str_(data.name);
  if (!cls || !name) return json_(JSON.stringify({ ok: false, error: 'missing name' }));
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (data.run) appendRun_(ss, cls, name, data);
    upsertBoard_(ss, cls, name, data);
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
function str_(v) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').trim().slice(0, 20); }
function num_(v, lo, hi) { v = Math.floor(Number(v)); if (!isFinite(v)) v = lo; return Math.max(lo, Math.min(hi, v)); }
function fmtTime_(s) { s = Math.max(0, Math.floor(s)); var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; }

function sheet_(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    // 반·이름 칸은 글자로 고정 ("5-1" 같은 반 이름이 날짜로 바뀌지 않게)
    sh.getRange(name === RUN_SHEET ? 'B:C' : 'A:B').setNumberFormat('@');
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#dbeafe');
  }
  return sh;
}

function appendRun_(ss, cls, name, data) {
  var r = data.run;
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
    endless: num_(b.endlessBest, 0, 36000), endlessKills: num_(b.endlessKills, 0, 1e7), runs: num_(b.runs, 0, 1e6)
  };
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
      runs: Math.max(cur.runs, incoming.runs)
    };
  }
  var row = [cls, name, HEROES[m.char], m.stage, m.clear ? 'O' : '', DIFFS[m.diff],
    m.kills, m.killsStage || '', m.gold, m.goldStage || '', m.endless, m.endlessKills, m.runs, new Date()];
  if (rowIdx > 0) sh.getRange(rowIdx + 1, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

function rowToObj_(v) {
  return {
    cls: String(v[0]).trim(), name: String(v[1]).trim(),
    char: Math.max(0, HEROES.indexOf(String(v[2]))),
    stage: Number(v[3]) || 0, clear: String(v[4]).trim() !== '', diff: Math.max(0, DIFFS.indexOf(String(v[5]))),
    kills: Number(v[6]) || 0, killsStage: Number(v[7]) || 0,
    gold: Number(v[8]) || 0, goldStage: Number(v[9]) || 0,
    endless: Number(v[10]) || 0, endlessKills: Number(v[11]) || 0, runs: Number(v[12]) || 0,
    last: v[13] instanceof Date ? v[13].toISOString() : String(v[13] || '')
  };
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
