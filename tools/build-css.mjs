// 由 index.html 用到的 class 產生 vendor/tailwind.css：node tools/build-css.mjs
// 需要 Node 與網路（npx 會抓 tailwindcss）。產生後把內容雜湊寫進 index.html 與 sw.js 的
// ?v=，手機上的舊快取才不會拿舊樣式配新頁面。
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const at = p => new URL('../' + p, import.meta.url);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xb-css-'));
try {
  const input = path.join(tmp, 'in.css'), output = path.join(tmp, 'out.css');
  fs.writeFileSync(input, '@tailwind base;@tailwind components;@tailwind utilities;');
  execFileSync('npx', ['-y', 'tailwindcss@3.4.17', '-c', fileURLToPath(new URL('tailwind.config.cjs', import.meta.url)), '-i', input, '-o', output, '--minify'], { stdio: ['ignore', 'inherit', 'inherit'] });
  const css = fs.readFileSync(output, 'utf8').trim() + '\n';
  fs.writeFileSync(at('vendor/tailwind.css'), css);
  const v = crypto.createHash('sha256').update(css).digest('hex').slice(0, 8);
  for (const f of ['index.html', 'sw.js']) {
    const s = fs.readFileSync(at(f), 'utf8');
    const n = s.replace(/vendor\/tailwind\.css\?v=\w+/g, 'vendor/tailwind.css?v=' + v);
    if (!n.includes('vendor/tailwind.css?v=' + v)) throw new Error(f + ' 沒有引用 vendor/tailwind.css?v=');
    if (n !== s) fs.writeFileSync(at(f), n);
  }
  console.log(`vendor/tailwind.css ${(css.length / 1024).toFixed(1)} KB，v=${v}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
