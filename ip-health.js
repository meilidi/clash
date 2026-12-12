// IP 风险状态 · Clash 版 v2 (移植自 Egern 中/大组件 kaifangshijie/Egern2 + Egern)
// 数据源: IPPure my.ippure.com/v1/info (出口IP/地区/ASN/原生机房/fraudScore)
// 风险: IP2Location is_proxy / HProxy is_datacenter / ipregistry security / Net.Coffee trust_score
// AI: 各服务 cdn-cgi/trace 的 loc 对照封锁名单; Gemini 用 ipinfo 国家推断; Muse 探 meta.ai
// 流媒体: favicon 可达性 + 出口国家对照白/黑名单
// 结果以通知形式弹出。请求走 Clash 分流规则。

function raw(url, timeout, headers) {
  return new Promise((resolve) => {
    $httpClient.get({ url, timeout: timeout || 6000, headers: headers || {} }, (err, resp, data) => {
      if (err) return resolve(null);
      resolve({ status: resp ? resp.status : 0, body: data || '' });
    });
  });
}
async function getJson(url, timeout) {
  const r = await raw(url, timeout);
  if (!r || !r.body) return null;
  try { return JSON.parse(r.body); } catch (e) { return null; }
}
function parseTrace(text) {
  const o = {};
  String(text || '').split('\n').forEach((l) => {
    const i = l.indexOf('=');
    if (i > 0) o[l.slice(0, i)] = l.slice(i + 1);
  });
  return o.ip ? o : null;
}
async function traceOne(url) {
  const r = await raw(url, 4000);
  if (!r || r.status < 200 || r.status >= 400) return null;
  return parseTrace(r.body);
}
function mask(ip) {
  if (!ip) return '—';
  if (ip.includes(':')) {
    const p = ip.split(':').filter(Boolean);
    return p.length > 1 ? p[0] + '::' + p[p.length - 1] : ip;
  }
  const p = ip.split('.');
  return p.length === 4 ? p[0] + '.***.***.' + p[3] : ip;
}

