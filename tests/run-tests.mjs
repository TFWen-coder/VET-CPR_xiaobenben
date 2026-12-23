// 酸鹼判讀與拍照讀值的回歸測試：node tests/run-tests.mjs
// 直接從 index.html 抽出 AcidBaseCard 的計算區段與 OCR 解析函式來跑，
// 測的就是網頁實際執行的同一段程式碼，不另外維護一份副本。
import fs from 'fs';
import vm from 'vm';
import crypto from 'crypto';

const here = new URL('.', import.meta.url);
const src = fs.readFileSync(new URL('../index.html', here), 'utf8');
let failed = 0;
const fail = msg => { failed++; console.log('  ✗ ' + msg); };

// ── 抽取 ─────────────────────────────────────────────────
function grabConst(name) {
  const start = src.indexOf(`\nconst ${name} = `);
  if (start < 0) throw new Error('找不到 const ' + name);
  const end = /\n\}\]?;[ \t]*\n/g;
  end.lastIndex = start + 1;
  const m = end.exec(src);
  return src.slice(start + 1, m.index + m[0].length - 1);
}
function grabFn(name) {
  const i = src.indexOf(`\nfunction ${name}(`), j = src.indexOf('\n}\n', i);
  if (i < 0 || j < 0) throw new Error('找不到函式 ' + name);
  return src.slice(i + 1, j + 3);
}
function between(from, a, b) {
  const i = src.indexOf(a, from), j = src.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('找不到區段：' + a);
  return { text: src.slice(i, j), end: j };
}
const fnStart = src.indexOf('function AcidBaseCard(');
const blockA = between(fnStart, "  const isVen = sample === 'ven';", "  const [target, setTarget] = useInput(");
const blockB = between(blockA.end, '  const nPH = parseFloat(pH) || 0;', '  return /*#__PURE__*/React.createElement(CalcCard, {');
const helpers = [src.match(/\nconst nf = [^\n]+\n/)[0], src.match(/\nconst fill = [^\n]+\n/)[0]].join('');
const engineCode = `${helpers}
${grabConst('AB_REF')}
${grabConst('AB_S')}
${grabConst('AB_X')}
${grabFn('abRanges')}
globalThis.abEngine = function (inp) {
  const str = v => v === undefined || v === null || v === '' ? '' : String(v);
  const w = +inp.w || 0, species = inp.species || 'dog';
  const pH = str(inp.ph), paco2 = str(inp.pco2), hco3In = str(inp.hco3), beIn = str(inp.be);
  const na = str(inp.na), k = str(inp.k), cl = str(inp.cl), alb = str(inp.alb), lac = str(inp.lac), phos = str(inp.phos);
  const po2 = str(inp.po2), so2 = '', fio2 = '0.21', patm = '760', course = 'auto', sample = inp.sample || 'art', target = '15', prod = '0.83';
  const S = AB_S.zh, X = AB_X.zh, R0 = AB_REF[species], labRef = inp.ref || null;
  const t = key => ({ dog: '犬', cat: '貓', rabbit: '兔' })[key] || key;
${blockA.text}${blockB.text}  return { RG, R, refUsed, refShifted, refOdd, expVal, hasMetAcid, primary, compVerdict, effCourse, acidType, hasDelta, deltaRatio, verdict, why, needStewart, S };
};`;
const E = {};
vm.createContext(E);
vm.runInContext(engineCode, E);

const a = src.indexOf('const LAB_ANALYTES = ['), b = src.indexOf('let __tessPromise = null;');
const O = {};
vm.createContext(O);
vm.runInContext(src.slice(a, b) + ';globalThis.parse = parseLabText; globalThis.extract = extractNumber; globalThis.cross = crossCheckLab; globalThis.merge = mergeLabReads; globalThis.needFallback = labNeedFallback; globalThis.settle = settleZoom; globalThis.zoomRow = zoomRow; globalThis.shapes = zoomShapes; globalThis.analytes = LAB_ANALYTES; globalThis.across = pickAcrossReports; globalThis.dropNoise = dropNoise;', O);

// ── 1. 酸鹼判讀 vs 手算答案 ───────────────────────────────
const C = JSON.parse(fs.readFileSync(new URL('acidbase-cases.json', here), 'utf8'));
let ok = 0, n = 0;
console.log('1. 酸鹼判讀（教科書式算例）');
for (const c of C.cases) {
  const r = E.abEngine({ species: c.species, sample: c.sample, ...c.values });
  const S = r.S, cv = r.compVerdict;
  const got = {
    primary: r.primary,
    comp: cv === '' ? null : cv === S.s3ok ? 'ok' : cv === S.s3hi ? 'resp-acid' : cv === S.s3lo ? 'resp-alk' : cv === S.s3hiM ? 'met-alk' : cv === S.s3loM ? 'met-acid' : '?',
    course: r.primary === 'respAcid' || r.primary === 'respAlk' ? r.effCourse : null,
    acidType: r.acidType,
    delta: r.hasDelta ? (r.deltaRatio < 0.8 ? 'low' : r.deltaRatio > 2 ? 'high' : 'mid') : null,
    verdict: r.verdict,
    stewart: r.needStewart
  };
  for (const k of C.items) {
    n++;
    if (got[k] === c.key[k]) ok++;
    else fail(`${c.id} ${k}：預期 ${c.key[k]}，實際 ${got[k]}（${c.history}）`);
  }
}
console.log(`  ${ok}/${n} 項一致`);

// ── 2. OCR 解析：容易出錯的單行 ──────────────────────────
console.log('2. 拍照讀值：單行解析');
const LINES = [
  ['HCO3-     34.0 mmol/L   20-24 H', false, 34],
  ['HCO3- 11.0 mmol/L 18-23 L', false, 11],
  ['HCO3-34.0', false, 34],
  ['pCO2 46.0 mmHg 35-45 H', false, 46],
  ['Na+ 143 mmol/L 140-154', false, 143],
  ['Cl- 97 mmol/L 105-115 L', false, 97],
  ['K+ 2.9 mmol/L 3.6-5.6 L', false, 2.9],
  ['BE(ecf) -16.8 mmol/L', true, -16.8],
  ['BE +10.0 mmol/L', true, 10],
  ['Lac 1.4 mmol/L 0.5-2.5', false, 1.4]
];
for (const [line, signed, want] of LINES) {
  const v = O.extract(line, signed);
  if (v !== want) fail(`「${line}」預期 ${want}，實際 ${v}`);
}
console.log(`  ${LINES.length - LINES.filter(([l, s, w]) => O.extract(l, s) !== w).length}/${LINES.length} 行正確`);

