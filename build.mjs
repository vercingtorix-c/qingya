import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (name) => readFile(path.join(here, name), 'utf8');

const [template, css, js, sample] = await Promise.all([
  read('template.html'),
  read('styles.css'),
  read('app.js'),
  readFile(path.join(here, 'assets', 'sample-valley.jpg')),
]);

const sampleUrl = `data:image/jpeg;base64,${sample.toString('base64')}`;
const html = template
  .replace('/*__STYLES__*/', () => css)
  .replace('/*__SCRIPT__*/', () => js.replace('__SAMPLE_DATA_URL__', () => sampleUrl));

if (html.includes('/*__STYLES__*/') || html.includes('/*__SCRIPT__*/') || html.includes('__SAMPLE_DATA_URL__')) {
  throw new Error('Build placeholders were not fully replaced.');
}

const out = path.join(here, 'index.html');
await writeFile(out, html, 'utf8');
console.log(`Built ${path.relative(process.cwd(), out)} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
