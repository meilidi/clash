/**
 * 粤语翻译神器 · 会员解锁
 * 移植自 Yu9191/Rewrite 的 yyfysq.js(原作者 baby),经 Egern Hub 适配版核对字段后
 * 改写为 Surge / Loon / QuantumultX 风格的 script-response-body 脚本,
 * 供那个 Clash 的模块调用。
 *
 * 原理:拦截 http://api.528529.com/apple_product/ 的响应,整包替换为
 * 伪造的会员数据(2099-12-31 到期 + 一份假的苹果内购回执)。
 * 能否真正解锁取决于 App 是否只认这个接口;若核心功能另行验权,可能只有标识生效。
 */
(function () {
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var d = new Date();
  var nowTime = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
    " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());

  var fake = {
    msg: "success",
    code: 1,
    data: [
      {
        due_time: "2099-12-31 23:59:59",
        vip_type: "vip_one_year_auto_1",
        now_time: nowTime,
        isExpire: false,
        isExist: true,
        in_app: JSON.stringify([
          {
            quantity: "1",
            product_id: "vip_lifetime",
            transaction_id: "990000000000001",
            original_transaction_id: "990000000000001",
            purchase_date: "2025-01-01 00:00:00 Etc/GMT",
            purchase_date_ms: "1735689600000",
            purchase_date_pst: "2024-12-31 16:00:00 America/Los_Angeles",
            original_purchase_date: "2025-01-01 00:00:01 Etc/GMT",
            original_purchase_date_ms: "1735689601000",
            original_purchase_date_pst: "2024-12-31 16:00:01 America/Los_Angeles",
            expires_date: "2099-12-31 23:59:59 Etc/GMT",
            expires_date_ms: "4102444799000",
            expires_date_pst: "2099-12-31 15:59:59 America/Los_Angeles",
            is_trial_period: "false",
            is_in_intro_offer_period: "false",
            in_app_ownership_type: "PURCHASED"
          }
        ])
      }
    ]
  };

  $done({ body: JSON.stringify(fake) });
})();