// ── 3. OCR 解析：模擬報告的辨識文字 ───────────────────────
console.log('3. 拍照讀值：21 張模擬報告（Tesseract 辨識文字）');
const F = JSON.parse(fs.readFileSync(new URL('ocr-fixtures.json', here), 'utf8'));
let fOk = 0, fWrong = 0, fMiss = 0;
for (const fx of F.fixtures) {
  const vals = {};
  for (const r of O.parse(fx.text)) vals[r.key] = r.value;
  for (const [k, t] of Object.entries(fx.truth)) {
    if (vals[k] === undefined) fMiss++;
    else if (Math.abs(vals[k] - t) < 1e-6) fOk++;
    else fWrong++;
  }
}
const tot = fOk + fWrong + fMiss, acc = fOk / tot;
console.log(`  讀對 ${fOk}/${tot}（${(100 * acc).toFixed(1)}%），讀錯 ${fWrong}，漏讀 ${fMiss}`);
if (acc < F.minAccuracy) fail(`讀值準確率 ${(100 * acc).toFixed(1)}% 低於下限 ${(100 * F.minAccuracy).toFixed(0)}%`);

// ── 4. 沒有電解質時不可判成低 AG、不可直接建議補鹼 ──────────
console.log('4. 酸鹼判讀：缺電解質');
{
  const r = E.abEngine({ species: 'dog', ph: 7.15, pco2: 30, hco3: 10.3, be: -17 });
  let bad = 0;
  if (r.primary !== 'metAcid') { bad++; fail(`缺電解質：primary 預期 metAcid，實際 ${r.primary}`); }
  if (r.acidType !== null) { bad++; fail(`缺電解質：acidType 預期 null（算不出 AG），實際 ${r.acidType}`); }
  if (r.verdict !== 'caution' || r.why !== r.S.whyNoLytes) { bad++; fail(`缺電解質：補鹼建議預期 caution（請補電解質），實際 ${r.verdict}`); }
  const full = E.abEngine({ species: 'dog', ph: 7.15, pco2: 30, hco3: 10.3, be: -17, na: 145, k: 4, cl: 118, alb: 3 });
  if (full.acidType !== 'normal' || full.why === full.S.whyNoLytes) { bad++; fail(`補上電解質後預期分型 normal、不再要求電解質，實際 ${full.acidType} / ${full.why}`); }
  console.log(`  ${4 - bad}/4 項一致`);
}

