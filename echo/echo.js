// 犬貓心臟超音波：圖、切面、測量與換算。數值出處見 REFS。
{
const $ = id => document.getElementById(id);

// ── 出處 ──
const REFS = {
  keene: ['Keene BW 等. ACVIM consensus guidelines for the diagnosis and treatment of myxomatous mitral valve disease in dogs. J Vet Intern Med 2019;33:1127–1140', '10.1111/jvim.15488'],
  luis: ['Luis Fuentes V 等. ACVIM consensus statement guidelines for the classification, diagnosis, and management of cardiomyopathies in cats. J Vet Intern Med 2020;34:1062–1077', '10.1111/jvim.15745'],
  reinero: ['Reinero C 等. ACVIM consensus statement guidelines for pulmonary hypertension in dogs. J Vet Intern Med 2020;34:549–573', '10.1111/jvim.15725'],
  esser: ['Esser LC 等. Left ventricular M-mode prediction intervals in 7651 dogs: population-wide and selected breed-specific values. J Vet Intern Med 2020;34:2242–2252', '10.1111/jvim.15914'],
  visser: ['Visser LC 等. Echocardiographic quantitation of left heart size and function in 122 healthy dogs. J Vet Intern Med 2019;33:1909–1920', '10.1111/jvim.15562'],
  wess: ["Wess G 等. Echocardiographic reference intervals for LV volumes using Simpson's method of discs in 1331 dogs. J Vet Intern Med 2021;35:724–738", '10.1111/jvim.16089'],
  holler: ['Holler PJ, Wess G. Sphericity index and E-point-to-septal-separation (EPSS) to diagnose dilated cardiomyopathy in Doberman Pinschers. J Vet Intern Med 2014;28:123–129', '10.1111/jvim.12242'],
  hagg: ['Häggström J 等. Effect of body weight on echocardiographic measurements in 19,866 pure-bred cats. J Vet Intern Med 2016;30:1601–1611', '10.1111/jvim.14569'],
  rv: ['Feldhütter EK 等. Echocardiographic reference intervals for right ventricular indices in healthy dogs. J Vet Intern Med 2022;36:8–19', '10.1111/jvim.16331'],
  mapse: ['Spalla I 等. Mitral annular plane systolic excursion and tricuspid annular plane systolic excursion in cats with hypertrophic cardiomyopathy. J Vet Intern Med 2017;31:691–699', '10.1111/jvim.14697'],
  rohr: ['Rohrbaugh MN 等. Detection of congestive heart failure by Doppler echocardiography in cats with hypertrophic cardiomyopathy. J Vet Intern Med 2020;34:1091–1101', '10.1111/jvim.15777'],
  vac: ['Osuga T 等. Echocardiographic estimation of left ventricular-arterial coupling in dogs with myxomatous mitral valve disease. J Vet Intern Med 2021;35:78–87', '10.1111/jvim.16028'],
  pug: ['Wiegel PS 等. Reference ranges for standard-echocardiography in pugs. BMC Vet Res 2022;18:282', '10.1186/s12917-022-03348-8'],
  ast: ['Vezzosi T 等. Reference intervals for transthoracic echocardiography in the American Staffordshire Terrier. J Vet Med Sci 2021;83:656–660', '10.1292/jvms.20-0622'],
  ecv: ['Fries RC 等. Cardiac extracellular volume fraction in cats with preclinical hypertrophic cardiomyopathy. J Vet Intern Med 2021;35:812–822', '10.1111/jvim.16067']
};

// ── 影像：檔名 → 圖說、出處、DOI ──
const IMG = {
  'lax4-es': ['右胸骨旁長軸四腔，收縮末期。RAD 與 LAD 為左右心房徑的量法。', 'Sankisov 等 2024', '10.1111/jvim.17159'],
  'lax4-ed': ['同一切面，舒張末期。由上而下量 RV 壁、RV 徑、LV 徑與 LV 後壁。', 'Sankisov 等 2024', '10.1111/jvim.17159'],
  'lax-ao': ['右胸骨旁長軸 LVOT 切面。AoD 量在瓣葉全開時的兩側附著點之間。', 'Sankisov 等 2024', '10.1111/jvim.17159'],
  'sax-pap': ['右胸骨旁短軸，乳突肌上緣。LV 應接近正圓，兩側乳突肌對稱。', 'Sankisov 等 2024', '10.1111/jvim.17159'],
  'ap4-es': ['左心尖四腔，收縮末期。中隔大致垂直，左心在畫面右側。', 'Sankisov 等 2024', '10.1111/jvim.17159'],
  'ap4-fac': ['左心尖四腔描繪 RV 面積：A 收縮期、B 舒張期。FAC＝（舒張面積 − 收縮面積）÷ 舒張面積。', 'Petchdee 等 2022', '10.3389/fvets.2021.789137'],
  mmvd: ['犬 MMVD，右胸骨旁長軸。二尖瓣葉增厚並脫垂進入左心房。', 'Menciotti 與 Borgarelli 2017', '10.3390/vetsci4040047'],
  'dog-laao': ['犬 LA/Ao：左為健康犬（原文 1.60），右為患病犬（1.94）。健康犬也可能落在 1.6 附近，不能只靠單一數字。', 'Yatbantoong 等 2026', '10.5455/javar.2026.m1055'],
  'cat-laao': ['貓 LA/Ao：左為正常 1.15，右為 HCM 表型合併左房擴大 1.69。', 'El Atmani 等 2026', '10.3390/ani16121802'],
  'cat-lad': ['貓長軸左房徑，收縮末期：正常 11.9 mm，擴大 17.24 mm。', 'El Atmani 等 2026', '10.3390/ani16121802'],
  'cat-wall-lax': ['貓長軸壁厚，舒張末期取最厚處。左正常（4.5／4.7 mm），右肥厚（5.9／6.4 mm）。', 'El Atmani 等 2026', '10.3390/ani16121802'],
  'cat-wall-sax': ['貓短軸壁厚：左正常（4.3／4.2 mm），右肥厚（7.4／7.7 mm）。避開乳突肌。', 'El Atmani 等 2026', '10.3390/ani16121802'],
  mmode: ['短軸 2D 與 M-mode 的 LVIDd（黃）與 LVIDs（藍）。游標要穿過 LV 正中央。', 'Kawai 等 2026', '10.3390/ani16081249'],
  'mm-normal': ['健康犬 M-mode：LVIDd 26.9 mm、LVIDs 16.2 mm，FS 40%。', 'Avalos-Borges 等 2024', '10.3390/ani14131884'],
  'mm-dcm': ['DCM 犬 M-mode：腔徑變大、壁變薄、擺幅變小，FS 25.7%。', 'Avalos-Borges 等 2024', '10.3390/ani14131884'],
  dcm: ['SAS 合併 DCM 的黃金獵犬。C 為擴張的 LV 與 LA；D 的 FS 只有 9.48%。', 'Ro 等 2020', '10.1080/01652176.2020.1727992'],
  pw: ['二尖瓣流入 PW：取樣框放在瓣尖。第一峰 E、第二峰 A，E/A 1.29。', 'Hirose 等 2022', '10.3389/fvets.2022.908829'],
  'ea-restrict': ['DCM 犬的限制型充盈：E 124.8 cm/s，E/A 1.65。', 'Avalos-Borges 等 2024', '10.3390/ani14131884'],
  tdi: ['中隔瓣環 TDI（下）與二尖瓣流入（上）。舒張早期 Em（即 E′）向下，因瓣環遠離探頭。', 'Hirose 等 2022', '10.3389/fvets.2022.908829'],
  ap5: ['左心尖五腔，SAS 犬。A 箭頭為瓣下纖維嵴；B 白箭頭為 LVOT 亂流，黃箭頭為二尖瓣逆流。', 'Ro 等 2020', '10.1080/01652176.2020.1727992'],
  sam: ['阻塞型 HCM 貓。治療前 LVOT 流速 4.9 m/s，頻譜呈晚期達峰的匕首狀；加用 disopyramide 後降到 1.2 m/s。', 'Satomi 等 2025', '10.3390/vetsci12100999'],
  ps: ['肺動脈瓣狹窄犬。心基短軸以彩色找到瓣口亂流，再用 CW 量速度；原文記錄 4.62 m/s，壓差約 85 mmHg。', 'Turner 等 2025', '10.1002/vms3.70445'],
  'pa-flow': ['無狹窄犬的肺動脈血流：彩色為均勻藍色層流，頻譜約 1 m/s。', 'Zamora-Perarnau 等 2026', '10.3390/ani16182842'],
  pda: ['PDA 犬，左胸骨旁心基短軸。CW 為整個心週期都存在的連續血流，收縮峰 517 cm/s。', 'Hirose 等 2022', '10.3389/fvets.2022.908829'],
  trv: ['三尖瓣逆流 CW。A：量實線箭頭的濃密外緣，不量虛線處的羽毛狀邊緣。B：品質良好。C：*勉強可用，# 不應測量。', 'Reinero 等 2020', '10.1111/jvim.15725'],
  tapse: ['TAPSE：M-mode 游標通過三尖瓣外側瓣環，量舒張末到收縮末的位移。', 'Petchdee 等 2022', '10.3389/fvets.2021.789137'],
  tamponade: ['犬心包填塞，右胸骨旁長軸。** 為心包積液，* 為少量胸水，箭頭為塌陷的右心房壁。', 'Wong 等 2026', '10.1093/jvimsj/aalag219']
};
const fig = k => { const [c, a, d] = IMG[k]; return `<figure><img src="img/${k}.jpg" alt="${c}" loading="lazy"><figcaption>${c}<cite>${a}，<a href="https://doi.org/${d}">doi:${d}</a>，CC BY，經裁切</cite></figcaption></figure>`; };

// ── 胸壁圖：以右側（頭朝右）座標計算，左側鏡射 ──
const rib = (i, t) => { const top = 262 - i * 15.5, bow = 26 * Math.sin(Math.PI * Math.min(t, 1) * .8); return [top - bow + t * 10, 52 + 122 * t]; };
const ics = (n, t) => { const a = rib(n, t), b = rib(n + 1, t); return [(a[0] + b[0]) / 2, a[1]]; };
function chest(o) {
  const L = o.side === 'L', X = x => L ? 320 - x : x;
  const [px, py] = o.at === 'sub' ? [104, 182] : ics(o.n, o.t);
  const ribs = Array.from({ length: 13 }, (_, i) => { const p = []; const end = i < 9 ? 1 : 1 - (i - 8) * .12; for (let t = 0; t <= end + .001; t += .1) p.push(rib(i + 1, t).map(v => v.toFixed(1)).join()); return `<polyline points="${p.join(' ')}" fill="none" stroke="var(--mut)" stroke-width="${i + 1 === o.n || i === o.n ? 4.5 : 3}" opacity="${i + 1 === o.n || i === o.n ? .85 : .35}" stroke-linecap="round"/>`; }).join('');
  const body = `<path d="M12 62Q60 34 150 42Q225 40 262 34L314 6V84Q298 104 288 128Q276 176 236 184Q150 196 88 172Q40 160 12 150Z" fill="light-dark(#e3d9cf,#3a342f)"/>
<path d="M262 134Q286 128 316 150V178Q282 172 252 170Z" fill="light-dark(#d3c6b9,#4a423b)"/>
<path d="M20 58Q150 44 262 48" stroke="var(--mut)" stroke-width="7" stroke-dasharray="9 4" fill="none" opacity=".6"/>
<path d="M212 98Q238 104 232 132Q218 164 172 172Q160 164 170 138Q184 100 212 98Z" fill="#c4241a" opacity=".5"/>${ribs}`;
  const a = o.a * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  const probe = `<g transform="translate(${px} ${py})"><line x1="${-dx * 40}" y1="${-dy * 40}" x2="${dx * 40}" y2="${dy * 40}" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="4 3"/><g transform="rotate(${o.a})"><rect x="-17" y="-8" width="34" height="16" rx="7" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>${o.at === 'sub' ? '' : '<circle cx="10" cy="0" r="5" fill="#4d7bff" stroke="#fff" stroke-width="1.5"/>'}</g></g>`;
  return `<svg viewBox="0 0 320 212" role="img" aria-label="${o.cap}"><g ${L ? 'transform="translate(320) scale(-1 1)"' : ''}>${body}${probe}</g>
<g font-size="13" font-weight="500" fill="var(--ink)"><text x="${X(300)}" y="${L ? 204 : 204}" text-anchor="${L ? 'start' : 'end'}">頭側</text><text x="${X(16)}" y="204" text-anchor="${L ? 'end' : 'start'}">尾側</text><text x="160" y="30" text-anchor="middle">背側（脊椎）</text><text x="160" y="207" text-anchor="middle">腹側（胸骨）</text></g></svg>`;
}

// ── 切面示意圖 ──
const T = '#8b8b90', B = '#08080a';
const ch = d => `<path d="${d}" fill="${B}"/>`;
const ln = (d, c = '#f4f4f4', w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const tx = (x, y, s, c = '#fff') => `<text x="${x}" y="${y}" fill="${c}" font-size="13" font-weight="700" text-anchor="middle">${s}</text>`;
const heart = d => `<path d="${d}" fill="${T}"/>`;
const SEC = {
  lax4: heart('M46 146Q60 66 190 56Q258 54 270 100Q286 190 206 194Q100 204 46 146Z') + ch('M84 104Q130 72 190 70L186 92Q130 92 92 114Z') + ch('M72 148Q96 118 184 114L190 178Q116 186 72 148Z') + ch('M196 70Q246 66 254 92Q244 112 200 104Z') + ch('M198 118Q254 110 264 142Q258 186 202 182Z') + ln('M190 114L172 134') + ln('M196 181L176 160') + ln('M192 70L182 80') + tx(140, 91, 'RV') + tx(124, 153, 'LV') + tx(224, 93, 'RA') + tx(232, 153, 'LA') + tx(166, 150, 'MV', '#ffd84d'),
  lax5: heart('M46 146Q60 66 190 56Q268 50 286 90Q292 190 206 194Q100 204 46 146Z') + ch('M84 104Q130 68 236 66L232 82Q130 88 92 114Z') + ch('M72 148Q96 120 176 108L188 146L194 178Q116 186 72 148Z') + ch('M176 106Q210 90 284 84L286 116Q220 122 188 140Z') + ch('M196 150Q248 126 270 148Q256 186 202 182Z') + ln('M184 104L198 118') + ln('M192 140L200 124') + ln('M190 146L166 158') + tx(150, 88, 'RV') + tx(118, 155, 'LV') + tx(244, 108, 'Ao') + tx(232, 164, 'LA') + tx(172, 130, 'LVOT', '#ffd84d'),
  pap: heart('M82 104Q100 38 160 36Q222 38 238 104Q246 190 160 196Q74 190 82 104Z') + ch('M92 92Q116 46 164 46Q210 48 228 92Q196 62 160 62Q122 62 92 92Z') + `<circle cx="160" cy="128" r="46" fill="${B}"/><ellipse cx="128" cy="151" rx="13" ry="10" fill="${T}"/><ellipse cx="192" cy="151" rx="13" ry="10" fill="${T}"/>` + tx(160, 59, 'RV') + tx(160, 126, 'LV') + tx(160, 80, '中隔') + tx(160, 189, '游離壁') + tx(127, 155, 'PM') + tx(193, 155, 'PM'),
  mitral: heart('M82 104Q100 38 160 36Q222 38 238 104Q246 190 160 196Q74 190 82 104Z') + ch('M92 92Q116 46 164 46Q210 48 228 92Q196 62 160 62Q122 62 92 92Z') + `<circle cx="160" cy="128" r="48" fill="${B}"/>` + ln('M118 132Q160 96 202 132Q160 162 118 132Z') + ln('M160 80V111', '#ffd84d', 2.5) + tx(160, 59, 'RV') + tx(160, 136, 'MV') + tx(186, 101, 'EPSS', '#ffd84d'),
  base: heart('M72 112Q84 36 160 34Q262 36 262 112Q264 200 158 200Q74 196 72 112Z') + ch('M108 62Q165 34 222 60Q226 78 204 82Q165 60 126 76Z') + ch('M84 118Q80 84 108 72Q128 82 133 108Q120 124 84 118Z') + ch('M82 138Q94 190 158 188Q220 184 246 142Q218 148 194 132Q168 142 136 128Q108 126 82 138Z') + ch('M212 82L228 68Q256 90 250 126L234 128Q236 102 212 82Z') + `<circle cx="166" cy="104" r="25" fill="${B}" stroke="#f4f4f4" stroke-width="3"/>` + ln('M166 104V80M166 104L187 116M166 104L145 116', '#f4f4f4', 2) + ln('M147 88L185 120', '#6f95ff', 3) + ln('M150 133L112 174', '#ff6a5c', 3) + tx(165, 60, 'RVOT') + tx(107, 103, 'RA') + tx(176, 173, 'LA', '#ff8a7e') + tx(212, 109, 'Ao', '#9db6ff') + tx(243, 112, 'PA'),
  pa: heart('M72 112Q84 36 160 34Q270 36 276 122Q272 204 158 200Q74 196 72 112Z') + ch('M100 66Q160 34 218 56L206 80Q160 62 120 80Z') + ch('M84 118Q80 84 106 78Q128 88 133 108Q120 124 84 118Z') + ch('M210 78L236 58Q252 100 252 138L272 166L254 178L236 162Q180 180 118 172L118 152Q200 158 222 138Q224 104 210 78Z') + `<circle cx="164" cy="108" r="25" fill="${B}" stroke="#f4f4f4" stroke-width="3"/>` + ln('M206 80L222 74M238 58L230 70', '#ffd84d', 3) + tx(150, 62, 'RVOT') + tx(107, 106, 'RA') + tx(164, 113, 'Ao') + tx(236, 116, 'PA') + tx(158, 170, 'RPA') + tx(254, 62, 'PV', '#ffd84d'),
  ap4: heart('M90 150Q92 70 150 44Q200 24 230 80Q246 130 240 206H88Z') + ch('M170 66Q204 40 216 88Q224 116 222 142H170Z') + ch('M150 82Q122 92 106 142H152Z') + ch('M104 150H152V196H104Z') + ch('M170 150H224Q228 190 218 198H170Z') + ln('M170 146L190 138M222 146L204 138') + ln('M152 146L136 138M106 146L122 138') + tx(196, 108, 'LV') + tx(133, 126, 'RV') + tx(129, 178, 'RA') + tx(196, 178, 'LA'),
  ap5: heart('M84 150Q92 70 150 44Q206 24 238 80Q254 130 248 206H84Z') + ch('M168 66Q210 40 224 88Q232 116 230 142H188L172 138Z') + ch('M148 84Q118 92 98 140H138Z') + ch('M152 136L186 146L172 206H128Z') + ch('M194 152H232Q236 190 226 198H182Z') + ln('M154 142L166 150M184 148L172 152', '#ffd84d') + ln('M192 146L206 136M230 146L218 138') + tx(200, 104, 'LV') + tx(122, 126, 'RV') + tx(153, 186, 'Ao') + tx(209, 182, 'LA'),
  cran: heart('M86 100Q100 36 170 36Q250 44 268 120Q272 204 190 204Q94 196 86 100Z') + ch('M108 66Q150 38 196 62L188 92H138Z') + ch('M138 98H188Q190 140 224 174L204 194Q152 166 138 98Z') + `<circle cx="112" cy="128" r="22" fill="${B}"/><circle cx="248" cy="150" r="14" fill="${B}"/>` + ln('M138 95L152 104M188 95L174 104', '#ffd84d') + ln('M238 152L212 156', '#ff6a5c', 5) + tx(150, 78, 'RVOT') + tx(166, 128, 'PA') + tx(112, 133, 'Ao') + tx(240, 182, 'PDA', '#ff8a7e'),
  sub: `<path d="M160 6L20 130Q80 84 160 92Q240 100 300 130Z" fill="#5d5d63"/>` + ln('M48 108Q160 70 272 118', '#f4f4f4', 3) + heart('M92 112Q160 84 220 118Q236 170 200 214H128Q92 170 92 112Z') + ch('M112 120Q160 98 184 126L178 152L146 154Q114 144 112 120Z') + ch('M146 158L178 156L186 216H150Z') + ch('M190 124Q212 128 212 160L198 176Q194 150 190 124Z') + ln('M146 156L158 164M178 154L168 164', '#ffd84d') + tx(160, 58, '肝臟') + tx(148, 135, 'LV') + tx(168, 192, 'Ao') + tx(203, 146, 'RV')
};
const sector = k => `<svg viewBox="0 0 320 212" role="img" aria-label="切面示意圖"><defs><clipPath id="c-${k}"><path d="M160 4L6 158Q160 262 314 158Z"/></clipPath></defs><rect width="320" height="212" fill="#050506"/><g clip-path="url(#c-${k})"><rect width="320" height="212" fill="#34343a"/>${SEC[k]}</g><circle cx="196" cy="14" r="5" fill="#4d7bff"/></svg>`;

const RL = { side: 'R', n: 4, t: .8 };
const VIEWS = [
  { t: '右胸骨旁長軸：四腔', use: '第一個要拿到的切面。看左右心房、二尖瓣、中隔與整體比例。', c: { ...RL, a: -48 }, p: '右側第 3–6 肋間（多在第 4–5），胸骨與肋軟骨交界之間，摸到心搏最強處。記號朝背頭側（肩胛方向）。', s: 'lax4', i: 'lax4-ed',
    st: ['探頭垂直胸壁，記號指向肩部，切面沿心臟長軸。', '中隔應大致水平，LV 夠長，看不到主動脈。看到主動脈就把聲束微轉向尾側。', '量 LAD、LV 長軸容積；彩色看二尖瓣與三尖瓣逆流。'] },
  { t: '右胸骨旁長軸：左心室出口（五腔）', use: '看 LVOT、主動脈瓣、SAM 與瓣下狹窄。', c: { ...RL, a: -62 }, p: '位置不變，由四腔切面把記號端稍微轉向頸側，並往頭側微傾。', s: 'lax5', i: 'lax-ao',
    st: ['從四腔切面小幅旋轉與傾斜，直到主動脈根打開成平行兩壁。', '二尖瓣前葉、主動脈瓣葉與 LVOT 要同時清楚。', '量 AoD。這裡聲束與血流近乎垂直，不要用來量主動脈流速。'] },
  { t: '右胸骨旁短軸：乳突肌層', use: '即「蘑菇」切面。量 LV 腔徑、壁厚與 FS 的基準。', c: { ...RL, a: 42 }, p: '由長軸原地轉約 90°，記號改朝頭腹側（肘部、胸骨方向）。', s: 'pap', i: 'sax-pap',
    st: ['轉動時不要滑動，讓 LV 保持在畫面中央。', 'LV 要正圓、兩側乳突肌對稱；橢圓代表斜切。', 'M-mode 游標由上而下通過 RV、中隔正中、兩乳突肌之間、游離壁。'] },
  { t: '右胸骨旁短軸：二尖瓣層', use: '看二尖瓣開合（魚嘴狀），在這裡以 M-mode 量 EPSS。', c: { ...RL, t: .76, a: 42 }, p: '保持短軸方向，探頭尾端下壓，讓聲束往背側心基傾斜一點。', s: 'mitral', i: 'mmode', note: '本切面沒有合適的開放授權影像；右圖為鄰近的腱索／乳突肌層，用來對照 LV 正圓與游標位置。',
    st: ['由乳突肌層慢慢往心基掃，乳突肌消失、瓣葉出現即可停。', '前後葉應同時可見，舒張期張開成魚嘴。', 'M-mode 量舒張早期前葉 E 點到中隔的最短距離。'] },
  { t: '右胸骨旁短軸：心基（LA/Ao）', use: '量 LA/Ao，看左心耳血栓、三尖瓣與主動脈瓣。', c: { ...RL, t: .72, a: 42 }, p: '再往背側心基傾斜；必要時往頭側滑一個肋間。', s: 'base', i: 'dog-laao',
    st: ['主動脈要呈圓形，三片瓣葉關閉時像賓士標誌。', '左心房完整、房間隔可見，避開肺靜脈入口。', '同一影格量 Ao（藍）與 LA（紅）。'] },
  { t: '右胸骨旁短軸：肺動脈', use: '看 RVOT、肺動脈瓣、分叉與 PDA；可量肺動脈流速。', c: { ...RL, n: 3, t: .72, a: 38 }, p: '由 LA/Ao 切面再往背側、頭側傾斜，讓肺動脈在右側沿聲束方向展開。', s: 'pa', i: 'ps',
    st: ['找到主肺動脈與左右分支的分叉。', '血流往深處走，與聲束較平行，適合 PW 與 CW。', '同層比較 PA 與 Ao 徑；以 M-mode 量右肺動脈的 RPAD。'] },
  { t: '左心尖四腔', use: '都卜勒的主要切面：二尖瓣、三尖瓣流入與逆流、TDI、TAPSE。', c: { side: 'L', n: 6, t: .95, a: 205 }, p: '翻成左側躺。左側第 5–7 肋間，盡量靠近胸骨，放在心尖搏動點。聲束朝背側、頭側並指向對側心基，記號朝尾背側。', s: 'ap4', i: 'ap4-es',
    st: ['先摸心尖搏動，再把探頭尾端壓低，讓聲束射向心基。', '心尖在最上方，中隔接近垂直，LV 要又長又尖；變圓短代表沒對到心尖。', 'PW 取樣框放在二尖瓣瓣尖，CW 對準逆流噴流。'] },
  { t: '左心尖五腔', use: '聲束與 LVOT 接近平行，用來量主動脈流速、VTI 與動態阻塞。', c: { side: 'L', n: 6, t: .93, a: 200 }, p: '由四腔切面把聲束往頭側微傾，主動脈即出現在兩心房之間。', s: 'ap5', i: 'ap5',
    st: ['看到 LVOT、主動脈瓣與升主動脈連成一線。', '彩色先找亂流起點：瓣下、瓣口或動態阻塞。', 'PW 放在瓣下逐步移動找加速位置，再用 CW 量最高速度。'] },
  { t: '左頭側胸骨旁：肺動脈與心基', use: '看 PDA、右心耳與心基腫塊，也能量肺動脈流速。', c: { side: 'L', n: 3, t: .8, a: 5 }, p: '左側第 3–4 肋間，胸骨與肋軟骨交界之間。長軸時記號朝頭側，切面約略平行身體長軸。', s: 'cran', i: 'pda',
    st: ['從左心尖往頭側滑兩到三個肋間，再往背側傾斜找到肺動脈。', '肺動脈瓣、主肺動脈與分叉連成一線，主動脈在旁邊。', '懷疑 PDA 時沿主肺動脈找分叉處的亂流，它由降主動脈射向肺動脈瓣；再用 CW 量速度。'] },
  { t: '劍突下', use: '聲束與左心室出口最平行，常拿到最高的主動脈流速；中大型犬特別有用。', c: { side: 'R', at: 'sub', a: 25 }, p: '探頭放在劍突正後方，向內壓並指向頭側，穿過肝臟對準心臟。方位依影像微調。', s: 'sub',
    st: ['慢慢加壓；動物腹部繃緊時先停，等放鬆再往前推。', '肝臟在近場，越過橫膈後看到左心室，主動脈朝深處延伸。', 'CW 量主動脈最高速度。懷疑 SAS 時，與心尖五腔比較，取較高值。'] }
];
$('vlist').innerHTML = VIEWS.map((v, n) => {
  const d = (svg, t) => `<div class="draw">${svg}<p>${t}</p></div>`;
  const draws = d(chest({ ...v.c, cap: v.t + '探頭位置' }), v.p) + d(sector(v.s), '預期畫面。藍點為方位記號側。') + (v.i ? fig(v.i) : '<div class="draw"><p>沒有找到可轉載的開放授權影像，僅附示意圖。</p></div>');
  return `<article class="view"><h3>${v.t}</h3><p>${v.use}</p><div class="trio">${draws}</div>${v.note ? `<p class="s" style="margin:8px 0 0">${v.note}</p>` : ''}<ol class="steps">${v.st.map(s => `<li>${s}</li>`).join('')}</ol></article>`;
}).join('');

// ── 測量 ──
const M = [
  { t: '左心房大小：LA/Ao 與 LAD', why: '左心房是左心壓力與容量的長期紀錄。二尖瓣逆流的容量、變硬的左心室所需的高充盈壓，都會把左心房撐大。主動脈徑幾乎只隨體型改變，所以拿它當分母，可以抵銷體型差異。',
    d: [['切面時相', '右胸骨旁短軸心基。犬取舒張早期，即主動脈瓣剛關閉的第一格。LAD 用長軸四腔，收縮末期。'], ['量法', 'Ao：沿無冠瓣與右冠瓣的交界線量內徑。LA：沿無冠瓣與左冠瓣的交界線往外延伸到左房遠壁，內緣到內緣。'], ['公式', '<span class="f">LA/Ao＝LA ÷ Ao</span><span class="f">LA FS%＝（最大 − 最小）÷ 最大 × 100</span>'], ['犬', '健康犬 1.00–1.68。MMVD 的 B2 門檻為 ≥ 1.6。LAD（cm）÷ BW^0.309：1.19–1.57。', 'dog'], ['貓', '4 kg 貓約 0.88–1.43。LAD 健康貓約 11–15 mm；一項 HCM 研究中，18.5 mm 以上或 LA/Ao 高於 1.61 與心衰竭相關。LA FS 健康貓中位數 33%，合併心衰竭者 13%。', 'cat'], ['判讀', '變大代表慢性負荷。貓的左房越大、LA FS 越低，動脈血栓與死亡風險越高；要仔細看左心耳有無煙霧狀回音或血栓。'], ['陷阱', '把肺靜脈入口量進去會高估；時相不同，數值不能互比。LA/Ao 的觀察者間一致性不佳，隔日重複係數可達 0.44，小幅變化不要當成惡化。']], i: ['lax4-es', 'cat-laao', 'cat-lad'] },
  { t: '左心室腔徑與壁厚', why: '容量負荷（MR、PDA）讓肌節串聯增生，腔室變大；壓力負荷（SAS、高血壓）讓肌節並聯增生，壁變厚。依 Laplace 定律，壁應力＝壓力 × 半徑 ÷（2 × 壁厚）：腔越大、壁越薄，心肌耗氧與負擔越高。',
    d: [['切面時相', '右胸骨旁短軸，乳突肌或腱索層。舒張末期取 QRS 起點，收縮末期取腔徑最小時。'], ['量法', 'M-mode 用前緣到前緣法，不含心包。貓要加做 2D，在長軸與短軸各找最厚的一段，避開乳突肌。'], ['公式', '<span class="f">LVIDDN＝LVIDd（cm）÷ BW（kg）^0.294</span>'], ['犬', 'LVIDDN 門檻 ≥ 1.7 為 B2。各腔徑與壁厚依體重換算，見下方工具。靈緹等視獵犬的左心室本來就較大，需用品種值。', 'dog'], ['貓', '多數貓舒張末壁厚 < 5 mm 正常，≥ 6 mm 為肥厚。4 kg 貓的 LVIDd 約 12.2–19.2 mm。', 'cat'], ['判讀', 'LVIDd 大是容量負荷或 DCM。LVIDs 也大，代表收縮能力下降。壁厚增加時，先查血壓、甲狀腺與水合狀態。'], ['陷阱', '游標斜切會高估腔徑與壁厚。脫水使腔變小、壁變厚，看起來像 HCM；輸液後腔徑又會變大。']], i: ['mmode', 'cat-wall-sax', 'cat-wall-lax'] },
  { t: '收縮功能：FS、EPSS、EF', why: '這三個數字量的是射血結果，同時受前負荷、後負荷與收縮力影響，不等於收縮力本身。二尖瓣逆流時，血往低壓的左心房跑，後負荷下降，FS 應該偏高；此時 FS 只是「正常」，反而可能已有心肌功能不足。',
    d: [['切面時相', 'FS：短軸乳突肌層。EPSS：短軸二尖瓣層。EF：右側長軸與左心尖四腔，描繪心內膜。'], ['量法', 'Simpson 圓盤法把 LV 切成一疊薄盤相加，適合變形或擴張的心室。描繪時乳突肌算在腔內，切面要取到最長。'], ['公式', '<span class="f">FS%＝（LVIDd − LVIDs）÷ LVIDd × 100</span><span class="f">EF%＝（EDV − ESV）÷ EDV × 100</span>'], ['犬', 'FS 約 21–52%（M-mode），大型犬常在低端。EF 40–75%，EDV 1.25–3.27、ESV 0.30–1.54 mL/kg（非視獵犬）。EPSS：杜賓 > 6.5 mm 支持 DCM。杜賓 EDV > 95 或 ESV > 55 mL/m² 支持 DCM。', 'dog'], ['貓', 'FS 28–62%。HCM 貓降到 30% 以下，屬於末期變化。', 'cat'], ['判讀', 'FS 低、LVIDs 大、EPSS 大三者同時出現，才較能支持收縮不良。EPSS 變大是因為 LV 擴張且流入血量少，瓣葉打不開。'], ['陷阱', '中隔異常運動（肺高壓、心律不整）讓 FS 失真。主動脈逆流與二尖瓣狹窄會使 EPSS 假性增加。']], i: ['mm-normal', 'mm-dcm', 'dcm'] },
  { t: '舒張功能與充盈壓：E、A、IVRT、E′', why: 'E 波是二尖瓣打開後，左房與左室壓差推動的早期充盈；A 波來自心房收縮。心室放鬆變慢時 E 變小、A 代償變大。左房壓升高後，E 又被推高，IVRT 變短，依序成為偽正常與限制型。E′ 直接反映心肌放鬆，用來分辨正常與偽正常。',
    d: [['切面時相', '左心尖四腔。PW 取樣框放在瓣尖；TDI 放在二尖瓣外側或中隔瓣環。'], ['量法', 'IVRT：取樣框放在 LVOT 與二尖瓣流入之間，量主動脈瓣關閉到 E 波起點。'], ['公式', '<span class="f">E/A、E/E′、E/IVRT</span>（E 用 cm/s、IVRT 用 ms）'], ['犬', '小型健康犬中位數：E 0.60 m/s、E/A 1.09、IVRT 53 ms、E/E′ 7.3、E/IVRT 1.12。同研究中 C 期 MMVD：E 1.29 m/s、IVRT 39 ms、E/E′ 12.1、E/IVRT 3.63。', 'dog'], ['貓', '健康貓中位數：E 0.66 m/s、E/A 1.19、IVRT 49 ms、E′ 7.5 cm/s、E/E′ 9.5。HCM 合併心衰竭者 E/A 可達 3.3；E/A 高於 1.77 與心衰竭相關。', 'cat'], ['判讀', '放鬆遲緩：E/A < 1、IVRT 長。偽正常：E/A 看似正常，但 E′ 低、左房大。限制型：E/A > 2、IVRT 短，代表充盈壓高。MMVD 的 E > 1.2 m/s 是預後較差的訊號。'], ['陷阱', '心率快時 E、A 融合，無法分開判讀，貓很常見。數值隨年齡、心率與輸液改變；上列為單一研究數據，不是通用切點。']], i: ['pw', 'ea-restrict', 'tdi'] },
  { t: '流出道速度與壓差', why: '血流通過變窄處必須加速（連續方程式：面積 × 速度不變），位能轉為動能，依 Bernoulli 原理可由速度推算壓差。流量增加也會讓速度變快，因此貧血、發燒、興奮、PDA 都可能使流速偏高。',
    d: [['切面', '主動脈：劍突下與左心尖五腔，取較高值。肺動脈：右側心基短軸或左頭側。'], ['量法', '先用彩色找亂流，PW 定位加速點，再以 CW 量最高速度，取頻譜濃密外緣。'], ['公式', '<span class="f">ΔP＝4 × V²</span>近端速度超過 1.5 m/s 時，改用 4 ×（V₂² − V₁²）。'], ['犬', '主動脈多在 2.0 m/s 以下；2.0–2.5 為灰色地帶，拳師犬等品種可達約 2.5。肺動脈約 0.8–1.7 m/s。', 'dog'], ['貓', '主動脈健康貓平均 0.87 m/s。LVOT ≥ 2.5 m/s 常作為阻塞的定義之一。', 'cat'], ['判讀', '肺動脈狹窄壓差：< 50 mmHg 輕度，50–80 中度，> 80 重度；主動脈瓣下狹窄常用相同切點。動態阻塞的頻譜晚期達峰，呈匕首狀；固定狹窄較對稱。'], ['陷阱', '收縮力差時流量低，會低估狹窄程度。麻醉下壓差下降，不能與清醒時互比。別把二尖瓣逆流誤當成 LVOT 血流。']], i: ['sam', 'ps', 'pa-flow'] },
  { t: '肺動脈壓與右心：TRV、TAPSE、PA/Ao', why: '沒有肺動脈狹窄時，右心室收縮壓等於肺動脈收縮壓。三尖瓣逆流的速度反映右心室與右心房的壓差。右心室習慣低壓，壓力升高後變厚、擴張，並在收縮期把中隔推向左側。',
    d: [['切面', 'TR：左心尖四腔、左頭側與右側長軸，找夾角最小的一處。TAPSE：左心尖四腔，M-mode 通過三尖瓣外側瓣環。'], ['量法', 'TR 頻譜要完整、增益適中，量濃密外緣。RPAD 用 M-mode 量右肺動脈在收縮與舒張的內徑變化率。'], ['公式', '<span class="f">TR 壓差＝4 × TRV²</span><span class="f">RPAD%＝（收縮徑 − 舒張徑）÷ 收縮徑 × 100</span>'], ['犬', 'TRV > 3.4 m/s（壓差 > 46 mmHg）為中到高機率，仍要看解剖徵象。PA/Ao > 1.0、RPAD < 30%、AT/ET < 0.30 為異常。TAPSE 隨體重：10 kg 約 8.0–17.6 mm。', 'dog'], ['貓', 'TAPSE 27 隻健康貓平均 9.0 mm（5.2–13.4）；HCM 合併心衰竭中位數 4.6 mm。', 'cat'], ['判讀', '用 ACVIM 機率表：TRV 加上三個解剖部位的徵象數。中或高機率才算臨床定義的肺高壓，接著找病因（左心、呼吸、血栓、寄生蟲）。'], ['陷阱', 'TR 測不到不代表沒有肺高壓。右心衰竭時右房壓高，TRV 會低估。左心病造成的肺高壓用肺血管擴張劑可能誘發肺水腫。']], i: ['trv', 'tapse', 'ap4-fac'] },
  { t: '二尖瓣逆流的嚴重度', why: '逆流量取決於逆流口面積、左室與左房的壓差，以及收縮時間。血壓越高，逆流越多。慢性逆流讓左心變大，但左房順應性也變好，所以有些犬左房很大，卻沒有肺水腫。',
    d: [['切面', '右側長軸四腔與左心尖四腔，用彩色與 CW。'], ['量法', '綜合看噴流佔左房的比例、噴流頸寬度、CW 訊號濃度、E 波與左心大小。定量可用容積法算逆流分率。'], ['公式', '<span class="f">逆流量＝LV 搏出量 − 主動脈前向搏出量</span><span class="f">逆流分率＝逆流量 ÷ LV 搏出量 × 100</span>'], ['犬', '沒有單一切點。B2 的判斷看 LA/Ao ≥ 1.6 與 LVIDDN ≥ 1.7，不看噴流大小。', 'dog'], ['貓', '常繼發於 SAM，噴流多偏向左房後外側；阻塞解除後逆流會減少。', 'cat'], ['判讀', '左心大小與 E 波比噴流面積可靠。突然惡化時，找連枷瓣葉（腱索斷裂）與左房撕裂造成的心包積液。'], ['陷阱', '偏心貼壁噴流會低估；PRF 設太低或增益太高會高估。測量當下的血壓要一起記錄。']], i: ['mmvd'] },
  { t: '搏出量、心輸出量與長軸功能', why: 'VTI 是一次心搏中血柱前進的距離，乘上出口截面積就是搏出量。心內膜下的縱向肌纖維最怕缺血與纖維化，因此瓣環位移（MAPSE）常比 FS 更早下降。',
    d: [['切面', 'VTI：左心尖五腔或劍突下，PW 放在主動脈瓣。截面積：右側長軸量 AoD。MAPSE：左心尖四腔，M-mode 通過二尖瓣瓣環。'], ['公式', '<span class="f">SV＝π ×（AoD ÷ 2）² × VTI</span><span class="f">CO＝SV × 心率</span>'], ['犬', '以同一隻動物前後比較最有價值。輸液或給強心劑後 VTI 上升，代表搏出量增加。', 'dog'], ['貓', 'MAPSE 健康貓：游離壁 5.9 ± 0.65 mm，中隔 5.2 ± 0.59 mm。HCM 合併心衰竭者中位數降到約 2.6–2.8 mm。', 'cat'], ['判讀', '貓 FS 正常但 MAPSE 低，代表長軸功能已受損，預後較差。'], ['陷阱', 'AoD 誤差會被平方：量錯 10%，搏出量差約 20%。追蹤時固定用同一個 AoD，只比 VTI。']], i: ['lax-ao'] }
];
$('mlist').innerHTML = M.map(m => `<article class="m"><h3>${m.t}</h3><p class="why">${m.why}</p><dl>${m.d.map(([a, b, c]) => `<div class="${c || ''}"><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="pics">${m.i.map(fig).join('')}</div></article>`).join('');
$('tamp').innerHTML = fig('tamponade');
$('refs').innerHTML = Object.values(REFS).map(([t, d]) => `<li>${t}${d ? `，<a href="https://doi.org/${d}">doi:${d}</a>` : ''}</li>`).join('');

// ── 首圖：右側躺、桌面開窗、由下往上掃 ──
$('hero').innerHTML = `<svg viewBox="0 0 640 470" role="img" aria-label="動物右側躺在開窗檢查桌上，探頭由下方貼近胸骨旁，聲束穿過心臟">
<defs><linearGradient id="bm" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#7fa0ff" stop-opacity=".75"/><stop offset="1" stop-color="#7fa0ff" stop-opacity=".12"/></linearGradient></defs>
<path d="M84 210Q90 78 300 66Q500 62 560 176Q584 226 552 268Q470 322 300 318Q96 318 84 210Z" fill="#b59a80"/>
<path d="M104 208Q112 96 300 86Q486 82 540 180Q560 224 532 254Q460 300 300 298Q114 298 104 208Z" fill="#e6b7a6"/>
<path d="M176 196Q190 112 310 104Q420 102 470 132Q420 150 372 160Q300 190 262 280Q180 270 176 196Z" fill="#f4d9cd"/>
<circle cx="136" cy="200" r="30" fill="#f6efe2"/><circle cx="136" cy="200" r="11" fill="#8d7a66"/><path d="M106 200L74 192M136 170L150 142M136 230L150 258" stroke="#f6efe2" stroke-width="12" stroke-linecap="round"/>
<rect x="536" y="206" width="24" height="44" rx="10" fill="#f6efe2"/>
<path d="M300 268Q290 176 380 146Q480 132 504 204Q512 268 430 284Q340 296 300 268Z" fill="#a3231b"/>
<path d="M330 252Q340 226 400 230Q450 232 470 250Q440 270 390 272Q346 272 330 252Z" fill="#3c4fae"/>
<path d="M334 202Q352 164 420 162Q474 166 478 200Q440 214 400 212Q356 214 334 202Z" fill="#4a0d0a"/>
<path d="M414 342L318 118Q424 80 522 130Z" fill="url(#bm)"/>
<path d="M20 322H346V350H20ZM486 322H620V350H486Z" fill="#8f939c"/><path d="M20 322H346V328H20ZM486 322H620V328H486Z" fill="#d5d8de"/>
<path d="M384 338Q414 322 446 338L440 372H390Z" fill="#e9eaee"/><path d="M390 372H440L434 440Q415 452 396 440Z" fill="#c9ccd3"/><circle cx="436" cy="352" r="6" fill="#4d7bff"/>
<path d="M415 446Q420 470 470 468" stroke="#c9ccd3" stroke-width="8" fill="none"/>
<g fill="#fff" font-size="19" font-weight="700"><text x="406" y="194" text-anchor="middle">左心室</text><text x="398" y="258" text-anchor="middle">右心室</text></g>
<g fill="#2b1a12" font-size="19" font-weight="700"><text x="250" y="160" text-anchor="middle">左肺</text><text x="190" y="206">脊椎側</text></g>
<g fill="#f1f1f3" font-size="19"><text x="560" y="300" text-anchor="middle">胸骨側</text><text x="24" y="380">有開窗的檢查桌</text><text x="462" y="400">探頭由下往上，</text><text x="462" y="426">靠近胸骨</text><text x="84" y="50">胸腔橫切面（右側躺）</text></g></svg>`;

// ── 換算 ──
// 犬 M-mode：Esser 2020 非視獵犬（cm = 常數 × BW^指數；2.5／50／97.5 百分位）
const DOG = { LVIDd: [1.17, 1.38, 1.63, .322], LVIDs: [.70, .87, 1.09, .346], IVSd: [.27, .36, .49, .289], LVPWd: [.30, .40, .53, .261] };
// 貓：Häggström 2016 表 3，[體重, IVSd, LVIDd, LVPWd, LVIDs, LA/Ao 的下限與上限]
const CAT = [[1.5,2.3,4.0,9.5,15.0,2.2,3.8,4.2,9.6,.85,1.40],[2,2.5,4.3,10.2,16.0,2.4,4.1,4.6,10.5,.85,1.40],[3,2.7,4.7,11.4,17.8,2.6,4.5,5.1,11.7,.86,1.42],[4,2.8,4.9,12.2,19.2,2.8,4.8,5.5,12.6,.88,1.43],[5,3.0,5.2,13.0,20.3,3.0,5.1,5.8,13.4,.88,1.43],[6,3.1,5.4,13.7,21.4,3.1,5.4,6.1,14.1,.89,1.44],[7,3.2,5.6,14.2,22.2,3.2,5.6,6.3,14.6,.90,1.46],[8,3.3,5.8,14.7,23.0,3.3,5.8,6.6,15.1,.91,1.47],[9,3.3,5.9,15.2,23.7,3.4,5.9,6.8,15.6,.92,1.47],[10,3.4,6.0,15.6,24.4,3.5,6.1,6.9,16.0,.92,1.48],[11,3.5,6.1,16.0,25.0,3.5,6.2,7.2,16.5,.94,1.50]];
const COL = { IVSd: 1, LVIDd: 3, LVPWd: 5, LVIDs: 7, LAAo: 9 };
const num = id => { const v = parseFloat($(id).value); return v > 0 ? v : null; };
function range(sp, w, k) {
  if (sp === 'dog') {
    if (k === 'FS') return [20.7, 51.9]; if (k === 'LAAo') return [1.00, 1.68];
    if (k === 'TAPSE') return w > 42 ? null : [.675, 1.483].map(f => f * 10 ** (.79 + .285 * Math.log10(w)));
    const [a, , b, e] = DOG[k]; return [a, b].map(c => c * w ** e * 10);
  }
  if (k === 'FS') return [28, 62]; if (k === 'TAPSE') return null;
  const c = COL[k], i = Math.max(1, CAT.findIndex(r => r[0] >= w)), p = CAT[i - 1], q = CAT[i], f = (w - p[0]) / (q[0] - p[0]);
  return [0, 1].map(j => p[c + j] + (q[c + j] - p[c + j]) * f);
}
function calc() {
  const sp = $('sp').value, w = num('bw'), [mn, mx] = sp === 'dog' ? [2, 65] : [1.5, 11];
  $('tapsel').hidden = sp === 'cat';
  if (!w || w < mn || w > mx) { $('rows').innerHTML = ''; $('verdict').textContent = `請輸入體重。${sp === 'dog' ? '犬' : '貓'}的參考公式適用 ${mn}–${mx} kg。`; return; }
  const d = num('LVIDd'), s = num('LVIDs'), la = num('LA'), ao = num('Ao'), bad = d && s && s >= d;
  const val = { LVIDd: d, LVIDs: s, FS: d && s && !bad ? (d - s) / d * 100 : null, IVSd: num('IVSd'), LVPWd: num('LVPWd'), LAAo: la && ao ? la / ao : null, TAPSE: num('TAPSE') };
  const NAME = { LVIDd: 'LVIDd（mm）', LVIDs: 'LVIDs（mm）', FS: 'FS（%）', IVSd: 'IVSd（mm）', LVPWd: 'LVPWd（mm）', LAAo: 'LA/Ao', TAPSE: 'TAPSE（mm）' };
  $('rows').innerHTML = Object.keys(NAME).map(k => {
    const r = range(sp, w, k); if (!r) return '';
    const dp = k === 'LAAo' ? 2 : 1, v = val[k], x = v && Math.min(98, Math.max(2, 25 + (v - r[0]) / (r[1] - r[0]) * 50));
    const st = !v ? '' : v > r[1] ? '<span class="hi">高於範圍</span>' : v < r[0] ? '<span class="lo">低於範圍</span>' : '範圍內';
    return `<div class="r"><span>${NAME[k]}</span><b>${v ? v.toFixed(dp) : '—'}</b><div class="bar"><i></i>${v ? `<u style="left:${x}%"></u>` : ''}<span style="left:25%">${r[0].toFixed(dp)}</span><span style="left:75%">${r[1].toFixed(dp)}</span></div><span>${st}</span></div>`;
  }).join('');
  const out = [];
  if (bad) out.push('LVIDs 不應大於或等於 LVIDd，請檢查輸入。');
  if (sp === 'dog') {
    const n = d && d / 10 / w ** .294, l = val.LAAo;
    if (n) out.push(`<strong>LVIDDN ${n.toFixed(2)}</strong>（門檻 1.70）。`);
    if (n && l) out.push(n >= 1.7 && l >= 1.6 ? '兩項心超條件都達到 MMVD B2 門檻；還要確認有 MMVD、無心衰竭徵象、雜音 ≥ 3/6、VHS > 10.5。' : n >= 1.7 || l >= 1.6 ? '只有一項達到 MMVD B2 心超門檻，不符合 B2；檢查測量並安排追蹤。' : '兩項都未達 MMVD B2 心超門檻。');
    out.push('<span class="s">犬範圍為非視獵犬的 95% 預測區間。視獵犬與有品種參考值者，請用品種值。</span>');
  } else {
    const m = Math.max(val.IVSd || 0, val.LVPWd || 0);
    if (m) out.push(`<strong>最大壁厚 ${m.toFixed(1)} mm：</strong>` + (m >= 6 ? '達肥厚標準，先排除高血壓、甲狀腺亢進與脫水。' : m >= 5 ? '灰色地帶，配合左房、SAM、家族史判讀並複查。' : '一般體型的貓視為正常。'));
    out.push('<span class="s">貓範圍取自純種貓的 95% 預測區間；壁厚以 5／6 mm 的 ACVIM 判讀優先。</span>');
  }
  $('verdict').innerHTML = out.join('<br>');
}
function doppler() {
  const v = num('vel'); $('pg').innerHTML = v ? `<strong>${(4 * v * v).toFixed(0)} mmHg</strong>` : '請輸入速度。';
  const t = num('trv') || 0, n = ['s1', 's2', 's3'].filter(i => $(i).checked).length;
  const p = t > 3.4 ? (n >= 1 ? 2 : 1) : t > 3 ? (n >= 2 ? 2 : 1) : n === 3 ? 2 : n === 2 ? 1 : 0;
  $('ph').innerHTML = `<strong>${['低', '中', '高'][p]}機率</strong>：${t ? 'TRV ' + t.toFixed(2) + ' m/s' : 'TR 測不到'}，${n} 個解剖部位有徵象。`;
}
$('form').addEventListener('input', calc);
for (const i of ['vel', 'trv', 's1', 's2', 's3']) $(i).addEventListener('input', doppler);
calc(); doppler();
}
