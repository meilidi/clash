/* 抽自 your98k《多邻国解锁会员》Stash 覆写 v2.8.0 的 duolingo-timer 脚本,移植到 Surge 风格模块用,正文未改。 */
/**
 * Duolingo 限时挑战时长改写(Stash 原生版,署名 your98k)
 * 上游:TAKAGIVEGETA/MyScripts · lingoDuo/lingoDuo-time-modifier.js
 */
(function () {
  var cfg = { on: false, mins: 60, bad: false };
  try {
    var raw = (typeof $argument === 'undefined' || $argument === null) ? '' : String($argument);
    if (raw) {
      var a = JSON.parse(raw) || {};
      cfg.on = (a.timer_switch === true || a.timer_switch === 'true' || a.timer_switch === 1);
      if (Object.prototype.hasOwnProperty.call(a, 'timer_mins')) {
        var n = parseInt(a.timer_mins, 10);
        if (!isNaN(n) && n > 0) cfg.mins = n;
        else cfg.bad = true;  // 显式填了非法值:放行,不拿默认值悄悄替用户改时长
      }
    }
  } catch (e) { /* 参数整串坏了走默认 */ }
  if (!cfg.on || cfg.bad) { $done({}); return; }

  var DBG = false;
  try {
    var rawD = (typeof $argument === 'undefined' || $argument === null) ? '' : String($argument);
    if (rawD) { var ad = JSON.parse(rawD) || {}; DBG = (ad.debug === true || ad.debug === 'true' || ad.debug === 1); }
  } catch (e) {}
  function log(m) { try { if (DBG) console.log('[duolingo] ' + m); } catch (e) {} }

  var body = ($response && typeof $response.body === 'string') ? $response.body : '';
  if (!body) { $done({}); return; }
  var root;
  try { root = JSON.parse(body); } catch (e) { $done({}); return; }
  if (!root || typeof root !== 'object') { $done({}); return; }

  var seconds = cfg.mins * 60;
  if (!(seconds > 0)) { $done({}); return; }

  var list = root.liveOpsChallenges;
  if (Object.prototype.toString.call(list) !== '[object Array]' || !list.length) { $done({}); return; }

  var touched = false;
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (!c || typeof c !== 'object') continue;
    if (c.initialTime) { c.initialTime = seconds; touched = true; }
    if (Object.prototype.toString.call(c.initialLevelTimes) === '[object Array]') {
      c.initialLevelTimes = c.initialLevelTimes.map(function () { return seconds; });
      touched = true;
    }
    if (Object.prototype.toString.call(c.initialSessionTimes) === '[object Array]') {
      c.initialSessionTimes = c.initialSessionTimes.map(function () { return seconds; });
      touched = true;
    }
  }
  if (!touched) { $done({}); return; }

  var out = JSON.stringify(root);
  if (out === body) { log('no-change'); $done({}); return; }
  log('ok timer ' + cfg.mins + 'min ' + body.length + '->' + out.length);
  var DROP = {
    'content-length': 1, 'content-encoding': 1, 'transfer-encoding': 1,
    'connection': 1, 'keep-alive': 1, etag: 1, digest: 1, 'content-md5': 1
  };
  var src = ($response && $response.headers) || {};
  var hdr = {};
  for (var h in src) {
    if (!Object.prototype.hasOwnProperty.call(src, h)) continue;
    if (DROP[String(h).toLowerCase()]) continue;
    hdr[h] = src[h];
  }
  $done({ body: out, headers: hdr });
})();