// ── 5. OCR 讀值的生理交叉檢查 ──────────────────────────────
console.log('5. 拍照讀值：交叉檢查與 OCR 常見混淆');
{
  const before = failed;
  const keyed = text => Object.fromEntries(O.parse(text).map(r => [r.key, r]));
  const chk = text => { const rows = O.parse(text); return { rows: keyed(text), ...O.cross(rows) }; };
  const T = [];
  const expect = (name, cond) => { T.push(name); if (!cond) fail(name); };
  // O 與 0 混淆
  const z = keyed('pC02 46.0 mmHg\nHC03- 34.0 mmol/L\np02 88 mmHg');
  expect('pC02 → PaCO₂ 46', z.pco2 && z.pco2.value === 46);
  expect('HC03- → HCO₃⁻ 34', z.hco3 && z.hco3.value === 34);
  expect('p02 → PaO₂ 88', z.po2 && z.po2.value === 88);
  // 三者吻合
  let c = chk('pH 7.482\npCO2 46.0 mmHg\nHCO3- 34.0 mmol/L\nBE(ecf) 10.0 mmol/L');
  expect('pH／PaCO₂／HCO₃⁻ 吻合 → ok', c.flags.ph && c.flags.ph.issue === 'ok' && c.flags.hco3.issue === 'ok');
  expect('BE 吻合 → ok', c.flags.be && c.flags.be.issue === 'ok');
  // pH 漏小數點
  c = chk('pH 7482\npCO2 46.0 mmHg\nHCO3- 34.0 mmol/L');
  expect('pH 7482 → 建議 7.482', c.flags.ph && c.flags.ph.issue === 'decimal' && c.flags.ph.suggest === 7.482);
  // HCO₃⁻ 漏小數點
  c = chk('pH 7.15\npCO2 30.0 mmHg\nHCO3- 103 mmol/L');
  expect('HCO₃⁻ 103 → 建議 10.3', c.flags.hco3 && c.flags.hco3.issue === 'decimal' && c.flags.hco3.suggest === 10.3);
  // BE 漏負號
  c = chk('pH 7.15\npCO2 30.0 mmHg\nHCO3- 10.3 mmol/L\nBE 17.0 mmol/L');
  expect('BE 17 → 疑似漏負號，建議 −17', c.flags.be && c.flags.be.issue === 'sign' && c.flags.be.suggest === -17);
  // 三者對不起來
  c = chk('pH 7.15\npCO2 30.0 mmHg\nHCO3- 22.0 mmol/L');
  expect('pH／PaCO₂／HCO₃⁻ 不吻合 → hh', c.flags.ph && c.flags.ph.issue === 'hh');
  // 缺 HCO₃⁻ → 由 pH、PaCO₂ 推算（不勾選由介面負責）
  c = chk('pH 7.482\npCO2 46.0 mmHg');
  expect('缺 HCO₃⁻ → 推算約 34', c.derived.length === 1 && c.derived[0].key === 'hco3' && Math.abs(c.derived[0].value - 34) <= 0.5);
  // 只有 tCO₂ → 拿來頂替但要人確認
  c = chk('pH 7.482\npCO2 46.0 mmHg\nTCO2 35 mmol/L');
  expect('只有 tCO₂ → 標記 tco2', c.rows.hco3 && c.flags.hco3 && c.flags.hco3.issue === 'tco2');
  // 鉀讀成整數
  c = chk('K+ 71 mmol/L');
  expect('K 71 → 疑似小數點，建議 7.1', c.flags.k && c.flags.k.issue === 'decimal' && c.flags.k.suggest === 7.1);
  // 辨識信心低的數字
  const rows = O.parse('Na+ 143 mmol/L\nK+ 4.4 mmol/L\nCl- 110 mmol/L\nLac 1.2 mmol/L', [[{ raw: '143', c: 95 }], [{ raw: '4.4', c: 40 }], [{ raw: '110', c: 96 }], [{ raw: '1.2', c: 94 }]]);
  const f = O.cross(rows).flags;
  expect('信心低的 K → lowconf', f.k && f.k.issue === 'lowconf');
  expect('信心高的 Na → 不標記', !f.na);
  // 整張照片信心低 → 全部要人確認
  const poor = O.parse('Na+ 143 mmol/L\nK+ 4.4 mmol/L', [[{ raw: '143', c: 50 }], [{ raw: '4.4', c: 60 }]]);
  expect('整張信心低 → 全部 lowConf', poor.every(r => r.lowConf));
  // EPOC 系統複製貼上的表格：數值後面直接接區間（-9.3 -5.0~0）、有體溫校正列 pH(T)
  const epoc = [' pH\t 7.319\t 7.350~7.450\t ', ' pCO2\t 30.1\t 35~38\t mmHg', ' pO2\t 27.6\t 85~100\t mmHg', ' pH(T)\t 7.299\t 7.31~7.42\t ',
    ' pCO2(T)\t 32\t 32~49\t mmHg', ' pO2(T)\t 30.5\t 24~48\t mmHg', ' cHCO3-\t 15.5\t 15~23\t mmol /L', ' BE(ecf)\t -10.6\t -5.0~0\t mmol /L',
    ' cSO2\t 47.9\t 90~100\t %', ' Na+\t 142\t 139~150\t mmol /L', ' K+\t 3.9\t 3.4~4.9\t mmol /L', ' Ca++\t 1.33\t 1.12~1.4\t mmol /L',
    ' Cl-\t 113\t 106~127\t mmol /L', ' cTCO2\t 14.9\t 17~25\t mmol /L', ' AGap\t 15\t -15~96\t mmol /L', ' Hct\t 41\t 35~50\t %',
    ' cHgb\t 13.9\t 12~17\t g/dL', ' BE(b)\t -9.3\t -5.0~0\t mmol /L', ' Glu\t 472\t 60~116\t mg / dl', ' Lac\t 1.91\t 0.6~2.90\t mmol /L'].join('\n');
  const ep = keyed(epoc);
  const want = { ph: 7.319, pco2: 30.1, po2: 27.6, hco3: 15.5, be: -10.6, so2: 47.9, na: 142, k: 3.9, cl: 113, lac: 1.91, pcv: 41 };
  for (const [k, v] of Object.entries(want)) expect(`EPOC 貼上 ${k} = ${v}`, ep[k] && ep[k].value === v);
  const epf = O.cross(O.parse(epoc)).flags;
  expect('EPOC 貼上：pH／PaCO₂／HCO₃⁻／BE 全部吻合', ['ph', 'pco2', 'hco3', 'be'].every(k => epf[k] && epf[k].issue === 'ok'));
  expect('EPOC 貼上：PaO₂ 與 SO₂ 合乎氧解離曲線（不標記）', !epf.po2 && !epf.so2);
  // 只有體溫校正列時不可拿來當 pH
  expect('只有 pH(T) → 不讀 pH', !keyed('pH(T) 7.299 7.31~7.42\npHm 7.30')['ph']);
  // PaO₂ 漏小數點：用 SO₂ 驗證並提出建議值
  c = chk('pH 7.329\npO2 426 mmHg\ncSO2 75.2 %');
  expect('PaO₂ 426 → 建議 42.6', c.flags.po2 && c.flags.po2.issue === 'decimal' && c.flags.po2.suggest === 42.6);
  // BE 同時漏負號與小數點（-7.9 → 79）
  c = chk('pH 7.329\npCO2 34.2 mmHg\nHCO3- 18.0 mmol/L\nBE(ecf) 79 mmol/L');
  expect('BE 79 → 建議 −7.9', c.flags.be && c.flags.be.suggest === -7.9);
  // 乳酸 256：25.6 與 2.56 都合理 → 只標記不猜
  c = chk('Lac 256 mmol/L');
  expect('乳酸 256 → 標記但不給建議值', c.flags.lac && c.flags.lac.issue === 'decimal' && c.flags.lac.suggest === undefined);
  // 兩次辨識合併：取三者吻合的組合
  const A = O.parse('pH 7.329\npCO2 342 mmHg\nHCO3- 18.0 mmol/L\nK+ 48 mmol/L'), B = O.parse('pH 7.329\npCO2 34.2 mmHg\nHCO3- 18.0 mmol/L\nK+ 4.8 mmol/L');
  const mg = Object.fromEntries(O.merge([A, B]).map(r => [r.key, r]));
  expect('合併：PaCO₂ 取 34.2（與 pH、HCO₃⁻ 吻合）', mg.pco2.value === 34.2 && !mg.pco2.lowConf);
  expect('合併：K 取有小數點的 4.8，但兩次不一致 → 標低信心', mg.k.value === 4.8 && mg.k.lowConf);
  // 醫院系統翻拍螢幕：標籤帶 (ven)、小數點被讀成空格、常見的誤認標籤
  const h = keyed('pHwen) 7.42\nPO2(ven) 47 0\n$02 77.0\nNe 155.0\nK 3 7');
  expect('pHwen) → pH 7.42', h.ph && h.ph.value === 7.42);
  expect('「47 0」→ PaO₂ 47.0，小數是 0 不算推測', h.po2 && h.po2.value === 47 && !h.po2.lowConf);
  expect('$02 → SO₂ 77', h.so2 && h.so2.value === 77);
  expect('Ne → Na 155，但要人確認', h.na && h.na.value === 155 && h.na.lowConf);
  expect('「K 3 7」→ 3.7（不是 3），要人確認', h.k && h.k.value === 3.7 && h.k.lowConf);
  expect('磚塊式「25. 1」→ PaCO₂ 25.1', (r => r.pco2 && r.pco2.value === 25.1)(keyed('pH pCO2\n7.463 25. 1')));
  expect('磚塊式「Na K / 142 4」不把 4 接成 142.4', (r => r.na && r.na.value === 142 && r.k && r.k.value === 4)(keyed('Na K\n142 4')));
  const be = keyed('0 ll Jl 全 | BE /1RES\n| BE 01');
  expect('選單亂碼的假 BE 標籤 → 改取標籤後面的「01」= 0.1', be.be && be.be.value === 0.1 && be.be.lowConf);
  // 小字截圖同時掉兩個小數點（使用者實際讀到的 pH 742、HCO₃⁻ 231、PaO₂ 470）
  c = chk('pH(ven) 742\nHCO3(ven) 231 mmol/L\nPCO2(ven) 38.0 mmHg\nBE 0.1\nPO2(ven) 470 mmHg\nSO2 77.0 %');
  expect('pH 742＋HCO₃⁻ 231 → 建議 7.42 與 23.1', c.flags.ph && c.flags.ph.suggest === 7.42 && c.flags.hco3 && c.flags.hco3.suggest === 23.1);
  expect('同上：BE 0.1 以建議值驗證 → ok', c.flags.be && c.flags.be.issue === 'ok');
  expect('同上：PaO₂ 470 用建議的 pH 驗證 SO₂ → 建議 47', c.flags.po2 && c.flags.po2.suggest === 47);
  // 兩次都把 HCO₃⁻ 23.1 讀成 231、pH 一次 742 一次 7.42：HCO₃⁻ 差一個小數點即吻合 → pH、PaCO₂ 確定
  const m2 = Object.fromEntries(O.merge([O.parse('pH 742\nPCO2 38.0\nHCO3 231'), O.parse('pH 7.42\nPCO2 38.0\nHCO3 231')]).map(r => [r.key, r]));
  expect('合併：HCO₃⁻ 差小數點時仍確定 pH 7.42（不標低信心）', m2.ph.value === 7.42 && !m2.ph.lowConf && m2.hco3.value === 231);
  // 兩次讀到的 BE 分別是 BE(ecf) 與 BE(b)，都與計算值吻合 → 取 BE(ecf)
  const m3 = Object.fromEntries(O.merge([O.parse('pH 7.329\npCO2 34.2\nHCO3- 18.0\nBE(ecf) -7.9'), O.parse('pH 7.329\npCO2 342\nHCO3- 18.0\nBE(b) -7.0')]).map(r => [r.key, r]));
  expect('合併：BE 取 BE(ecf) −7.9', m3.be.value === -7.9);
  expect('只有 pH 742 → 建議 7.42', (f => f.ph && f.ph.suggest === 7.42)(chk('pH 742').flags));
  expect('補掃：第二次讀到的不到第一次一半才補', O.needFallback([[1, 2, 3, 4], [1]]) && !O.needFallback([[1, 2, 3, 4], [1, 2]]) && O.needFallback([[1, 2], null]));
  console.log(`  ${T.length - (failed - before)}/${T.length} 項正確`);
}

