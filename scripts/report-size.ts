/** Reports the real download size of the built app, and fails if the first load is over budget. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 600;
const dist = new URL('../dist/', import.meta.url).pathname;
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));
const compressed = (file: string) => /\.(png|woff2)$/.test(file);
const size = (file: string) => (compressed(file) ? statSync(file).size : gzipSync(readFileSync(file)).length);
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

// First load: the page, whatever it links to directly, the Latin heading font and the offline set-up.
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const isFirst = (file: string) =>
  file.endsWith('index.html') ||
  (/\.(js|css)$/.test(file) && html.includes(file.split('/').pop()!)) ||
  /young-serif-latin-400.*woff2$|workbox-window.*js$|favicon\.svg$|webmanifest$/.test(file);
const first = files.filter(isFirst);
const total = (list: string[]) => list.reduce((sum, file) => sum + size(file), 0);

for (const file of files.sort((a, b) => size(b) - size(a))) {
  console.log(`${isFirst(file) ? '*' : ' '} ${kb(size(file)).padStart(9)}  ${relative(dist, file)}`);
}
console.log(`\nFirst load (*), gzipped: ${kb(total(first))} of ${BUDGET_KB} KB`);
// The rest is fetched in the background, for offline play.
console.log(`Everything, gzipped: ${kb(total(files))}`);
if (total(first) > BUDGET_KB * 1024) process.exit(1);
