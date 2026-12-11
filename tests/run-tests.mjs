// 酸鹼判讀與拍照讀值的回歸測試：node tests/run-tests.mjs
// 直接從 index.html 抽出 AcidBaseCard 的計算區段與 OCR 解析函式來跑，
// 測的就是網頁實際執行的同一段程式碼，不另外維護一份副本。
import fs from 'fs';
import vm from 'vm';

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
function between(from, a, b) {
  const i = src.indexOf(a, from), j = src.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('找不到區段：' + a);
  return { text: src.slice(i, j), end: j };
}
const fnStart = src.indexOf('function AcidBaseCard(');
const blockA = between(fnStart, "  const isVen = sample === 'ven';", '  useImported(imported, {');
const blockB = between(blockA.end, '  const nPH = parseFloat(pH) || 0;', '  return /*#__PURE__*/React.createElement(CalcCard, {');
const helpers = [src.match(/\nconst nf = [^\n]+\n/)[0], src.match(/\nconst fill = [^\n]+\n/)[0]].join('');
const engineCode = `${helpers}
${grabConst('AB_REF')}
${grabConst('AB_S')}
${grabConst('AB_X')}
globalThis.abEngine = function (inp) {
  const str = v => v === undefined || v === null || v === '' ? '' : String(v);
  const w = +inp.w || 0, species = inp.species || 'dog';
  const pH = str(inp.ph), paco2 = str(inp.pco2), hco3In = str(inp.hco3), beIn = str(inp.be);
  const na = str(inp.na), k = str(inp.k), cl = str(inp.cl), alb = str(inp.alb), lac = str(inp.lac), phos = str(inp.phos);
  const po2 = str(inp.po2), so2 = '', fio2 = '0.21', patm = '760', course = 'auto', sample = inp.sample || 'art', target = '15', prod = '0.83';
  const S = AB_S.zh, X = AB_X.zh, R = AB_REF[species];
  const t = key => ({ dog: '犬', cat: '貓', rabbit: '兔' })[key] || key;
${blockA.text}${blockB.text}  return { primary, compVerdict, effCourse, acidType, hasDelta, deltaRatio, verdict, needStewart, S };
};`;
const E = {};
vm.createContext(E);
vm.runInContext(engineCode, E);

const a = src.indexOf('const LAB_ANALYTES = ['), b = src.indexOf('let __tessPromise = null;');
const O = {};
vm.createContext(O);
vm.runInContext(src.slice(a, b) + ';globalThis.parse = parseLabText; globalThis.extract = extractNumber;', O);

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

console.log(failed ? `\n${failed} 項失敗` : '\n全部通過');
process.exit(failed ? 1 : 0);