// ── 6. 實拍照片：多次掃描合併 ─────────────────────────────
console.log('6. 拍照讀值：實拍照片與截圖（多次掃描合併）');
{
  const RP = JSON.parse(fs.readFileSync(new URL('ocr-real.json', here), 'utf8'));
  let ok = 0, okq = 0, wrong = 0, miss = 0, tot = 0;
  for (const ph of RP.photos) {
    // passes 是實跑時真正做過的掃描；第三種只在第二種讀到的不到第一種一半時才會有
    const reads = ph.passes.map(p => O.parse(p.text, p.conf));
    if (O.needFallback(reads.slice(0, 2)) !== reads.length > 2) fail(`${ph.id}：補掃的條件與紀錄不符`);
    // 第二輪：每個數值放大重讀的證據（辨識文字、筆畫版型），由同一段程式定出數值
    const zoomed = Object.entries(ph.zoom || {}).map(([k, z]) => {
      const row = reads.map(r => r.find(x => x.key === k)).find(Boolean);
      return row && O.zoomRow(O.analytes.find(a => a.key === k), row, z.first, z.texts, z.shapes);
    }).filter(Boolean);
    const found = O.merge([...reads, zoomed]);
    const { flags } = O.cross(found);
    const got = Object.fromEntries(found.map(r => [r.key, r]));
    for (const [k, v] of Object.entries(ph.truth)) {
      tot++;
      const r = got[k], f = flags[k];
      if (!r) { miss++; continue; }
      const suspect = r.from || !r.inRange || (f && f.issue !== 'ok');
      const right = Math.abs(r.value - v) < 1e-6 || (f && f.suggest !== undefined && Math.abs(f.suggest - v) < 1e-6);
      if (Math.abs(r.value - v) < 1e-6 && !suspect) ok++;
      else if (right) okq++;
      else if (suspect) wrong++;
      else fail(`${ph.id} ${k}：讀成 ${r.value}（實際 ${v}）卻沒有標示`);
    }
  }
  console.log(`  直接可用 ${ok}/${tot}，讀對但需確認 ${okq}，讀錯已標示 ${wrong}，漏讀 ${miss}`);
  if (ok < tot * 0.85) fail(`實拍照片直接可用的比例 ${(100 * ok / tot).toFixed(0)}% 低於 85%`);
}

