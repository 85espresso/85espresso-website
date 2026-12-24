// Checks that every local file the public pages point to is in the site, so removing or renaming a file can't leave a
// broken image, font, script or link behind. No browser and nothing to install:  node tests/check_links.mjs
// It reads plain src=, href=, url(...) and quoted paths with a file ending. A path built up in script from pieces is
// not seen, so a new page still deserves one look in a browser.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = fs.readdirSync(ROOT).filter((f) => /\.(html|css|jsx|js)$/.test(f));
const ENDING = /\.(png|jpe?g|webp|gif|svg|ico|pdf|css|jsx?|woff2?|ttf|otf|mp4|webm|json|webmanifest|html)$/i;
const missing = []; let checked = 0;
for (const page of PAGES) {
  const text = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const found = new Set();
  for (const m of text.matchAll(/(?:src|href|poster)\s*=\s*["']([^"'#?]+)[#?]?[^"']*["']/gi)) found.add(m[1]);
  for (const m of text.matchAll(/url\(\s*["']?([^"')#?]+)[#?]?[^"')]*["']?\s*\)/gi)) found.add(m[1]);
  for (const m of text.matchAll(/["'`]((?:\.\/|\/)?(?:assets|fonts|uploads|screenshots)\/[^"'`?#]+)["'`?#]/g)) found.add(m[1]);
  for (const ref of found) {
    if (/^(https?:|\/\/|data:|mailto:|tel:|javascript:)/i.test(ref) || ref.includes('${') || !ENDING.test(ref)) continue;
    checked++;
    const file = path.join(ROOT, decodeURIComponent(ref.replace(/^\.?\//, '')));
    if (!fs.existsSync(file)) missing.push(`${page} points to ${ref}, which is not in the site`);
  }
}
// Working files that must not be on the public site (review, 24 Dec 2026).
const strays = ['screenshots', '.thumbnail'].filter((f) => fs.existsSync(path.join(ROOT, f)));
const pasted = fs.existsSync(path.join(ROOT, 'uploads')) ? fs.readdirSync(path.join(ROOT, 'uploads')).filter((f) => /^pasted-|^drive-download-/.test(f)) : [];
for (const s of strays) missing.push(`${s} is a working file and should not be on the public site`);
for (const s of pasted) missing.push(`uploads/${s} is a working file and should not be on the public site`);
console.log(missing.length ? missing.map((m) => 'FAIL  ' + m).join('\n') : `PASS  ${checked} local files pointed to by ${PAGES.join(', ')} are all there, and no working files are left`);
process.exit(missing.length ? 1 : 0);
