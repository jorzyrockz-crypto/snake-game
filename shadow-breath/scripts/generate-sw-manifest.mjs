import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(__dirname, '../public');
const resourcesDir = resolve(publicDir, 'resources');
const outPath = resolve(publicDir, 'sw-manifest.json');

const ASSET_EXT = /\.(webp|png|jpe?g|gif|svg|mp3|ogg|wav|m4a)$/i;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = resolve(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full, out);
    } else if (ASSET_EXT.test(name)) {
      out.push(full);
    }
  }
  return out;
}

function shortHash(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 12);
}

const files = walk(resourcesDir).sort();
const assets = {};
const versionHasher = createHash('sha256');
let totalBytes = 0;

for (const file of files) {
  const buf = readFileSync(file);
  const rel = './' + relative(publicDir, file).replace(/\\/g, '/');
  const h = shortHash(buf);
  assets[rel] = h;
  totalBytes += buf.length;
  versionHasher.update(`${rel}:${h}\n`);
}

const manifest = {
  version: versionHasher.digest('hex').slice(0, 12),
  totalFiles: files.length,
  totalBytes,
  assets,
};

writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(
  `[generate-sw-manifest] v${manifest.version}: ${manifest.totalFiles} resource(s), ${(totalBytes / (1024 * 1024)).toFixed(1)} MB -> public/sw-manifest.json`,
);