// ── 6b. 放大重讀：證據不一致時不可標成確定 ─────────────────
{
  console.log('6b. 拍照讀值：放大重讀的判定');
  const A = k => O.analytes.find(a => a.key === k);
  const D = (s, n = 6) => Array(n).fill(s);
  const cases = [
    // [說明, 項目, 放大辨識, 筆畫版型, 第一輪, 預期值, 是否確定]
    ['小數點只有筆畫看到，整數不合理 → 採用', 'k', ['39'], ['D', 'D.D', 'D.D', 'D.D', 'DD'], ['39', '39'], 3.9, true],
    ['並排的 1 少讀，個數不符的不採用', 'cl', ['13', '113'], D('DDD'), ['13', '113'], 113, true],
    ['放大都少讀時，採第一輪個數相符的，但不算確定', 'cl', ['13', '13', '13'], D('DDD'), ['113', '113'], 113, false],
    ['放大沒讀到東西 → 不算確定', 'na', ['', '', ''], D('DDD'), ['142', '142'], 142, false],
    ['放大一次與第一輪兩次相反 → 不算確定', 'hco3', ['15.5'], D('DD.D'), ['19.5', '19.5'], 15.5, false],
    ['放大三次一致、但第一輪不同 → 仍不算確定', 'hco3', ['15.5', '15.5', '15.5'], D('DD.D'), ['19.5', '19.5'], 15.5, false],
    ['高血鉀 7.2 有一次讀成 1.2 → 絕不可標成確定', 'k', ['1.2', '1.2', '1.2'], D('D.D'), ['7.2', '1.2'], 1.2, false],
    ['整數本身合理、只有筆畫看到小數點 → 不加也不算確定', 'na', ['142', '142'], D('DD.D', 2), ['142'], 142, false],
    ['辨識有小數點、筆畫沒有，整數也合理 → 不算確定', 'pcv', ['4.3', '4.3'], D('DD'), ['43'], 4.3, false],
    ['第一輪看過小數點、放大後少一截（20.2 → 20）→ 不算確定', 'pco2', ['20', '20'], D('DD'), ['20.2'], 20, false],
    ['負號', 'be', ['-10.6'], D('-DD.D'), ['-10.6'], -10.6, true],
    ['只讀到一次 → 不算確定', 'na', ['142'], D('DDD'), [], 142, false],
    ['超出合理範圍 → 不算確定', 'cl', ['13', '13'], D('DD'), ['13'], 13, false],
    ['個數都不符 → 沒有結果', 'cl', ['13', '13', '13'], D('DDD'), ['13', '13'], null, false]
  ];
  let ok = 0;
  for (const [name, k, texts, shapes, first, want, sure] of cases) {
    const r = O.settle(A(k), texts, shapes, first);
    if ((r ? r.value : null) === want && !!(r && r.sure) === sure) ok++;
    else fail(`${name}：預期 ${want}${sure ? '（確定）' : ''}，實際 ${r ? r.value + (r.sure ? '（確定）' : '') : null}`);
  }
  // 各次讀到不同數字：標成需確認，並列出其他讀法
  {
    const k = v => [{ key: 'k', value: v, raw: String(v), line: 'K ' + v, inRange: true, min: 1, max: 12, unit: 'mEq/L', lowConf: false }];
    const [m] = O.merge([k(1.9), k(7.9)]);
    const issue = (O.cross([m]).flags.k || {}).issue;
    if (issue === 'lowconf' && [m.value, ...m.others].sort().join() === '1.9,7.9') ok++;
    else fail(`K 讀到 1.9 與 7.9 應列出兩者並請人確認，實際 ${m.value}／${m.others}／${issue}`);
  }
  // 頂替用的 tCO₂ 即使放大核對過，也不可蓋掉真正的 HCO₃⁻
  {
    const h = (v, x) => ({ key: 'hco3', value: v, raw: String(v), line: '', inRange: true, min: 1, max: 60, unit: 'mmol/L', lowConf: false, alt: false, ...x });
    const [m] = O.merge([[h(10.4, { alt: true })], [h(9.1)], [h(10.4, { alt: true, sure: true })]]);
    if (m.value === 9.1 && !m.alt) ok++; else fail(`tCO₂ 不可取代 HCO₃⁻，實際 ${m.value}`);
  }
  // 數筆畫：畫出 3.9、113 的簡化點陣（方塊代替筆畫）
  const draw = blocks => {
    const w = 160, h = 75, v = new Uint8ClampedArray(w * h).fill(255);
    for (const [x, y, bw, bh, c] of blocks) for (let yy = y; yy < y + bh; yy++) for (let xx = x; xx < x + bw; xx++) v[yy * w + xx] = c;
    return { w, h, v };
  };
  const shape = (blocks, seed) => O.shapes(draw(blocks), seed).shapes;
  const shapeCases = [
    ['淡色小數點（3.9）', [[40, 15, 24, 44, 20], [70, 54, 6, 5, 120], [82, 15, 24, 44, 20]], { x0: 40, x1: 105 }, s => s.filter(x => x === 'D.D').length >= 2],
    ['第一輪只框到後兩位的 113', [[30, 15, 8, 44, 20], [48, 15, 8, 44, 20], [62, 15, 24, 44, 20]], { x0: 48, x1: 85 }, s => s.length > 0 && s.every(x => x === 'DDD')],
    ['等寬字型，小數點前後很空（20.2）', [[20, 15, 24, 44, 20], [50, 15, 24, 44, 20], [86, 53, 7, 6, 20], [108, 15, 24, 44, 20]], { x0: 20, x1: 132 }, s => s.length > 0 && s.every(x => x === 'DD.D')],
    ['空隙很大卻看不到點 → 不給版型', [[20, 15, 24, 44, 20], [50, 15, 24, 44, 20], [108, 15, 24, 44, 20]], { x0: 20, x1: 132 }, s => s.length === 0],
    ['遠處的雜點與別欄的字不算進來', [[60, 15, 24, 44, 20], [88, 15, 24, 44, 20], [6, 54, 5, 5, 20], [140, 15, 18, 44, 20]], { x0: 60, x1: 111 }, s => s.length > 0 && s.every(x => x === 'DD')]
  ];
  for (const [name, blocks, seed, good] of shapeCases) {
    const s = shape(blocks, seed);
    if (good(s)) ok++; else fail(`數筆畫：${name}，實際 ${JSON.stringify(s)}`);
  }
  console.log(`  ${ok}/${cases.length + shapeCases.length + 2} 項正確`);
}

