// IP 风险状态 · Clash 版 (移植自 Egern 小组件 kaifangshijie/Egern2 ip-health)
// 数据源: IPPure my.ippure.com/v1/info (出口IP/地区/ASN/原生机房/fraudScore)
// 风险: IP2Location is_proxy / HProxy is_datacenter / ipregistry security / Net.Coffee trust_score
// 结果以通知形式弹出。请求走 Clash 分流规则, my.ippure.com 应命中代理规则测出口。

function get(url, timeout) {
  return new Promise((resolve) => {
    $httpClient.get({ url, timeout: timeout || 6000 }, (err, resp, data) => {
      if (err || !data) return resolve(null);
      try { resolve(JSON.parse(data)); } catch (e) { resolve(null); }
    });
  });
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

(async () => {
  const info = await get('https://my.ippure.com/v1/info', 8000);
  if (!info || !info.ip) {
    $notification.post('IP 风险状态', '检测失败', 'IPPure 接口无响应, 检查代理连接后重试');
    return $done();
  }
  const ip = info.ip;
  const loc = [info.country, info.city].filter(Boolean).join(' ');
  const asn = info.asn ? 'AS' + info.asn + (info.asOrganization ? ' ' + info.asOrganization : '') : '';
  const type = TYPE_LABEL[info.type] || info.type || '';
  const native = info.isNative ? '原生' : (info.isNative === false ? '广播' : '');

  const [ip2, hp, reg, nc] = await Promise.all([
    get('https://api.ip2location.io/?ip=' + encodeURIComponent(ip), 5000),
    get('https://hproxy.com/api/ip/' + encodeURIComponent(ip), 8000),
    get('https://api.ipregistry.co/' + encodeURIComponent(ip) + '?key=tryout&fields=security', 8000),
    get('https://ip.net.coffee/api/iprisk/' + encodeURIComponent(ip), 6000),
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

  const title = 'IP 风险状态 · ' + mask(ip);
  const subtitle = [loc, [native, type].filter(Boolean).join('/'), asn].filter(Boolean).join(' · ');
  $notification.post(title, subtitle, lines.join('\n'));
  $done();
})();