const TYPE_LABEL = { hosting: '机房/云', residential: '家宽', mobile: '移动', corporate: '企业', unknown: '未知类型' };
const AI_SERVICES = [
  { short: 'GPT', url: 'https://chatgpt.com/cdn-cgi/trace', provider: 'openai' },
  { short: 'OpenAI', url: 'https://api.openai.com/cdn-cgi/trace', provider: 'openai' },
  { short: 'Claude', url: 'https://claude.ai/cdn-cgi/trace', provider: 'anthropic' },
  { short: 'Anthropic', url: 'https://api.anthropic.com/cdn-cgi/trace', provider: 'anthropic' },
  { short: 'Grok', url: 'https://grok.com/cdn-cgi/trace', provider: 'xai' },
  { short: 'Pplx', url: 'https://www.perplexity.ai/cdn-cgi/trace', provider: 'perplexity' },
  { short: 'Poe', url: 'https://poe.com/cdn-cgi/trace', provider: 'poe' },
];
const AI_BLOCKED = {
  openai: ['CN', 'HK', 'MO', 'RU', 'BY', 'IR', 'KP', 'SY', 'CU'],
  anthropic: ['CN', 'HK', 'MO', 'RU', 'BY', 'IR', 'KP', 'SY', 'CU'],
  xai: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
  perplexity: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
  poe: ['CN', 'RU', 'IR', 'KP', 'SY', 'CU'],
  google: ['CN', 'RU', 'BY', 'IR', 'KP', 'SY', 'CU'],
};
const STREAM_SERVICES = [
  { short: 'Netflix', fav: 'https://www.netflix.com/favicon.ico', mode: 'b', list: ['CN', 'RU', 'KP', 'SY'] },
  { short: 'YouTube', fav: 'https://www.youtube.com/favicon.ico', mode: 'b', list: ['CN', 'KP', 'IR', 'TM'] },
  { short: 'Disney+', fav: 'https://www.disneyplus.com/favicon.ico', mode: 'w', list: ['US', 'CA', 'AU', 'NZ', 'JP', 'KR', 'TW', 'HK', 'SG', 'MY', 'TH', 'ID', 'PH', 'MX', 'BR', 'AR', 'CL', 'CO', 'PE', 'EC', 'UY', 'PY', 'BO', 'VE', 'CR', 'PA', 'GT', 'HN', 'SV', 'NI', 'DO', 'JM', 'TT', 'GB', 'IE', 'FR', 'DE', 'IT', 'ES', 'PT', 'NL', 'BE', 'LU', 'AT', 'CH', 'NO', 'SE', 'DK', 'FI', 'IS', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'HR', 'SI', 'GR', 'TR', 'IL', 'ZA'] },
  { short: 'Prime', fav: 'https://www.primevideo.com/favicon.ico', mode: 'b', list: ['CN', 'RU', 'BY', 'KP', 'IR', 'SY', 'CU'] },
  { short: 'Max', fav: 'https://www.hbomax.com/favicon.ico', mode: 'w', list: ['US', 'GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'NO', 'DK', 'FI', 'PL', 'PT', 'TR', 'JP', 'KR', 'TW', 'HK', 'SG', 'AU', 'NZ', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'IN', 'ID', 'MY', 'PH', 'TH', 'VN'] },
  { short: 'Hulu', fav: 'https://www.hulu.com/favicon.ico', mode: 'w', list: ['US'] },
  { short: 'Spotify', fav: 'https://open.spotify.com/favicon.ico', mode: 'b', list: ['CN', 'RU', 'BY', 'KP', 'IR', 'SY', 'CU'] },
  { short: 'TikTok', fav: 'https://www.tiktok.com/favicon.ico', mode: 'b', list: ['CN', 'HK', 'IN', 'AF', 'KP'] },
  { short: 'Crunchy', fav: 'https://www.crunchyroll.com/favicon.ico', mode: 'b', list: ['CN', 'RU', 'BY', 'KP'], trace: 'https://www.crunchyroll.com/cdn-cgi/trace' },
  { short: '巴哈', fav: 'https://ani.gamer.com.tw/favicon.ico', mode: 'w', list: ['TW'], trace: 'https://ani.gamer.com.tw/cdn-cgi/trace' },
  { short: 'Abema', fav: 'https://abema.tv/favicon.ico', mode: 'w', list: ['JP'] },
  { short: 'BBC', fav: 'https://www.bbc.co.uk/favicon.ico', mode: 'w', list: ['GB'] },
];

async function checkAI(exitLoc) {
  const jobs = AI_SERVICES.map(async (s) => {
    const o = await traceOne(s.url);
    if (!o) return s.short + '?';
    return s.short + ((AI_BLOCKED[s.provider] || []).includes(o.loc) ? '✗' : '✓');
  });
  // Gemini: ipinfo 国家推断
  jobs.push((async () => {
    const j = await getJson('https://ipinfo.io/json', 4000);
    const cc = (j && j.country) || exitLoc;
    if (!cc) return 'Gemini?';
    return 'Gemini' + (AI_BLOCKED.google.includes(cc) ? '✗' : '✓');
  })());
  // Muse: 探 meta.ai, 正文写地区封锁才判✗, 能通判✓
  jobs.push((async () => {
    const r = await raw('https://www.meta.ai/favicon.ico', 6000);
    if (!r) return 'Muse?';
    return 'Muse' + (r.status === 200 ? '✓' : '?');
  })());
  return Promise.all(jobs);
}

async function checkStream(exitLoc) {
  const jobs = STREAM_SERVICES.map(async (s) => {
    const [fav, own] = await Promise.all([
      raw(s.fav + '?_=' + Math.random(), 6000),
      s.trace ? traceOne(s.trace) : Promise.resolve(null),
    ]);
    if (!fav) return s.short + '?';
    const loc = own ? own.loc : exitLoc;
    if (!loc) return s.short + '?';
    const inArea = s.mode === 'b' ? !s.list.includes(loc) : s.list.includes(loc);
    return s.short + (inArea ? '✓' : '✗');
  });
  return Promise.all(jobs);
}

(async () => {
  const [info, cfTrace] = await Promise.all([
    getJson('https://my.ippure.com/v1/info', 8000),
    traceOne('https://www.cloudflare.com/cdn-cgi/trace'),
  ]);
  if (!info || !info.ip) {
    $notification.post('IP 风险状态', '检测失败', 'IPPure 接口无响应, 检查代理连接后重试');
    return $done();
  }
  const ip = info.ip;
  const exitLoc = cfTrace ? cfTrace.loc : null;
  const loc = [info.country, info.city].filter(Boolean).join(' ');
  const asn = info.asn ? 'AS' + info.asn + (info.asOrganization ? ' ' + info.asOrganization : '') : '';
  const type = TYPE_LABEL[info.type] || info.type || '';
  const native = info.isNative ? '原生' : (info.isNative === false ? '广播' : '');

  const [ip2, hp, reg, nc, ai, stream] = await Promise.all([
    getJson('https://api.ip2location.io/?ip=' + encodeURIComponent(ip), 5000),
    getJson('https://hproxy.com/api/ip/' + encodeURIComponent(ip), 8000),
    getJson('https://api.ipregistry.co/' + encodeURIComponent(ip) + '?key=tryout&fields=security', 8000),
    getJson('https://ip.net.coffee/api/iprisk/' + encodeURIComponent(ip), 6000),
    checkAI(exitLoc),
    checkStream(exitLoc),
  ]);

  const lines = [];
  if (typeof info.fraudScore === 'number') {
    const s = Math.round(info.fraudScore);
    const lv = s >= 80 ? '极高' : s >= 70 ? '高危' : s >= 40 ? '中等' : '低危';
    lines.push('IPPure: ' + lv + ' (' + s + ')');
  } else lines.push('IPPure: 未检测');
  lines.push('IP2Loc: ' + (ip2 && typeof ip2.is_proxy === 'boolean' ? (ip2.is_proxy ? '代理' : '低危') : '未检测'));
  lines.push('HProxy: ' + (hp && typeof hp.is_datacenter === 'boolean' ? (hp.is_datacenter ? '机房' : '低危') : '未检测'));
  let regText = '未检测';
  const sec = reg && reg.security;
  if (sec) {
    if (sec.is_threat || sec.is_abuser || sec.is_attacker) regText = '威胁';
    else if (sec.is_tor) regText = 'Tor';
    else if (sec.is_proxy || sec.is_vpn) regText = sec.is_vpn ? 'VPN' : '代理';
    else regText = '低危';
  } else if (nc) {
    if (nc.is_threat || nc.is_abuser || nc.is_attacker) regText = '威胁';
    else if (nc.is_tor) regText = 'Tor';
    else if (nc.is_proxy || nc.is_vpn) regText = nc.is_vpn ? 'VPN' : '代理';
    else regText = '低危';
  }
  lines.push('IPRegistry: ' + regText);
  if (nc && typeof nc.trust_score === 'number') {
    const ts = Math.round(nc.trust_score);
    const lv = ts >= 70 ? '可信' : ts >= 50 ? '一般' : ts >= 30 ? '高危' : '极高';
    lines.push('Net.Coffee: ' + lv + ' (' + ts + ')');
  } else lines.push('Net.Coffee: 未检测');
  lines.push('AI: ' + ai.join(' '));
  lines.push('流媒体: ' + stream.join(' '));

  const title = 'IP 风险状态 · ' + mask(ip);
  const subtitle = [loc, [native, type].filter(Boolean).join('/'), asn].filter(Boolean).join(' · ');
  $notification.post(title, subtitle, lines.join('\n'));
  $done();
})();