// ── 6c. 多張一起讀（EPOC 手持機的 Gases／Chem／Meta 分頁）──────
{
  console.log('6c. 拍照讀值：多份報告合併與雜訊');
  const A = k => O.analytes.find(a => a.key === k);
  const R = (k, v, x) => { const a = A(k); return { key: k, value: v, raw: String(v), line: '', label: '', inRange: v >= a.min && v <= a.max, lowConf: false, alt: false, ...x }; };
  const cases = [
    ['有真正的 HCO₃⁻ 就不用另一頁的 tCO₂', 'hco3', [R('hco3', 17.7), R('hco3', 17, { alt: true }), R('hco3', 17, { alt: true })], 17.7, false],
    ['有 BE(ecf) 就不用另一頁的 BE(b)', 'be', [R('be', -7.2, { label: 'BE(ecf)' }), R('be', -6.3, { label: 'BE(b)' })], -7.2, false],
    ['不合理的 pH 4 是雜訊', 'ph', [R('ph', 7.392), R('ph', 4, { lowConf: true })], 7.392, false],
    ['不合理的 Na 3、23、1 是雜訊', 'na', [R('na', 3), R('na', 144), R('na', 23), R('na', 1)], 144, false],
    ['K 39 可能是漏了小數點的 3.9：仍列為不一致', 'k', [R('k', 2.8), R('k', 39)], 2.8, true],
    ['兩份都合理但不同：取放大核對過的，並標示不一致', 'k', [R('k', 2.8, { sure: true }), R('k', 5.1, { lowConf: true })], 2.8, true],
    ['兩份相同不算不一致', 'cl', [R('cl', 113), R('cl', 113)], 113, false],
    ['只有 tCO₂ 時照用', 'hco3', [R('hco3', 17, { alt: true })], 17, false]
  ];
  let ok = 0;
  for (const [name, k, list, want, conflict] of cases) {
    const r = O.across(A(k), list);
    if (r.value === want && r.conflict === conflict) ok++; else fail(`${name}：預期 ${want}${conflict ? '（不一致）' : ''}，實際 ${r.value}${r.conflict ? '（不一致）' : ''}`);
  }
  const value = (text, k) => (O.parse(text).find(r => r.key === k) || {}).value;
  const lines = [
    ['AGapK 不是鉀', 'K+ 2.8 mmol/L\nAGapK 18 mmol/L', 'k', 2.8],
    ['只有 AGapK 時沒有鉀', 'AGap 15 mmol/L\nAGapK 18 mmol/L', 'k', undefined],
    ['AGap K（被拆開）也不是鉀', 'AGap K 18 mmol/L', 'k', undefined],
    ['圖示雜訊不是鉀', 'iE | hc 1 = | K', 'k', undefined],
    ['pH 讀不清楚時，不可借上一行的 FIO2 21%', 'Temp 37.0C FIO2 21%\\npH 1:939', 'ph', undefined],
    ['數值在括號標籤前面的版面照讀', '38.4 mmol/L (HCO3(art))', 'hco3', 38.4]
  ];
  for (const [name, text, k, want] of lines) { const v = value(text, k); if (v === want) ok++; else fail(`${name}：預期 ${want}，實際 ${v}`); }
  // 兩種讀法都吻合公式時仍要請人確認；換成另一個就對不起來的，才可以放行
  const gas = be => [R('ph', 7.392), R('pco2', 29.2), R('hco3', 17.7), R('be', be, { label: 'BE(ecf)' })];
  for (const [name, x, y, want] of [['BE −7.2 與 −7.7 都吻合 → 確認', -7.2, -7.7, 'lowconf'], ['BE −7.2 與 −1.2 只有一個吻合 → 放行', -7.2, -1.2, 'ok']]) {
    const issue = (O.cross(O.merge([gas(x), gas(y)])).flags.be || {}).issue;
    if (issue === want) ok++; else fail(`${name}，實際 ${issue}`);
  }
  const noise = [R('k', 2, { passes: 1, conf: 17 }), R('na', 144, { passes: 2, conf: 30 }), R('cl', 113, { passes: 1, conf: 92 }), R('lac', 1.2, { passes: 1, conf: 30, sure: true })];
  const kept = O.dropNoise(noise).map(r => r.key).join();
  if (kept === 'na,cl,lac') ok++; else fail(`只讀到一次又極低信心的應丟掉，實際留下 ${kept}`);
  console.log(`  ${ok}/${cases.length + lines.length + 3} 項正確`);
}

// ── 7. CPR 紀錄：復原與給藥註記 ─────────────────────────────
{
  console.log('7. CPR 紀錄：復原與給藥註記');
  const P = {};
  vm.createContext(P);
  vm.runInContext(helpers + between(0, 'const cprRunning = ', '// localStorage 不可用').text
    + ';globalThis.from = cprFromEvents; globalThis.dose = cprDoseText; globalThis.live = cprLive;', P);
  const base = { start: 0, anchor: 0, end: null, sp: 'cat', w: 4.5 };
  const ev = (...a) => a.map(([k, t]) => ({ k, t, d: '' }));
  const S = { doseFor: '以 {sp} {w} kg 計算' };
  const now = Date.now();
  const cases = [
    ['心律檢查開始新 cycle', P.from(base, ev(['start', 0], ['rhythm', 60])).anchor, 60],
    ['復原心律檢查，倒數回到原本的起點', P.from({ ...base, anchor: 60 }, ev(['start', 0])).anchor, 0],
    ['給藥不影響 cycle', P.from(base, ev(['start', 0], ['rhythm', 60], ['epi', 90])).anchor, 60],
    ['ROSC 結束計時', P.from(base, ev(['start', 0], ['rosc', 200])).end, 200],
    ['復原 ROSC 後繼續計時', P.from({ ...base, end: 200 }, ev(['start', 0])).end, null],
    ['復原「再次心停」回到已結束', P.from(base, ev(['start', 0], ['rosc', 200])).end, 200],
    ['體重相同不註明', P.dose(base, { d: '1 mL', w: 4.5, sp: 'cat' }, S, x => x), '1 mL'],
    ['更正體重前的劑量要註明', P.dose(base, { d: '1 mL', w: 4, sp: 'cat' }, S, x => x), '1 mL（以 cat 4 kg 計算）'],
    ['舊版紀錄沒有體重欄位也能顯示', P.dose(base, { d: '1 mL' }, S, x => x), '1 mL'],
    ['剛剛的紀錄視為進行中', P.live({ start: now, end: null, events: [{ k: 'start', t: now }] }), true],
    ['昨天沒按結束的不算', P.live({ start: now - 9e7, end: null, events: [{ k: 'start', t: now - 9e7 }] }), false]
  ];
  let ok = 0;
  for (const [name, got, want] of cases) got === want ? ok++ : fail(`${name}：預期 ${want}，實際 ${got}`);
  console.log(`  ${ok}/${cases.length} 項正確`);
}

