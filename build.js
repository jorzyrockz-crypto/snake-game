// Build the game files that the root index.html loader reads.
// Edit src/index.html, then run: npm run build
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { minify } = require('html-minifier-terser');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src', 'index.html');
const PART_COUNT = 12;
const CHUNK_BYTES = 2700; // divisible by 3 so base64 chunks join cleanly (3600 chars per part)
const LINE_CHARS = 200;

async function main() {
  const source = fs.readFileSync(SRC, 'utf8');

  const html = await minify(source, {
    collapseWhitespace: true,
    removeComments: true,
    minifyCSS: true,
    minifyJS: true,
    removeAttributeQuotes: true,
    useShortDoctype: false,
    removeRedundantAttributes: true,
    sortAttributes: false,
    sortClassName: false
  });

  const gz = zlib.gzipSync(Buffer.from(html, 'utf8'), { level: 9 });
  const parts = [];
  for (let i = 0; i < gz.length; i += CHUNK_BYTES) {
    const b64 = gz.subarray(i, i + CHUNK_BYTES).toString('base64');
    const lines = [];
    for (let j = 0; j < b64.length; j += LINE_CHARS) {
      lines.push(b64.slice(j, j + LINE_CHARS));
    }
    parts.push(lines.join('\n') + '\n');
  }

  if (parts.length > PART_COUNT) {
    throw new Error('Game is too big: ' + parts.length + ' parts (max ' + PART_COUNT + ').');
  }

  for (let i = 1; i <= PART_COUNT; i++) {
    const name = 'p' + String(i).padStart(2, '0') + '.txt';
    const body = parts[i - 1] || '';
    fs.writeFileSync(path.join(ROOT, name), body);
  }

  // Remove any extra part files from an older, bigger build.
  for (let i = PART_COUNT + 1; i <= 99; i++) {
    const name = 'p' + String(i).padStart(2, '0') + '.txt';
    const p = path.join(ROOT, name);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  console.log('Built ' + parts.length + ' parts from src/index.html');
  console.log('  HTML: ' + Buffer.byteLength(html) + ' bytes');
  console.log('  Gzip: ' + gz.length + ' bytes');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
