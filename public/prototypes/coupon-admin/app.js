(() => {
  // scripts/coupon-demo/model.js
  var cents = (x) => {
    const n = Number(x);
    if (!Number.isFinite(n) || n < 0 || !/^(\d+)(\.\d{1,2})?$/.test(String(x))) throw Error("\u91D1\u989D\u987B\u4E3A\u975E\u8D1F\u6570\uFF0C\u6700\u591A\u4E24\u4F4D\u5C0F\u6570");
    return Math.round(n * 100);
  };
  var need = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  function seed() {
    const day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), previous = new Date((/* @__PURE__ */ new Date()).getFullYear(), (/* @__PURE__ */ new Date()).getMonth() - 1, 15, 12).toISOString().slice(0, 10);
    const merchants = Array.from({ length: 12 }, (_, i) => ({ id: "M" + String(i + 1).padStart(4, "0"), name: ["\u9752\u79BE\u8D85\u5E02", "\u4E91\u6735\u5496\u5561", "\u661F\u6E7E\u4E66\u5C4B"][i % 3] + "\xB7\u6F14\u793A\u5E97" + (i + 1), province: ["\u5317\u4EAC", "\u5C71\u897F", "\u6CB3\u5317"][i % 3], status: "\u542F\u7528", fee: 0.6 }));
    const groups = Array.from({ length: 4 }, (_, i) => ({ id: "G" + (i + 1), name: ["\u793E\u533A\u4FBF\u6C11", "\u9910\u996E\u6D88\u8D39", "\u6587\u6559\u670D\u52A1", "\u5468\u672B\u6D3B\u52A8"][i] + "\u5546\u6237\u7EC4", members: merchants.filter((_2, j) => j % 4 === i).map((m) => m.id), status: "\u542F\u7528" }));
    const activities = Array.from({ length: 16 }, (_, i) => ({ id: "ACT" + String(i + 1).padStart(4, "0"), name: ["\u7701\u5206\u6D88\u8D39\u60E0\u6C11", "\u5468\u672B\u4FBF\u6C11\u6D3B\u52A8", "\u793E\u533A\u4F1A\u5458\u56DE\u9988", "\u51AC\u5B63\u670D\u52A1\u4F18\u60E0"][i % 4] + "\u7B2C" + (i + 1) + "\u671F", sponsor: "\u6F14\u793A\u7701\u5206" + (i % 3 + 1), budget: 1e5, from: day.slice(0, 4) + "-01-01", to: Number(day.slice(0, 4)) + 1 + "-12-31", status: i === 14 ? "\u5F85\u590D\u6838" : i === 15 ? "\u5DF2\u9000\u56DE" : "\u5DF2\u53D1\u5E03", submitter: "operator", version: 1, reason: i === 15 ? "\u8BF7\u8865\u5145\u9002\u7528\u5546\u6237\u8303\u56F4" : "", plan: { category: "\u901A\u7528\u5238", perMobile: 1, issuers: [{ code: "I" + (i + 1), name: "\u6F14\u793A\u53D1\u884C\u65B9", type: "\u7701\u5206\u516C\u53F8", budget: 1e3, tiers: [{ code: "T" + (i + 1), name: "\u5341\u5143\u60E0\u6C11\u5238", amount: 10, quantity: 100, minimum: 50, maximum: 0, daily: 0, perUser: 1, delay: 0, days: 0, scope: ["G:" + groups[i % 4].id] }] }] } }));
    const coupons = Array.from({ length: 64 }, (_, i) => ({ id: "CPN" + String(i + 1).padStart(5, "0"), activity: activities[i % 12].id, tier: activities[i % 12].plan.issuers[0].tiers[0].code, mobile: "1380000" + String(i + 1).padStart(4, "0"), amount: 1e3, status: i < 24 ? "\u5DF2\u6838\u9500" : i === 60 ? "\u5DF2\u8FC7\u671F" : i === 61 ? "\u5DF2\u4F5C\u5E9F" : "\u53EF\u7528", date: day }));
    const transactions = coupons.slice(0, 24).map((c, i) => {
      const a = activities.find((a2) => a2.id === c.activity), g = groups.find((g2) => "G:" + g2.id === a.plan.issuers[0].tiers[0].scope[0]);
      return { id: "TX" + String(i + 1).padStart(5, "0"), coupon: c.id, activity: c.activity, merchant: g.members[0], order: "ORDER-DEMO-" + (i + 1), amount: 8e3, discount: 1e3, fee: 6, refunded: 0, date: i < 12 ? previous : new Date(Date.parse(day + "T12:00:00Z") - i % 7 * 864e5).toISOString().slice(0, 10) };
    });
    return { version: 1, day, previous, merchants, groups, activities, coupons, transactions, tasks: [{ id: "TASK-SAMPLE-01", activity: "ACT0001", tier: "T1", mobiles: ["13900000101", "13900000102"], status: "\u5F85\u5BA1\u6838", submitter: "operator", success: 0, failed: 0, details: [], date: day }, { id: "TASK-SAMPLE-02", activity: "ACT0001", tier: "T1", mobiles: [coupons[0].mobile, "invalid"], status: "\u90E8\u5206\u5931\u8D25", submitter: "operator", success: 1, failed: 1, details: [{ mobile: coupons[0].mobile, result: coupons[0].id }, { mobile: "invalid", result: "\u624B\u673A\u53F7\u683C\u5F0F\u4E0D\u6B63\u786E" }], date: previous }], refunds: [{ id: "RF-SAMPLE-01", tx: "TX00002", amount: 1e3, status: "\u5F85\u5BA1\u6838", reason: "\u6F14\u793A\u5BA2\u6237\u7533\u8BF7\u9000\u5238", submitter: "operator", date: day }], bills: [], audit: [], funds: [] };
  }
  function act(db2, role2, type, b2) {
    const who = role2 === "reviewer" ? "reviewer" : role2 === "cashier" ? "cashier" : "operator";
    const id = (p) => p + "-" + Date.now().toString(36) + "-" + (db2.audit.length + 1), find = (key2, i) => {
      const r = db2[key2].find((r2) => r2.id === i);
      need(r, "\u8BB0\u5F55\u4E0D\u5B58\u5728");
      return r;
    };
    const write = (target) => {
      db2.audit.unshift({ id: id("LOG"), action: type, actor: who, target, date: (/* @__PURE__ */ new Date()).toISOString() });
      return target;
    };
    if (type === "activity") {
      need(role2 === "operator", "\u8BF7\u5207\u6362\u7533\u8BF7\u8FD0\u8425\u5C97\u4F4D");
      const plan = b2.plan;
      need(plan?.issuers?.length && b2.name?.trim(), "\u8BF7\u586B\u5199\u540D\u79F0\u548C\u53D1\u884C\u65B9");
      need(b2.from && b2.to && b2.from <= b2.to, "\u6D3B\u52A8\u7ED3\u675F\u65F6\u95F4\u4E0D\u5F97\u65E9\u4E8E\u5F00\u59CB\u65F6\u95F4");
      need(Number.isInteger(Number(plan.perMobile)) && Number(plan.perMobile) >= 0, "\u6BCF\u4EBA\u9650\u989D\u987B\u4E3A\u975E\u8D1F\u6574\u6570");
      const budget = cents(b2.budget);
      need(budget > 0, "\u603B\u9884\u7B97\u987B\u5927\u4E8E\u96F6");
      let sum = 0;
      const codes = /* @__PURE__ */ new Set(), issuers = /* @__PURE__ */ new Set();
      for (const i of plan.issuers) {
        need(i.code && !issuers.has(i.code), "\u53D1\u884C\u65B9\u7F16\u53F7\u4E0D\u53EF\u91CD\u590D");
        issuers.add(i.code);
        need(!i.start || !i.end || i.start <= i.end, "\u53D1\u653E\u7ED3\u675F\u65F6\u95F4\u4E0D\u5F97\u65E9\u4E8E\u5F00\u59CB");
        const quota = cents(i.budget);
        sum += quota;
        let used = 0;
        need(i.tiers.length && i.code && i.name, "\u8BF7\u586B\u5199\u53D1\u884C\u65B9\u4E0E\u5238\u522B");
        for (const t of i.tiers) {
          need(t.code && t.name && !codes.has(t.code), "\u5238\u522B\u7F16\u53F7\u987B\u586B\u5199\u4E14\u4E0D\u53EF\u91CD\u590D");
          codes.add(t.code);
          need(Number.isInteger(t.quantity) && t.quantity > 0, "\u6570\u91CF\u987B\u4E3A\u6B63\u6574\u6570");
          for (const k of ["daily", "perUser", "delay", "days"]) need(Number.isInteger(Number(t[k] || 0)) && Number(t[k] || 0) >= 0, "\u9650\u989D\u548C\u5929\u6570\u987B\u4E3A\u975E\u8D1F\u6574\u6570");
          need(cents(t.amount) > 0, "\u9762\u989D\u987B\u5927\u4E8E\u96F6");
          used += cents(t.amount) * t.quantity;
          need(!t.maximum || t.maximum >= Math.max(t.minimum, t.amount), "\u8BA2\u5355\u4E0A\u9650\u4E0D\u5F97\u5C0F\u4E8E\u95E8\u69DB\u6216\u5238\u9762\u989D");
          for (const target of t.scope || []) need(target.startsWith("M:") ? db2.merchants.some((m) => "M:" + m.id === target) : db2.groups.some((g) => "G:" + g.id === target), "\u9002\u7528\u8303\u56F4\u4E0D\u5B58\u5728");
        }
        need(Number.isInteger(Number(b2.dailyLimit || 0)) && Number(b2.dailyLimit || 0) >= 0, "\u6BCF\u65E5\u9650\u989D\u987B\u4E3A\u975E\u8D1F\u6574\u6570");
        need(used <= quota, "\u5238\u522B\u91D1\u989D\u5408\u8BA1\u8D85\u8FC7\u53D1\u884C\u989D\u5EA6");
      }
      need(sum <= budget, "\u53D1\u884C\u989D\u5EA6\u8D85\u8FC7\u6D3B\u52A8\u603B\u9884\u7B97");
      const prior = b2.id ? find("activities", b2.id) : null;
      if (prior) need(prior.status === "\u5DF2\u9000\u56DE" && prior.submitter === who, "\u4EC5\u53EF\u4FEE\u6539\u672C\u4EBA\u88AB\u9000\u56DE\u7684\u7533\u8BF7");
      const a = { id: prior?.id || id("ACT"), name: b2.name.trim(), sponsor: b2.sponsor, couponType: b2.couponType || "CASH", budget, from: b2.from, to: b2.to, plan, dailyLimit: Number(b2.dailyLimit) || 0, status: "\u5F85\u590D\u6838", submitter: who, version: (prior?.version || 0) + 1, history: [...prior?.history || [], ...prior ? [{ version: prior.version, reason: prior.reason, plan: structuredClone(prior.plan) }] : []] };
      if (prior) Object.assign(prior, a);
      else db2.activities.unshift(a);
      return write(a.id);
    }
    if (type === "activity-review") {
      const a = find("activities", b2.id);
      need(role2 === "reviewer" && a.submitter !== who, "\u7533\u8BF7\u4EBA\u4E0D\u80FD\u590D\u6838\u672C\u4EBA\u7533\u8BF7\uFF0C\u8BF7\u5207\u6362\u53E6\u4E00\u4F4D\u8FD0\u8425");
      need(a.status === "\u5F85\u590D\u6838", "\u7533\u8BF7\u5DF2\u5904\u7406");
      need(b2.reason?.trim(), "\u8BF7\u586B\u5199\u590D\u6838\u610F\u89C1");
      a.status = b2.approve ? "\u5DF2\u53D1\u5E03" : "\u5DF2\u9000\u56DE";
      a.reason = b2.reason;
      a.reviewer = who;
      return write(a.id);
    }
    if (type === "group") {
      need(role2 === "operator", "\u8BF7\u5207\u6362\u7533\u8BF7\u8FD0\u8425\u5C97\u4F4D");
      need(b2.name?.trim() && b2.members?.length, "\u8BF7\u586B\u5199\u540D\u79F0\u5E76\u9009\u62E9\u5546\u6237");
      need(b2.members.every((i) => db2.merchants.some((m) => m.id === i && m.status === "\u542F\u7528")), "\u6210\u5458\u987B\u4E3A\u6709\u6548\u5546\u6237");
      let g = b2.id ? find("groups", b2.id) : null;
      if (!g) {
        g = { id: id("G"), status: "\u542F\u7528" };
        db2.groups.unshift(g);
      }
      g.name = b2.name;
      g.members = [...new Set(b2.members)];
      return write(g.id);
    }
    if (type === "issue") {
      need(role2 === "operator", "\u8BF7\u5207\u6362\u7533\u8BF7\u8FD0\u8425\u5C97\u4F4D");
      const a = find("activities", b2.activity);
      need(a.status === "\u5DF2\u53D1\u5E03", "\u6D3B\u52A8\u5C1A\u672A\u901A\u8FC7\u590D\u6838");
      const tier = a.plan.issuers.flatMap((i) => i.tiers).find((t2) => t2.code === b2.tier);
      need(tier, "\u8BF7\u9009\u62E9\u5238\u522B");
      const mobiles = b2.mobiles.split(/[\s,，]+/).filter(Boolean);
      need(mobiles.length && mobiles.length <= 2e3, "\u6BCF\u6279\u9700\u586B\u5199 1 \u81F3 2000 \u4E2A\u624B\u673A\u53F7");
      const t = { id: id("TASK"), activity: a.id, tier: tier.code, mobiles, status: "\u5F85\u5BA1\u6838", submitter: who, success: 0, failed: 0, details: [], date: db2.day };
      db2.tasks.unshift(t);
      return write(t.id);
    }
    if (type === "issue-review") {
      const t = find("tasks", b2.id);
      need(role2 === "reviewer" && t.submitter !== who, "\u8BF7\u7531\u53E6\u4E00\u4F4D\u8FD0\u8425\u5BA1\u6838\u53D1\u5238");
      need(t.status === "\u5F85\u5BA1\u6838", "\u4EFB\u52A1\u5DF2\u5904\u7406\uFF0C\u4E0D\u91CD\u590D\u53D1\u5238");
      need(b2.reason?.trim(), "\u8BF7\u586B\u5199\u5BA1\u6838\u610F\u89C1");
      t.reason = b2.reason;
      if (!b2.approve) {
        t.status = "\u5DF2\u9A73\u56DE";
        return write(t.id);
      }
      const a = find("activities", t.activity), tier = a.plan.issuers.flatMap((i) => i.tiers).find((r) => r.code === t.tier);
      need(a.status === "\u5DF2\u53D1\u5E03" && a.to.slice(0, 10) >= db2.day, "\u5F53\u524D\u6D3B\u52A8\u4E0D\u5728\u53EF\u53D1\u653E\u671F");
      for (const mobile of t.mobiles) {
        let reason = "";
        const issuer = a.plan.issuers.find((i) => i.tiers.some((r) => r.code === tier.code));
        const old = db2.coupons.filter((c) => c.activity === a.id && !c.source), same = old.filter((c) => c.mobile === mobile);
        if (issuer.start?.slice(0, 10) > db2.day || issuer.end?.slice(0, 10) < db2.day) reason = "\u4E0D\u5728\u53D1\u884C\u65B9\u53D1\u653E\u671F";
        else if (a.dailyLimit && old.filter((c) => c.date === db2.day).length >= a.dailyLimit) reason = "\u6D3B\u52A8\u5F53\u65E5\u9650\u989D\u4E0D\u8DB3";
        else if (!/^1\d{10}$/.test(mobile)) reason = "\u624B\u673A\u53F7\u683C\u5F0F\u4E0D\u6B63\u786E";
        else if (old.filter((c) => c.tier === tier.code).length >= tier.quantity) reason = "\u5238\u522B\u6570\u91CF\u4E0D\u8DB3";
        else if (old.reduce((s, c) => s + c.amount, 0) + cents(tier.amount) > a.budget) reason = "\u6D3B\u52A8\u9884\u7B97\u4E0D\u8DB3";
        else if (old.filter((c) => issuer.tiers.some((r) => r.code === c.tier)).reduce((s, c) => s + c.amount, 0) + cents(tier.amount) > cents(issuer.budget)) reason = "\u53D1\u884C\u65B9\u989D\u5EA6\u4E0D\u8DB3";
        else if (same.length >= (a.plan.perMobile || Infinity)) reason = "\u7D2F\u8BA1\u9886\u53D6\u8D85\u8FC7\u6D3B\u52A8\u9650\u989D";
        else if (same.filter((c) => c.tier === tier.code).length >= (tier.perUser || Infinity)) reason = "\u7D2F\u8BA1\u9886\u53D6\u8D85\u8FC7\u5238\u522B\u9650\u989D";
        else if (tier.daily && old.filter((c) => c.tier === tier.code && c.date === db2.day).length >= tier.daily) reason = "\u5238\u522B\u5F53\u65E5\u9650\u989D\u4E0D\u8DB3";
        if (reason) {
          t.failed++;
          t.details.push({ mobile, result: reason });
        } else {
          const effective = new Date(Math.max(Date.parse(a.from.slice(0, 10) + "T00:00:00Z"), Date.parse(db2.day + "T00:00:00Z") + Number(tier.delay || 0) * 864e5)).toISOString().slice(0, 10);
          const expires = tier.days ? new Date(Math.min(Date.parse(a.to.slice(0, 10) + "T00:00:00Z"), Date.parse(effective + "T00:00:00Z") + (Number(tier.days) - 1) * 864e5)).toISOString().slice(0, 10) : a.to.slice(0, 10);
          need(effective <= expires, "\u5238\u751F\u6548\u65F6\u95F4\u4E0D\u5F97\u665A\u4E8E\u5230\u671F\u65F6\u95F4");
          const c = { id: id("CPN") + "-" + t.success, activity: a.id, tier: tier.code, mobile, amount: cents(tier.amount), status: effective > db2.day ? "\u5F85\u751F\u6548" : "\u53EF\u7528", date: db2.day, validFrom: effective, validTo: expires };
          db2.coupons.unshift(c);
          t.success++;
          t.details.push({ mobile, result: c.id });
        }
      }
      t.status = t.failed ? "\u90E8\u5206\u5931\u8D25" : "\u5DF2\u5B8C\u6210";
      return write(t.id);
    }
    if (type === "redeem") {
      need(role2 === "cashier", "\u8BF7\u5207\u6362\u5546\u6237\u6536\u94F6\u5C97\u4F4D");
      const c = find("coupons", b2.coupon), a = find("activities", c.activity), m = find("merchants", b2.merchant), tier = a.plan.issuers.flatMap((i) => i.tiers).find((t2) => t2.code === c.tier);
      need(m.id === "M0001" && m.status === "\u542F\u7528", "\u5F53\u524D\u6536\u94F6\u5C97\u4F4D\u4EC5\u64CD\u4F5C M0001");
      need(c.status === "\u53EF\u7528" && (!c.validFrom || c.validFrom <= db2.day) && (!c.validTo || c.validTo >= db2.day) && a.from.slice(0, 10) <= db2.day && a.status === "\u5DF2\u53D1\u5E03" && a.to.slice(0, 10) >= db2.day, "\u5238\u4E0D\u53EF\u7528\u6216\u6D3B\u52A8\u5DF2\u5230\u671F");
      const allowed = !tier.scope?.length || tier.scope.some((s) => s === "M:" + m.id || s.startsWith("G:") && db2.groups.some((g) => "G:" + g.id === s && g.members.includes(m.id) && g.status === "\u542F\u7528"));
      need(allowed, "\u8BE5\u5546\u6237\u4E0D\u5728\u5238\u9002\u7528\u8303\u56F4\u5185");
      const amount = cents(b2.amount);
      need(amount >= Math.max(c.amount, cents(tier.minimum || 0)) && (!tier.maximum || amount <= cents(tier.maximum)), "\u8BA2\u5355\u91D1\u989D\u4E0D\u6EE1\u8DB3\u5238\u4F7F\u7528\u8303\u56F4");
      need(b2.order?.trim() && !db2.transactions.some((t2) => t2.merchant === m.id && t2.order === b2.order), "\u5546\u6237\u8BA2\u5355\u53F7\u4E0D\u80FD\u4E3A\u7A7A\u6216\u91CD\u590D");
      c.status = "\u5DF2\u6838\u9500";
      const t = { id: id("TX"), coupon: c.id, activity: a.id, merchant: m.id, order: b2.order, amount, discount: c.amount, fee: Math.round(c.amount * m.fee / 100), refunded: 0, date: db2.day };
      db2.transactions.unshift(t);
      return write(t.id);
    }
    if (type === "refund") {
      need(role2 === "operator", "\u8BF7\u7531\u7533\u8BF7\u8FD0\u8425\u767B\u8BB0\u9000\u6B3E");
      const t = find("transactions", b2.id);
      need(!t.refunded && !db2.refunds.some((r2) => r2.tx === t.id && r2.status === "\u5F85\u5BA1\u6838"), "\u5DF2\u9000\u6B3E\u6216\u5DF2\u6709\u5F85\u5BA1\u6838\u7533\u8BF7");
      need(b2.reason?.trim(), "\u8BF7\u586B\u5199\u9000\u6B3E\u539F\u56E0");
      const r = { id: id("RF"), tx: t.id, amount: t.discount, status: "\u5F85\u5BA1\u6838", reason: b2.reason, submitter: who, date: db2.day };
      db2.refunds.unshift(r);
      return write(r.id);
    }
    if (type === "refund-review") {
      const r = find("refunds", b2.id);
      need(role2 === "reviewer" && r.submitter !== who, "\u8BF7\u7531\u53E6\u4E00\u4F4D\u8FD0\u8425\u5BA1\u6838\u9000\u6B3E");
      need(r.status === "\u5F85\u5BA1\u6838", "\u9000\u6B3E\u5DF2\u5904\u7406");
      need(b2.reason?.trim(), "\u8BF7\u586B\u5199\u5BA1\u6838\u610F\u89C1");
      if (b2.approve) need(!find("transactions", r.tx).refunded, "\u539F\u4EA4\u6613\u5DF2\u9000\u6B3E");
      r.status = b2.approve ? "\u5DF2\u5B8C\u6210" : "\u5DF2\u9A73\u56DE";
      if (b2.approve) {
        const t = find("transactions", r.tx), old = find("coupons", t.coupon);
        t.refunded = t.discount;
        old.status = "\u5DF2\u9000\u56DE";
        db2.coupons.unshift({ ...old, id: id("CPN"), source: old.id, status: "\u53EF\u7528", date: db2.day });
        r.completed = db2.day;
      }
      return write(r.id);
    }
    if (type === "bill") {
      need(role2 === "operator", "\u8BF7\u5207\u6362\u7533\u8BF7\u8FD0\u8425\u5C97\u4F4D");
      need(/^\d{4}-\d{2}$/.test(b2.month) && b2.month < db2.day.slice(0, 7), "\u53EA\u80FD\u5BF9\u5DF2\u7ED3\u675F\u6708\u4EFD\u51FA\u5355");
      need(!db2.bills.some((r) => r.merchant === b2.merchant && r.month === b2.month), "\u8BE5\u8D26\u671F\u5DF2\u51FA\u5355");
      const rows = settlement(db2, b2.month).filter((r) => r.merchant === b2.merchant);
      need(rows.length, "\u8BE5\u8D26\u671F\u65E0\u7ED3\u7B97\u6D41\u6C34");
      const bill = { id: id("BILL"), month: b2.month, merchant: b2.merchant, net: rows[0].net, rows: structuredClone(rows[0].rows), date: db2.day };
      db2.bills.unshift(bill);
      return write(bill.id);
    }
    throw Error("\u6B64\u64CD\u4F5C\u4E0D\u5728\u516C\u5F00\u6F14\u793A\u8303\u56F4\u5185");
  }
  function settlement(db2, month2) {
    return db2.merchants.flatMap((m) => {
      const sales = db2.transactions.filter((t) => t.merchant === m.id && t.date.startsWith(month2)), refunds = db2.refunds.filter((r) => r.status === "\u5DF2\u5B8C\u6210" && r.completed?.startsWith(month2) && db2.transactions.find((t) => t.id === r.tx)?.merchant === m.id);
      if (!sales.length && !refunds.length) return [];
      const gross = sales.reduce((n, t) => n + t.discount, 0), returned = refunds.reduce((n, r) => n + r.amount, 0), fee = sales.reduce((n, t) => n + t.fee, 0);
      return [{ merchant: m.id, name: m.name, gross, returned, fee, net: gross - returned - fee, rows: [...sales.map((t) => ({ id: t.id, event: "\u6838\u9500", amount: t.discount, fee: t.fee })), ...refunds.map((r) => ({ id: r.id, event: "\u9000\u6B3E", amount: -r.amount, fee: 0 }))] }];
    });
  }
  function refreshClock(db2, day = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) {
    db2.day = day;
    for (const c of db2.coupons) {
      if (!["\u53EF\u7528", "\u5F85\u751F\u6548"].includes(c.status)) continue;
      const a = db2.activities.find((a2) => a2.id === c.activity);
      const end = c.validTo || a?.to?.slice(0, 10);
      if (end && day > end) c.status = "\u5DF2\u8FC7\u671F";
      else if (c.status === "\u5F85\u751F\u6548" && c.validFrom && day >= c.validFrom) c.status = "\u53EF\u7528";
    }
    return db2;
  }

  // scripts/coupon-demo/app.js
  var $ = (s) => document.querySelector(s);
  var E = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var money = (n) => "\xA5" + (n / 100).toFixed(2);
  var key = "coupon-current-workspace-v1";
  var db;
  try {
    db = JSON.parse(localStorage.getItem(key)) || seed();
  } catch {
    db = seed();
  }
  refreshClock(db);
  var editing = null;
  var role = "operator";
  var page = "dashboard";
  var keyword = "";
  var status = "";
  var number = 1;
  var size = 10;
  var month = db.previous.slice(0, 7);
  var nav = [["", "dashboard", "\u8FD0\u8425\u6982\u89C8"], ["\u8425\u9500\u7BA1\u7406", "activities", "\u8425\u9500\u6D3B\u52A8"], ["", "reviews", "\u6D3B\u52A8\u590D\u6838"], ["", "issue", "\u53D1\u5238\u7533\u8BF7"], ["", "tasks", "\u53D1\u5238\u4EFB\u52A1 / \u5BA1\u6838"], ["", "coupons", "\u5238\u67E5\u8BE2"], ["\u8D26\u6237\u4E0E\u4EA4\u6613", "users", "\u7528\u6237\u8D26\u6237"], ["", "transactions", "\u6838\u9500\u6D41\u6C34"], ["", "refunds", "\u9000\u6B3E\u7BA1\u7406"], ["\u5546\u6237\u7BA1\u7406", "merchants", "\u5546\u6237\u7BA1\u7406"], ["", "groups", "\u5546\u6237\u7EC4\u7BA1\u7406"], ["\u5546\u6237\u7ED3\u7B97", "settlement", "\u5546\u6237\u7ED3\u7B97"], ["", "bills", "\u7ED3\u7B97\u5355"], ["", "fees", "\u624B\u7EED\u8D39\u7BA1\u7406"], ["\u6570\u636E\u5206\u6790", "reports", "\u7EDF\u8BA1\u62A5\u8868"], ["", "audit", "\u64CD\u4F5C\u8BB0\u5F55"]];
  $("nav").innerHTML = nav.map(([g, id, title2]) => (g ? `<div class="nav-title">${g}</div>` : "") + `<a href="#${id}" data-page="${id}">${title2}</a>`).join("");
  var title = () => nav.find((n) => n[1] === page)?.[2] || "\u521B\u5EFA\u8425\u9500\u6D3B\u52A8";
  var b = (text, action, id = "", disabled = false) => `<button type="button" data-action="${action}" data-id="${E(id)}" ${disabled ? "disabled" : ""}>${text}</button>`;
  var badge = (s) => `<span class="pill">${E(s)}</span>`;
  function toast(s) {
    $("#notice").textContent = s;
    $("#notice").style.display = "block";
    setTimeout(() => $("#notice").style.display = "none", 4e3);
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(db));
    } catch {
      toast("\u5B58\u50A8\u4E0D\u53EF\u7528\uFF0C\u672C\u6B21\u64CD\u4F5C\u4EC5\u5728\u5F53\u524D\u9875\u9762\u6709\u6548");
    }
  }
  function change(type, data) {
    try {
      const result = act(db, role, type, data);
      save();
      return result;
    } catch (e) {
      toast(e.message);
      return null;
    }
  }
  var name = (items, id) => db[items].find((x) => x.id === id)?.name || id;
  function detail(title2, body2) {
    $("#dialogBody").innerHTML = `<h2>${E(title2)}</h2>${body2}`;
    $("#detail").showModal();
  }
  var facts = (r) => `<dl class="facts">${Object.entries(r).map(([k, v]) => `<div><dt>${E(k)}</dt><dd>${E(typeof v === "object" ? JSON.stringify(v) : v)}</dd></div>`).join("")}</dl>`;
  function table(headers, rows) {
    return `<div class="table-wrap"><table><thead><tr>${headers.map((h) => `<th scope="col">${E(h)}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.map((row) => `<tr>${row.map((c) => `<td>${c ?? ""}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${headers.length}" class="empty">\u6CA1\u6709\u7B26\u5408\u6761\u4EF6\u7684\u8BB0\u5F55\u3002\u8BF7\u8C03\u6574\u7B5B\u9009\u6761\u4EF6\uFF0C\u6216\u5148\u5B8C\u6210\u524D\u7F6E\u7533\u8BF7\u3002</td></tr>`}</tbody></table></div>`;
  }
  function list(rows, headers, row, tools = "") {
    const filtered = rows.filter((r) => (!keyword || (JSON.stringify(r) + (r.merchant ? name("merchants", r.merchant) : "") + (r.activity ? name("activities", r.activity) : "")).toLowerCase().includes(keyword.toLowerCase())) && (!status || r.status === status));
    number = Math.min(number, Math.max(1, Math.ceil(filtered.length / size)));
    return `<form id="filters" class="toolbar"><label>\u5173\u952E\u8BCD<input name="keyword" aria-label="\u5173\u952E\u8BCD" value="${E(keyword)}" placeholder="\u7F16\u53F7\u3001\u540D\u79F0\u6216\u624B\u673A\u53F7"></label><label>\u72B6\u6001<select name="status"><option value="">\u5168\u90E8</option>${[...new Set(rows.map((r) => r.status).filter(Boolean))].map((s) => `<option ${s === status ? "selected" : ""}>${E(s)}</option>`).join("")}</select></label><button class="primary">\u68C0\u7D22</button>${b("\u91CD\u7F6E\u7B5B\u9009", "clear")}${tools}</form>` + table(headers, filtered.slice((number - 1) * size, number * size).map(row)) + `<div class="pager"><span>\u5171 ${filtered.length} \u6761 \xB7 \u7B2C ${number} / ${Math.max(1, Math.ceil(filtered.length / size))} \u9875</span>${b("\u4E0A\u4E00\u9875", "prev", "", number === 1)}${b("\u4E0B\u4E00\u9875", "next", "", number * size >= filtered.length)}<label>\u6BCF\u9875 <select id="pageSize" aria-label="\u6BCF\u9875\u6761\u6570">${[10, 20, 50].map((n) => `<option ${size === n ? "selected" : ""}>${n}</option>`).join("")}</select> \u6761</label></div>`;
  }
  var get = (store, id) => db[store].find((r) => r.id === id);
  var pending = (type, id) => b("\u901A\u8FC7", "approve:" + type, id, role !== "reviewer") + b("\u9000\u56DE", "reject:" + type, id, role !== "reviewer");
  function chart(rows, total) {
    return rows.map(([label, n]) => `<div class="bar-line"><span>${E(label)}</span><div class="bar-track"><i style="width:${total ? n / total * 100 : 0}%"></i></div><span>${n}</span></div>`).join("");
  }
  function dashboard() {
    const counts = [["\u6D3B\u52A8\u603B\u6570", db.activities.length], ["\u53EF\u7528\u7535\u5B50\u5238", db.coupons.filter((c) => c.status === "\u53EF\u7528").length], ["\u7D2F\u8BA1\u6838\u9500", money(db.transactions.reduce((s, t) => s + t.discount, 0))], ["\u5F85\u5904\u7406\u7533\u8BF7", db.activities.filter((a) => a.status === "\u5F85\u590D\u6838").length + db.tasks.filter((t) => t.status === "\u5F85\u5BA1\u6838").length + db.refunds.filter((r) => r.status === "\u5F85\u5BA1\u6838").length]];
    const trend = Array.from({ length: 7 }, (_, i) => {
      const d = /* @__PURE__ */ new Date(db.day + "T12:00:00");
      d.setDate(d.getDate() - 6 + i);
      const day = d.toISOString().slice(0, 10);
      return [day.slice(5), db.transactions.filter((t) => t.date === day).length];
    });
    return `<div class="kpi-grid">${counts.map(([k, v]) => `<div class="card">${k}<strong>${v}</strong></div>`).join("")}</div><div class="chart-grid"><section class="card"><h2>\u6700\u8FD1\u4E03\u65E5\u6838\u9500\u7B14\u6570</h2>${chart(trend, Math.max(1, ...trend.map((r) => r[1])))}</section><section class="card"><h2>\u7535\u5B50\u5238\u72B6\u6001\u5206\u5E03</h2>${chart([...new Set(db.coupons.map((c) => c.status))].map((s) => [s, db.coupons.filter((c) => c.status === s).length]), db.coupons.length)}</section></div><section class="card"><h2>\u8FD0\u8425\u5F85\u529E</h2><div class="actions"><a class="btn" href="#reviews">\u6D3B\u52A8\u590D\u6838 ${db.activities.filter((a) => a.status === "\u5F85\u590D\u6838").length}</a><a class="btn" href="#tasks">\u53D1\u5238\u5BA1\u6838 ${db.tasks.filter((t) => t.status === "\u5F85\u5BA1\u6838").length}</a><a class="btn" href="#refunds">\u9000\u6B3E\u5BA1\u6838 ${db.refunds.filter((r) => r.status === "\u5F85\u5BA1\u6838").length}</a></div><p class="muted">\u56FE\u8868\u3001\u7EDF\u8BA1\u4E0E\u5217\u8868\u4F7F\u7528\u540C\u4E00\u7EC4\u6F14\u793A\u6570\u636E\u3002\u5EFA\u8BAE\u4F53\u9A8C\uFF1A\u521B\u5EFA\u6D3B\u52A8 \u2192 \u5207\u6362\u5C97\u4F4D\u590D\u6838 \u2192 \u7533\u8BF7\u5E76\u5BA1\u6838\u53D1\u5238 \u2192 \u5546\u6237\u6838\u9500 \u2192 \u9000\u6B3E\u5BA1\u6838 \u2192 \u6708\u5EA6\u7ED3\u7B97\u3002</p></section><section class="card"><h2>\u6700\u8FD1\u6838\u9500\u6D41\u6C34</h2>${table(["\u6D41\u6C34\u53F7", "\u5546\u6237", "\u6838\u9500\u5238\u989D", "\u4EA4\u6613\u65E5"], db.transactions.slice(0, 5).map((t) => [E(t.id), E(name("merchants", t.merchant)), money(t.discount), t.date]))}</section>`;
  }
  function activityForm() {
    return window.couponSourceForm + `<template id="merchantOptions">${[...db.merchants.map((m) => ["M:" + m.id, m.name]), ...db.groups.map((g) => ["G:" + g.id, g.name])].map(([id, n]) => `<option value="${E(id)}">${E(id + " \xB7 " + n)}</option>`).join("")}</template>`;
  }
  function reviewForm(type, id, approve) {
    detail(approve ? "\u590D\u6838\u901A\u8FC7" : "\u9000\u56DE\u7533\u8BF7", `<form id="decision" class="form-fields"><p>\u7533\u8BF7\u7F16\u53F7\uFF1A${E(id)}\u3002\u7533\u8BF7\u4E0E\u590D\u6838\u4F7F\u7528\u4E0D\u540C\u6F14\u793A\u5C97\u4F4D\u3002</p><label>\u590D\u6838\u610F\u89C1<textarea name="reason" required maxlength="300"></textarea></label><button class="primary">\u786E\u8BA4${approve ? "\u901A\u8FC7" : "\u9000\u56DE"}</button></form>`);
    $("#decision").onsubmit = (e) => {
      e.preventDefault();
      if (change(type, { id, approve, reason: new FormData(e.target).get("reason") })) {
        $("#detail").close();
        render();
      }
    };
  }
  function issueForm() {
    const a = db.activities.filter((a2) => a2.status === "\u5DF2\u53D1\u5E03");
    return `<form id="issueForm" class="card form-fields"><label>\u8425\u9500\u6D3B\u52A8<select name="activityCode">${a.map((r) => `<option value="${E(r.id)}" data-plan="${E(JSON.stringify(r.plan))}">${E(r.id + " \xB7 " + r.name)}</option>`).join("")}</select></label><label>\u5238\u522B<select name="tierCode"></select></label><label>\u63A5\u6536\u624B\u673A\u53F7<textarea name="mobiles" required placeholder="\u6BCF\u884C\u4E00\u4E2A\u624B\u673A\u53F7\uFF0C\u4E5F\u53EF\u7528\u9017\u53F7\u5206\u9694"></textarea></label><p class="muted">\u6BCF\u6279\u6700\u591A 2000 \u6761\u3002\u590D\u6838\u540E\u6309\u6D3B\u52A8\u9884\u7B97\u3001\u5238\u522B\u989D\u5EA6\u3001\u9650\u9886\u548C\u9002\u7528\u65F6\u95F4\u9010\u6761\u53D1\u653E\uFF0C\u5931\u8D25\u539F\u56E0\u4FDD\u7559\u5728\u4EFB\u52A1\u660E\u7EC6\u3002</p><button class="primary" ${role !== "operator" ? "disabled" : ""}>\u63D0\u4EA4\u53D1\u5238\u5BA1\u6838</button></form>`;
  }
  function groupForm(id) {
    const g = get("groups", id);
    detail(g ? "\u7EF4\u62A4\u5546\u6237\u7EC4" : "\u521B\u5EFA\u5546\u6237\u7EC4", `<form id="groupForm" class="form-fields"><label>\u5546\u6237\u7EC4\u540D\u79F0<input name="name" required value="${E(g?.name || "")}"></label><div class="checks">${db.merchants.map((m) => `<label><input type="checkbox" name="members" value="${m.id}" ${g?.members.includes(m.id) ? "checked" : ""}>${E(m.id + " " + m.name)}</label>`).join("")}</div><p class="muted">\u7EC4\u6210\u5458\u53D8\u66F4\u540E\uFF0C\u6309\u5F53\u524D\u6709\u6548\u6210\u5458\u5224\u65AD\u6838\u9500\u8303\u56F4\u3002</p><button class="primary">\u4FDD\u5B58\u5546\u6237\u7EC4</button></form>`);
    $("#groupForm").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      if (change("group", { id, name: f.get("name"), members: f.getAll("members") })) {
        $("#detail").close();
        render();
      }
    };
  }
  function redeemForm() {
    detail("\u5546\u6237\u6D88\u8D39\u6838\u9500", `<form id="redeemForm" class="form-fields"><p>\u5F53\u524D\u6536\u94F6\u5C97\u4F4D\uFF1AM0001\u3002\u6D3B\u52A8\u9700\u5305\u542B\u8BE5\u5546\u6237\u6216\u5176\u6240\u5C5E\u5546\u6237\u7EC4\u3002</p><label>\u7535\u5B50\u5238\u7F16\u53F7<input name="coupon" required></label><label>\u5546\u6237\u8BA2\u5355\u53F7<input name="order" required></label><label>\u8BA2\u5355\u91D1\u989D\uFF08\u5143\uFF09<input name="amount" type="number" min="0.01" step="0.01" required></label><button class="primary">\u786E\u8BA4\u6838\u9500</button></form>`);
    $("#redeemForm").onsubmit = (e) => {
      e.preventDefault();
      if (change("redeem", { ...Object.fromEntries(new FormData(e.target)), merchant: "M0001" })) {
        $("#detail").close();
        render();
        toast("\u6838\u9500\u6210\u529F\uFF0C\u6D41\u6C34\u5DF2\u751F\u6210");
      }
    };
  }
  function body() {
    if (page === "dashboard") return dashboard();
    if (page === "create") return activityForm();
    if (["activities", "reviews"].includes(page)) return list(page === "reviews" ? db.activities.filter((a) => a.status === "\u5F85\u590D\u6838") : db.activities, ["\u6D3B\u52A8\u7F16\u53F7", "\u6D3B\u52A8\u540D\u79F0 / \u51FA\u8D44\u65B9", "\u603B\u9884\u7B97", "\u4F7F\u7528\u671F", "\u72B6\u6001", "\u64CD\u4F5C"], (a) => [E(a.id), E(a.name) + "<small>" + E(a.sponsor) + "</small>", money(a.budget), E(a.from) + "<br>" + E(a.to), badge(a.status), b("\u89C4\u5219\u8BE6\u60C5", "activity-detail", a.id) + (a.status === "\u5F85\u590D\u6838" ? pending("activity-review", a.id) : a.status === "\u5DF2\u9000\u56DE" ? b("\u4FEE\u6539\u91CD\u63D0", "edit-activity", a.id, role !== "operator") : "")], page === "activities" ? `<a class="btn primary" href="#create" data-action="new-activity">\u521B\u5EFA\u8425\u9500\u6D3B\u52A8</a>` : "");
    if (page === "issue") return issueForm();
    if (page === "tasks") return list(db.tasks, ["\u4EFB\u52A1\u7F16\u53F7", "\u6D3B\u52A8 / \u5238\u522B", "\u7533\u8BF7\u91CF", "\u6210\u529F / \u5931\u8D25", "\u72B6\u6001", "\u64CD\u4F5C"], (t) => [E(t.id), E(t.activity) + "<small>" + E(t.tier) + "</small>", t.mobiles.length, t.success + " / " + t.failed, badge(t.status), b("\u660E\u7EC6", "task-detail", t.id) + (t.status === "\u5F85\u5BA1\u6838" ? pending("issue-review", t.id) : "")], '<a class="btn" href="#issue">\u65B0\u5EFA\u53D1\u5238\u7533\u8BF7</a>');
    if (page === "coupons") return list(db.coupons, ["\u5238\u7F16\u53F7", "\u6D3B\u52A8 / \u5238\u522B", "\u624B\u673A\u53F7", "\u9762\u989D", "\u72B6\u6001", "\u9886\u7528\u65E5\u671F"], (c) => [E(c.id), E(c.activity) + "<small>" + E(c.tier) + "</small>", E(c.mobile), money(c.amount), badge(c.status), c.date]);
    if (page === "users") {
      const users = [...new Set(db.coupons.map((c) => c.mobile))].map((m) => ({ mobile: m, count: db.coupons.filter((c) => c.mobile === m).length, used: db.coupons.filter((c) => c.mobile === m && c.status === "\u5DF2\u6838\u9500").length }));
      return list(users, ["\u7528\u6237\u624B\u673A\u53F7", "\u6301\u6709\u5238\u6570", "\u5DF2\u6838\u9500", "\u8D26\u6237\u8303\u56F4"], (u) => [u.mobile, u.count, u.used, "\u7535\u5B50\u5238\u6743\u76CA\u8BB0\u5F55\uFF1B\u4E0D\u63D0\u4F9B\u771F\u5B9E\u73B0\u91D1\u8D26\u6237"]);
    }
    if (page === "transactions") return list(db.transactions.filter((t) => role !== "cashier" || t.merchant === "M0001"), ["\u6838\u9500\u6D41\u6C34", "\u5546\u6237\u8BA2\u5355", "\u5546\u6237", "\u8BA2\u5355\u91D1\u989D / \u5238\u989D", "\u4EA4\u6613\u65E5", "\u64CD\u4F5C"], (t) => [E(t.id), E(t.order), E(name("merchants", t.merchant)), money(t.amount) + " / " + money(t.discount), t.date, b("\u5173\u8054\u5238", "tx-detail", t.id) + b("\u7533\u8BF7\u9000\u5238", "refund", t.id, role !== "operator" || !!t.refunded || db.refunds.some((r) => r.tx === t.id && r.status === "\u5F85\u5BA1\u6838"))], b("\u6D88\u8D39\u6838\u9500", "redeem", "", role !== "cashier"));
    if (page === "refunds") return `<p class="muted">\u5F53\u524D\u516C\u5F00\u6F14\u793A\u5C55\u793A\u5168\u989D\u9000\u5238\uFF1A\u7533\u8BF7\u3001\u72EC\u7ACB\u590D\u6838\u3001\u539F\u5238\u6807\u8BB0\u9000\u56DE\u53CA\u8865\u53D1\u5173\u8054\u3002\u624B\u7EED\u8D39\u4E0D\u8FD4\u8FD8\uFF0C\u9000\u6B3E\u6309\u5B8C\u6210\u6708\u4EFD\u51B2\u51CF\u3002</p>` + list(db.refunds, ["\u9000\u6B3E\u7F16\u53F7", "\u539F\u6D41\u6C34", "\u9000\u5238\u91D1\u989D", "\u539F\u56E0", "\u72B6\u6001", "\u64CD\u4F5C"], (r) => [E(r.id), E(r.tx), money(r.amount), E(r.reason), badge(r.status), r.status === "\u5F85\u5BA1\u6838" ? pending("refund-review", r.id) : E(r.completed || "\u2014")]);
    if (page === "merchants" || page === "fees") return list(db.merchants, page === "fees" ? ["\u5546\u6237\u7F16\u53F7", "\u5546\u6237\u540D\u79F0", "\u6838\u9500\u624B\u7EED\u8D39\u7387", "\u8BA1\u8D39\u53E3\u5F84"] : ["\u5546\u6237\u7F16\u53F7", "\u5546\u6237\u540D\u79F0", "\u7701\u5206", "\u72B6\u6001", "\u6240\u5C5E\u5546\u6237\u7EC4"], (m) => page === "fees" ? [m.id, E(m.name), m.fee + "%", "\u6838\u9500\u5238\u989D \xD7 \u8D39\u7387\uFF0C\u5206\u4E3A\u5355\u4F4D\u56DB\u820D\u4E94\u5165\uFF1B\u9000\u5238\u4E0D\u9000\u624B\u7EED\u8D39"] : [m.id, E(m.name), m.province, badge(m.status), E(db.groups.filter((g) => g.members.includes(m.id)).map((g) => g.name).join("\u3001"))]);
    if (page === "groups") return list(db.groups, ["\u5546\u6237\u7EC4\u7F16\u53F7", "\u540D\u79F0", "\u6210\u5458\u6570\u91CF", "\u6210\u5458", "\u64CD\u4F5C"], (g) => [E(g.id), E(g.name), g.members.length, E(g.members.join("\u3001")), b("\u7EF4\u62A4\u6210\u5458", "group", g.id, role !== "operator")], b("\u521B\u5EFA\u5546\u6237\u7EC4", "group", "", role !== "operator"));
    if (page === "settlement") {
      const rows = settlement(db, month);
      return `<form id="monthForm" class="toolbar"><label>\u7ED3\u7B97\u6708\u4EFD<input name="month" type="month" value="${month}" required></label><button class="primary">\u67E5\u8BE2\u8D26\u671F</button></form><p class="muted">\u5E94\u7ED3 = \u6838\u9500\u5238\u989D \u2212 \u5F53\u6708\u5DF2\u5B8C\u6210\u9000\u5238\u989D \u2212 \u6838\u9500\u624B\u7EED\u8D39\u3002\u672A\u7ED3\u675F\u6708\u4EFD\u4EC5\u9884\u89C8\uFF1B\u5DF2\u51FA\u5355\u4FDD\u7559\u660E\u7EC6\u5FEB\u7167\uFF0C\u4E0D\u56E0\u540E\u7EED\u8DE8\u6708\u9000\u6B3E\u6539\u5199\u3002</p>` + table(["\u5546\u6237", "\u6838\u9500\u5238\u989D", "\u9000\u6B3E\u51B2\u51CF", "\u624B\u7EED\u8D39", "\u5E94\u7ED3\u51C0\u989D", "\u64CD\u4F5C"], rows.map((r) => [E(r.name), money(r.gross), money(r.returned), money(r.fee), money(r.net), b("\u51FA\u7ED3\u7B97\u5355", "bill", r.merchant, role !== "operator" || month >= db.day.slice(0, 7) || db.bills.some((b2) => b2.month === month && b2.merchant === r.merchant))]));
    }
    if (page === "bills") return list(db.bills, ["\u7ED3\u7B97\u5355\u53F7", "\u5546\u6237", "\u8D26\u671F", "\u5E94\u7ED3\u51C0\u989D", "\u660E\u7EC6"], (r) => [E(r.id), E(name("merchants", r.merchant)), r.month, money(r.net), b("\u67E5\u770B\u5FEB\u7167", "bill-detail", r.id)]);
    if (page === "audit") return list(db.audit, ["\u8BB0\u5F55\u7F16\u53F7", "\u64CD\u4F5C", "\u6F14\u793A\u5C97\u4F4D", "\u4E1A\u52A1\u5BF9\u8C61", "\u65F6\u95F4"], (r) => [E(r.id), E(r.action), E(r.actor), E(r.target), E(r.date)]);
    if (page === "reports") return `<p class="muted">\u6309\u6D3B\u52A8\u5F52\u96C6\u5DF2\u53D1\u5238\u3001\u6838\u9500\u4E0E\u9000\u5238\u8BB0\u5F55\u3002\u6F14\u793A\u4E0D\u5305\u542B\u771F\u5B9E\u8D44\u91D1\u4F59\u989D\u3001\u6E20\u9053\u5BF9\u8D26\u6587\u4EF6\u6216\u5546\u54C1\u8303\u56F4\uFF1B\u5546\u54C1\u9002\u7528\u89C4\u5219\u4E0D\u5728\u672C\u6B21\u516C\u5F00\u4EA4\u4E92\u8303\u56F4\u3002</p>` + list(db.activities, ["\u6D3B\u52A8\u540D\u79F0", "\u53D1\u5238\u91CF", "\u6838\u9500\u91CF", "\u7D2F\u8BA1\u6838\u9500\u5238\u989D", "\u5DF2\u5B8C\u6210\u9000\u5238\u989D"], (a) => {
      const tx = db.transactions.filter((t) => t.activity === a.id);
      return [E(a.name), db.coupons.filter((c) => c.activity === a.id && !c.source).length, tx.length, money(tx.reduce((s, t) => s + t.discount, 0)), money(tx.reduce((s, t) => s + t.refunded, 0))];
    });
    return "";
  }
  function render() {
    document.querySelectorAll("nav a").forEach((a) => {
      a.removeAttribute("aria-current");
      if (a.dataset.page === page) a.setAttribute("aria-current", "page");
    });
    $("#view").innerHTML = `<div class="page-header"><h1>${E(title())}</h1></div>` + body();
    if (page === "create") {
      const f = $("#activityForm");
      const prior = editing ? get("activities", editing) : null;
      f.elements.dailyLimit.value = prior?.dailyLimit || 0;
      if (prior) {
        for (const [k, v] of Object.entries({ name: prior.name, sponsor: prior.sponsor, budget: prior.budget / 100, startsAt: prior.from.slice(0, 10) + "T00:00", endsAt: prior.to.slice(0, 10) + "T23:59", planJson: JSON.stringify(prior.plan) })) f.elements[k].value = v;
      }
      window.initCouponPlan();
      f.onsubmit = (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(f));
        if (change("activity", { ...v, id: editing, from: v.startsAt, to: v.endsAt, dailyLimit: Number(v.dailyLimit), plan: JSON.parse(v.planJson) })) {
          editing = null;
          location.hash = "activities";
          toast("\u5DF2\u63D0\u4EA4\uFF0C\u5207\u6362\u590D\u6838\u8FD0\u8425\u540E\u5BA1\u6838");
        }
      };
    }
    if (page === "issue") {
      window.initCouponPlan();
      $("#issueForm").onsubmit = (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        if (change("issue", { activity: f.get("activityCode"), tier: f.get("tierCode"), mobiles: f.get("mobiles") })) {
          location.hash = "tasks";
          toast("\u5DF2\u63D0\u4EA4\u53D1\u5238\u7533\u8BF7\uFF0C\u9700\u53E6\u4E00\u4F4D\u8FD0\u8425\u5BA1\u6838");
        }
      };
    }
    if ($("#filters")) $("#filters").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      keyword = f.get("keyword");
      status = f.get("status");
      number = 1;
      render();
    };
    if ($("#pageSize")) $("#pageSize").onchange = (e) => {
      size = Number(e.target.value);
      number = 1;
      render();
    };
    if ($("#monthForm")) $("#monthForm").onsubmit = (e) => {
      e.preventDefault();
      month = new FormData(e.target).get("month");
      render();
    };
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el || el.disabled) return;
    const action = el.dataset.action, id = el.dataset.id;
    if (action === "new-activity") {
      editing = null;
    } else if (action === "clear") {
      keyword = status = "";
      number = 1;
      render();
    } else if (action === "prev" || action === "next") {
      number += action === "next" ? 1 : -1;
      render();
    } else if (action === "edit-activity") {
      editing = id;
      location.hash = "create";
    } else if (action === "group") groupForm(id);
    else if (action === "redeem") redeemForm();
    else if (action.startsWith("approve:") || action.startsWith("reject:")) reviewForm(action.split(":")[1], id, action.startsWith("approve:"));
    else if (action === "activity-detail") {
      const a = get("activities", id);
      detail("\u6D3B\u52A8\u89C4\u5219 \xB7 " + a.name, `<p>${E("V" + a.version + " \xB7 " + (a.reason || "\u6D3B\u52A8\u89C4\u5219\u6309\u590D\u6838\u901A\u8FC7\u7248\u672C\u6267\u884C\u3002"))}</p><div id="planSummary" data-plan="${E(JSON.stringify(a.plan))}"></div><template id="merchantOptions">${[...db.merchants.map((m) => ["M:" + m.id, m.name]), ...db.groups.map((g) => ["G:" + g.id, g.name])].map(([id2, n]) => `<option value="${id2}">${E(n)}</option>`).join("")}</template>`);
      window.initCouponPlan();
    } else if (action === "task-detail") {
      const t = get("tasks", id);
      detail("\u53D1\u5238\u6267\u884C\u660E\u7EC6", facts({ "\u4EFB\u52A1\u7F16\u53F7": t.id, "\u6D3B\u52A8": t.activity, "\u5238\u522B": t.tier, "\u5BA1\u6838\u610F\u89C1": t.reason || "\u5F85\u5BA1\u6838" }) + table(["\u624B\u673A\u53F7", "\u6267\u884C\u7ED3\u679C"], t.details.map((r) => [E(r.mobile), E(r.result)])));
    } else if (action === "tx-detail") {
      const t = get("transactions", id);
      detail("\u5173\u8054\u5238\u4E0E\u6838\u9500\u6D41\u6C34", facts({ "\u6838\u9500\u6D41\u6C34": t.id, "\u539F\u5238": t.coupon, "\u6D3B\u52A8": t.activity, "\u5546\u6237": t.merchant, "\u6838\u9500\u5238\u989D": money(t.discount), "\u5DF2\u9000\u5238\u989D": money(t.refunded), "\u624B\u7EED\u8D39": money(t.fee) }));
    } else if (action === "refund") {
      detail("\u7533\u8BF7\u5168\u989D\u9000\u5238", `<form id="refundForm" class="form-fields"><p>\u539F\u6838\u9500\u6D41\u6C34 ${E(id)}\u3002\u5BA1\u6838\u540E\u539F\u5238\u6807\u8BB0\u9000\u56DE\u5E76\u751F\u6210\u53EF\u8FFD\u6EAF\u7684\u8865\u53D1\u5238\u3002</p><label>\u9000\u5238\u539F\u56E0<textarea name="reason" required maxlength="300"></textarea></label><button class="primary">\u63D0\u4EA4\u9000\u6B3E\u5BA1\u6838</button></form>`);
      $("#refundForm").onsubmit = (e2) => {
        e2.preventDefault();
        if (change("refund", { id, reason: new FormData(e2.target).get("reason") })) {
          $("#detail").close();
          location.hash = "refunds";
          render();
        }
      };
    } else if (action === "bill") {
      if (change("bill", { merchant: id, month })) {
        toast("\u7ED3\u7B97\u5355\u4E0E\u8D26\u671F\u660E\u7EC6\u5FEB\u7167\u5DF2\u751F\u6210");
        render();
      }
    } else if (action === "bill-detail") {
      const r = get("bills", id);
      detail("\u7ED3\u7B97\u5355\u5FEB\u7167", facts({ "\u7ED3\u7B97\u5355": r.id, "\u8D26\u671F": r.month, "\u5E94\u7ED3\u51C0\u989D": money(r.net) }) + table(["\u4E1A\u52A1\u7F16\u53F7", "\u7C7B\u578B", "\u5238\u989D\u53D8\u52A8", "\u624B\u7EED\u8D39"], r.rows.map((t) => [E(t.id), t.event, money(t.amount), money(t.fee)])));
    }
  });
  $("#closeDialog").onclick = () => $("#detail").close();
  $("#role").onchange = (e) => {
    role = e.target.value;
    render();
  };
  $("#menuToggle").onclick = () => document.body.classList.toggle("expanded");
  function navigate() {
    page = location.hash.slice(1) || "dashboard";
    if (!nav.some((n) => n[1] === page) && page !== "create") page = "dashboard";
    keyword = status = "";
    number = 1;
    render();
    window.scrollTo(0, 0);
  }
  addEventListener("hashchange", navigate);
  navigate();
})();