// ── 8. 三語文字 ───────────────────────────────────────────
// 執行整份程式的資料常數：英文版不可夾中文、三種語言不可缺漏，
// 文字裡寫「…」分頁的，名稱要真的是現有分頁
{
  console.log('8. 三語文字');
  const js = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  const names = [...js.matchAll(/^const ([A-Z][A-Z0-9_]+) = /gm)].map(m => m[1]);
  const c = {
    React: { createElement: () => null, createContext: () => ({}) }, ReactDOM: { createRoot: () => ({ render() {} }) },
    document: { getElementById: () => ({}), addEventListener() {} }, navigator: {}, addEventListener() {}
  };
  c.window = c;
  vm.createContext(c);
  vm.runInContext(js + '\n;globalThis.__data = {' + names.join(',') + '};', c);
  const D = c.__data, LG = ['zh', 'en', 'ja'];
  const tabKeys = [...js.matchAll(/^    key: '(tab\w+)'/gm)].map(m => m[1]);
  const tabNames = Object.fromEntries(LG.map(l => [l, tabKeys.map(k => D.UI[k][l])]));
  const seen = new Set();
  let n = 0, refs = 0;
  const walk = (v, at, lang) => {
    if (typeof v === 'string') {
      n++;
      if (/[\u4e00-\u9fff]/.test(v) && lang !== 'zh' && lang !== 'ja') fail(`${at} 沒有翻譯：${v.slice(0, 50)}`);
      for (const m of v.matchAll(/「([^」]+)」(?:分頁|タブ)/g)) { refs++; if (!tabNames[lang].includes(m[1])) fail(`${at} 指到不存在的分頁「${m[1]}」`); }
      return;
    }
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    const isLang = LG.some(l => l in v);
    if ('zh' in v) for (const l of LG) if (!(l in v)) fail(`${at} 缺少 ${l}`);
    for (const k of Object.keys(v)) walk(v[k], at + '.' + k, isLang ? k : lang);
  };
  for (const name of names) if (name !== 'LANGS') walk(D[name], name, null);
  if (tabKeys.length !== 9) fail(`分頁數預期 9，實際 ${tabKeys.length}`);
  console.log(`  檢查 ${n} 段文字、${refs} 處分頁名稱`);
}

// ── 9. 排版樣式 ───────────────────────────────────────────
// vendor/tailwind.css 是產生出來的：index.html 用了新的 class 卻沒重跑 tools/build-css.mjs，
// 那個 class 就沒有樣式，在這裡擋下來
{
  console.log('9. 排版樣式');
  const css = fs.readFileSync(new URL('../vendor/tailwind.css', here), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', here), 'utf8');
  const v = crypto.createHash('sha256').update(css).digest('hex').slice(0, 8);
  const hint = '請重跑 node tools/build-css.mjs';
  for (const [f, text] of [['index.html', src], ['sw.js', sw]]) {
    if (!text.includes('vendor/tailwind.css?v=' + v)) fail(`${f} 的 tailwind.css?v= 與檔案內容不符，${hint}`);
    if (text.includes('cdn.tailwindcss.com')) fail(`${f} 仍引用 cdn.tailwindcss.com`);
  }
  const defined = new Set([css, src.match(/<style>([\s\S]*?)<\/style>/)[1]].flatMap(t =>
    [...t.matchAll(/\.((?:\\.|[\w-])+)/g)].map(m => m[1].replace(/\\(.)/g, '$1'))));
  // 程式裡所有字串（含樣板字串的固定部分），逐字挑出長得像 Tailwind class 的
  const js = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  const strings = [...js.matchAll(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`/g)].map(m => m[1] ?? m[2] ?? m[3]);
  const util = /^(?:(?:sm|md|lg|xl|hover|focus|focus-within|active|disabled|print|last|first):)*-?(?:(?:p|m)[xytrbl]?|w|h|min-w|min-h|max-w|max-h|gap|gap-x|gap-y|space-x|space-y|text|bg|border|border-[trbl]|rounded|shadow|grid-cols|col-span|leading|tracking|font|opacity|z|top|bottom|left|right|inset|flex|items|justify|overflow|overflow-[xy]|divide|divide-[xy]|placeholder|accent|ring|duration|rotate|scale|brightness|backdrop-blur|animate|cursor|transition)-(?:\[[^\]]+\]|[a-z0-9./-]+)$/;
  const used = new Set(strings.flatMap(t => t.split(/[\s'"`${}]+/)).filter(x => util.test(x)));
  const missing = [...used].filter(x => !defined.has(x));
  if (used.size < 150) fail(`只找到 ${used.size} 個 class，擷取方式可能失效`);
  if (missing.length) fail(`${missing.length} 個 class 沒有樣式，${hint}：${missing.slice(0, 12).join(' ')}`);
  console.log(`  檢查 ${used.size} 個 class`);
}

