// Chạy trong trang (legacy hoặc bản build). Trả về toàn bộ kết quả của engine chấm,
// luật dò và luật sao trên một bộ đầu vào cố định. Không dùng Math.random / Date.now.
() => {
  const out = {};
  const g = (it, r) => { const x = grade(it, r); return [x.ok, x.cause === undefined ? "∅" : x.cause, x.typo === undefined ? "∅" : x.typo]; };

  // ---- grade(): mọi item × đáp án chuẩn, mẫu sai, mọi lựa chọn, vài biến thể gõ ----
  const variants = s => [s, s.toUpperCase(), "  " + s + "  ", s + ".", s.replace(/ /g, "  "),
    s.replace(/n't/g, "nt"), s.replace(/n't/g, " not"), s.replace(/'/g, "’"), s.slice(0, -1), s + "s", ""];
  out.grade = {};
  // duyệt BYID (mọi câu, cùng thứ tự ITEMS gốc) để câu cũ bị ẩn vì lặp (dedup.js) vẫn được kiểm chấm
  const ALL = Object.values(BYID);
  for (const it of ALL) {
    const r = {};
    const keys = it.t === "txt" || it.t === "ord" ? it.ans : [it.ans];
    keys.forEach(k => variants(String(k)).forEach(v => { r["k:" + v] = g(it, v); }));
    (it.pats || []).forEach(([p]) => variants(p).forEach(v => { r["p:" + v] = g(it, v); }));
    (it.opts || []).forEach(o => { r["o:" + o] = g(it, o); });
    if (it.t === "err") ["A", "B", "C", "D"].forEach(l => { r["e:" + l] = g(it, l); });
    if (it.t === "ord") {
      r["ord:tiles"] = g(it, it.tiles.join(" "));
      r["ord:rev"] = g(it, it.tiles.slice().reverse().join(" "));
    }
    r["null"] = g(it, null);
    r["answerText"] = answerText(it);
    out.grade[it.id] = r;
  }

  // ---- norm() / stripCtx() trên bộ chuỗi mẫu ----
  const NS = ["He doesn't go", "He doesnt go", "He DOESN’T go", "I'm fine", "im fine", "I won't", "I wont", "I can't",
    "I cant", "I can not", "She's reading", "She's a girl", "it's", "there's", "we'll", "they've", "you'd", "you're",
    "  Hello,   world!  ", "A–B—C → D…", "shan't", "Don`t", "isn´t", "What's", "mustnt", "shouldnt", "couldnt", "wouldnt",
    "hasnt", "havent", "wasnt", "werent", "didnt", "arent", "(he) goes; ok?", "\"quoted\"", ""];
  out.norm = NS.map(s => [s, norm(s)]);
  out.stripCtx = [];
  for (const it of ALL) if (it.t === "txt" && it.kind === "kp")
    it.ans.forEach(a => out.stripCtx.push([it.id, a, stripCtx(it.q, norm(a))]));

  // ---- classify() / needSecond() / outOf() ----
  const OUTS = ["R", "G", "F", "W", "U"];
  const kps = Object.keys(KPS);
  const btnKp = kps.find(isBtnKP), txtKp = kps.find(k => !isBtnKP(k));
  const probe = (o, typo, cause) => ({ out: o, typo, cause });
  const combos = [];
  for (const a of OUTS) {
    for (const ta of [false, true]) for (const ca of [null, "c"]) combos.push([probe(a, ta, ca)]);
    for (const b of OUTS) for (const tb of [false, true]) combos.push([probe(a, false, "c"), probe(b, tb, null)]);
  }
  out.classify = {};
  for (const kp of [btnKp, txtKp, null]) out.classify[String(kp)] = combos.map(pr => classify(pr, kp));
  out.classifyAll = {};
  kps.forEach(kp => { out.classifyAll[kp] = [isBtnKP(kp), combos.slice(0, 40).map(pr => classify(pr, kp)).join("")]; });
  out.needSecond = {};
  kps.forEach(kp => { out.needSecond[kp] = OUTS.flatMap(o => [false, true].map(t => needSecond({ out: o, typo: t }, kp))); });

  // ---- predict() / plan9() / ledger() trên ~10 state mẫu ----
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const ST = ["VUNG", "AU", "CHUA", "HONG"];
  const T0 = Date.UTC(2026, 11, 7, 12, 0, 0);
  const skills = Object.keys(SKILLS).filter(k => !["WFX", "VOCR", "TUVUNG", "WQ", "LISTEN", "ART"].includes(k));  // 18/12: mục ART (w52) chỉ có ở bản em; 10/12: mục Họ từ, Từ mới chỉ có ở bản em; 14/12: dạng Nghe cũng vậy; bỏ ra để chuỗi ngẫu nhiên giống legacy
  const mk = (i) => {
    const code = ["A6-01", "A6-02", "A6-03", "A6-04", "A6-99"][i % 5];
    const clc = i % 3 === 0;
    const d = { app: "anh6-hk1", v: 2, clc, code, created: T0, where: "nha", attempts: [], kd: null, mastery: {}, flags: [], cool: {} };
    if (i === 0) return d;                                  // chưa dò
    const res = {};
    const list = KP_ORDER.concat(clc ? KP_CLC : []);
    const upto = i === 1 ? Math.floor(list.length / 2) : list.length; // i=1: dò dở
    list.slice(0, upto).forEach((kp, j) => {
      const r = { probes: [{ id: kp + "-01", out: OUTS[Math.floor(rnd() * 5)], typo: rnd() < .2, cause: rnd() < .5 ? "c" : null }] };
      if (i % 2 === 0) r.status = ST[Math.floor(rnd() * 4)];
      res[kp] = r;
    });
    d.kd = { res, queue: list, pos: upto, done: upto === list.length, mainAt: T0 + 3600e3, clcAt: T0 + 7200e3, ended: T0 + 7200e3 };
    for (let k = 0; k < 6 + i * 4; k++) {
      const sk = skills[Math.floor(rnd() * skills.length)];
      d.attempts.push({ id: sk + "-x", s: sk, first: rnd() < .6, ts: T0 + k * 60e3 });
    }
    KP_ORDER.forEach(kp => { if (rnd() < .2) d.mastery[kp] = { streak: 3, mastered: T0, stage: 1, due: T0 + 86400e3 }; });
    d.starLog = [];
    for (let k = 0; k < i * 3; k++) d.starLog.push({ t: T0 + Math.floor(k / 4) * 86400e3 + k * 3600e3 - 11 * 3600e3, n: 1 + Math.floor(rnd() * 3), why: "w" + k, key: "k" + k });
    d.redeem = i > 4 ? [{ id: "so-be", stars: 10, status: "cho", t: T0 }, { id: "x", stars: 5, status: "huy", t: T0 }] : [];
    return d;
  };
  const saved = S;
  out.states = [];
  for (let i = 0; i < 12; i++) {
    const d = mk(i);
    S = d;
    const L = ledger(JSON.parse(JSON.stringify(d)));
    let p9 = null;
    try { p9 = plan9(); } catch (e) { p9 = "ERR " + e.message; }
    out.states.push({ i, predict: predict(d), ledger: L, plan9: p9 });
  }
  S = saved;
  out.counts = { items: ALL.length, kps: kps.length, passages: Object.keys(PASSAGES).length };
  return out;
}