// ── 報告上印的參考值 ─────────────────────────────────────
console.log('10. 報告上印的參考值');
{
  let g = 0, m = 0;
  const eq = (name, got, want) => { m++; JSON.stringify(got) === JSON.stringify(want) ? g++ : fail(`${name}：預期 ${JSON.stringify(want)}，實際 ${JSON.stringify(got)}`); };
  const refOf = (line, key) => { const r = O.parse(line).find(x => x.key === key); return r ? [r.value, r.ref] : null; };
  // 單行：數值照舊，區間另外讀出
  eq('pH ~', refOf('pH(ven) 7.42 7.31~7.42', 'ph'), [7.42, [7.31, 7.42]]);
  eq('PCO2 單位在前', refOf('pCO2 34.2 mmHg 32~49 3a', 'pco2'), [34.2, [32, 49]]);
  eq('PCO2 35~38 太窄', refOf('pCO2 34.2 mmHg 35~38 3a', 'pco2'), [34.2, null]);
  eq('HCO3 黏 H', refOf('HCO3- 34.0 mmol/L 20-24 H', 'hco3'), [34, [20, 24]]);
  eq('BE 負下限', refOf('BE(ecf) -7.9 mmol /L -5.0~0', 'be'), [-7.9, [-5, 0]]);
  eq('BE 連字號', refOf('BE (ecf) +10.0 mmol/L -2-2 H', 'be'), [10, [-2, 2]]);
  eq('K 漏小數點', refOf('K+ 4.8 mmol/L 34~49 1', 'k'), [4.8, [3.4, 4.9]]);
  eq('pH 漏小數點', refOf('pH 7.329 7350-745 1816', 'ph'), [7.329, [7.35, 7.45]]);
  eq('Alb 漏小數點', refOf('ALB 3.4 g/dL 23-39', 'alb'), [3.4, [2.3, 3.9]]);
  eq('Alb g/L 一起換算', refOf('ALB 34 g/L 23-39', 'alb'), [3.4, [2.3, 3.9]]);
  // 不合理的不用
  eq('pH 上限讀錯', refOf('pH 7.192 7.27-1.37 L', 'ph'), [7.192, null]);
  eq('區間太窄', refOf('Na+ 142 mmol/L 145-146', 'na'), [142, null]);
  eq('沒印', refOf('Na 144 mmol/L', 'na'), [144, null]);
  eq('tCO2 的區間不給 HCO3', refOf('cTCO2 17.4 mmol/L 17~25', 'hco3'), [17.4, null]);
  // 多次掃描：多數決，平手不用
  const rd = l => O.parse(l);
  const mr = (...ls) => O.merge(ls.map(rd)).find(r => r.key === 'na').ref;
  eq('多數', mr('Na 142 139~150', 'Na 142 139~150', 'Na 142 130~150'), [139, 150]);
  eq('平手', mr('Na 142 139~150', 'Na 142 130~150'), null);

  // 判讀：沒有參考值時與內建完全相同（上面第 1 節已驗證答案不變）
  const base = { species: 'dog', sample: 'art', ph: 7.36, pco2: 34, hco3: 18.5, na: 145, k: 4, cl: 112 };
  eq('內建：HCO3 偏低', E.abEngine(base).primary, 'compensated');
  eq('報告 15–23、PCO2 30–40：正常', E.abEngine({ ...base, ref: { hco3: [15, 23], pco2: [30, 40] } }).primary, 'normal');
  const r1 = E.abEngine({ ...base, ph: 7.2, hco3: 12, ref: { hco3: [15, 23], pco2: [35, 38] } });
  eq('代償仍用生理正常值', Math.round(r1.expVal * 100) / 100, 30);
  // 印 35–45（中點 40）不可以把單純性代謝性酸中毒變成混合型
  const simple = { species: 'dog', sample: 'art', ph: 7.27, pco2: 31, hco3: 14, na: 146, k: 3.6, cl: 110 };
  eq('單純性不變混合', E.abEngine({ ...simple, ref: { ph: [7.35, 7.45], pco2: [35, 45], hco3: [20, 24] } }).compVerdict, E.abEngine(simple).compVerdict);
  // 靜脈：報告印的是靜脈參考值就不再位移；印的是動脈參考值（PO₂ 85–100）仍要位移
  eq('靜脈參考值不位移', E.abEngine({ ...base, sample: 'ven', ref: { ph: [7.31, 7.42], po2: [24, 48] } }).RG.pH, [7.31, 7.42]);
  const v = E.abEngine({ ...base, sample: 'ven', ref: { ph: [7.35, 7.45], pco2: [35, 38], po2: [85, 100] } });
  eq('動脈參考值位移', [v.RG.pH, v.RG.paco2, v.refShifted], [[7.32, 7.42], [40, 43], true]);
  // 沒印的項目：內建值照舊位移
  eq('沒印的項目', v.RG.hco3, [21, 25]);
  // 貓用到人的參考值時提醒
  eq('物種可能設錯', E.abEngine({ ...base, species: 'cat', ref: { hco3: [21, 28], cl: [98, 107] } }).refOdd, ['hco3', 'cl']);
  eq('犬的報告不誤報', E.abEngine({ ...base, ref: { ph: [7.35, 7.45], pco2: [35, 38], hco3: [15, 23], na: [139, 150], cl: [106, 127] } }).refOdd, []);
  // Cl 印 106–127、正常犬 Cl 110：不可變成假的低氯性鹼化
  const nd = { species: 'dog', sample: 'art', ph: 7.39, pco2: 37, hco3: 22, na: 145, k: 4.3, cl: 110 };
  eq('寬的 Cl 區間不移動正常值', E.abEngine({ ...nd, ref: { na: [139, 150], cl: [106, 127] } }).needStewart, E.abEngine(nd).needStewart);
  eq('人的 Cl 區間提醒', E.abEngine({ ...nd, ref: { cl: [98, 107] } }).refOdd, ['cl']);
  console.log(`  ${g}/${m} 項正確`);
}

console.log(failed ? `\n${failed} 項失敗` : '\n全部通過');
process.exit(failed ? 1 : 0);
