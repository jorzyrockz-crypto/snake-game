import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(__dirname, '../src/game/generatedUpdates.ts');

const NOISE_PATTERN = /^(merge |wip\b|fixup!|squash!|rebuild dist|chore:?\s*(dist|build|bump|sync)|.*\bthrowaway\b.*)/i;

function resolveGitBinary() {
  const candidates = ['git'];
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const ghDesktopDir = join(localAppData, 'GitHubDesktop');
      if (existsSync(ghDesktopDir)) {
        try {
          const apps = readdirSync(ghDesktopDir)
            .filter((name) => name.startsWith('app-'))
            .sort()
            .reverse();
          for (const app of apps) {
            candidates.push(join(ghDesktopDir, app, 'resources', 'app', 'git', 'cmd', 'git.exe'));
          }
        } catch {
          // ignore unreadable dir
        }
      }
      candidates.push(
        join(localAppData, 'Programs', '@codebufffreebuff-desktop', 'resources', 'git', 'cmd', 'git.exe'),
      );
    }
    candidates.push(
      'C:\\Program Files\\Git\\cmd\\git.exe',
      'C:\\Program Files (x86)\\Git\\cmd\\git.exe',
    );
  }

  for (const bin of candidates) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next candidate
    }
  }
  return null;
}

function classifyTag(text) {
  const lower = text.toLowerCase();
  if (/\b(audio|music|bgm|sound|sfx|volume|mixer|mute)\b/.test(lower)) return 'AUDIO';
  if (/\b(boss|minion|combat|survival|spawn|skill|hero|atlas|vfx|damage|parry|ult)\b/.test(lower)) return 'COMBAT';
  if (/\b(ui|hud|menu|screen|spotlight|layout|fullscreen|portrait|landscape|css|theme|title|loading|keybind|setting)\b/.test(lower)) return 'UI';
  return 'NEW';
}

function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function cleanSubject(subject) {
  return subject
    .replace(/^(feat|fix|chore|refactor|perf|style|docs|test)(\([^)]*\))?:\s*/i, '')
    .trim();
}

function shortenTitle(subject) {
  const cleaned = cleanSubject(subject);
  if (cleaned.length <= 46) return cleaned;
  const cut = cleaned.slice(0, 44);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function readCommits() {
  const gitBin = resolveGitBinary();
  if (!gitBin) {
    throw new Error('git binary not found in PATH or known install locations');
  }
  const raw = execFileSync(
    gitBin,
    ['log', '--no-merges', '--pretty=format:%h%x1f%ad%x1f%s', '--date=short', '-n', '2000'],
    { cwd: resolve(__dirname, '..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [hash, isoDate, subject] = line.split('\x1f');
      return { hash, isoDate, subject: (subject || '').trim() };
    })
    .filter((c) => c.hash && c.isoDate && c.subject && !NOISE_PATTERN.test(c.subject));
}

function groupIntoReleases(commits) {
  const byDate = new Map();
  for (const commit of commits) {
    const cleaned = cleanSubject(commit.subject);
    if (!cleaned) continue;
    if (!byDate.has(commit.isoDate)) byDate.set(commit.isoDate, []);
    const bucket = byDate.get(commit.isoDate);
    // Deduplicate identical messages on the same day
    if (!bucket.some((item) => item.text.toLowerCase() === cleaned.toLowerCase())) {
      bucket.push({ hash: commit.hash, text: cleaned });
    }
  }

  // History depth: keep the latest 20 release days so the changelog panel
  // reads as a real history, not just today. Bounded (20 x <=16 lines) so the
  // generated file stays a few dozen KB of plain text in the bundle.
  const dates = [...byDate.keys()].sort((a, b) => (a < b ? 1 : -1)).slice(0, 20);
  return dates.map((isoDate, idx) => {
    // 30 highlights/day: busy release days (kit rework + art + fixes) used
    // to crowd substantive commits out of the panel.
    const items = byDate.get(isoDate).slice(0, 30);
    const combined = items.map((i) => i.text).join(' ');
    return {
      version: items[0]?.hash ? `#${items[0].hash}` : `r${dates.length - idx}`,
      date: formatDate(isoDate),
      tag: classifyTag(combined),
      title: shortenTitle(items[0].text),
      highlights: items.map((i) => i.text),
    };
  });
}

function main() {
  let entries;
  try {
    const commits = readCommits();
    entries = groupIntoReleases(commits);
  } catch (err) {
    if (existsSync(outPath)) {
      console.warn(`[generate-updates] WARNING: git unavailable (${err?.message ?? err}); keeping existing generatedUpdates.ts`);
      return;
    }
    entries = [];
  }

  if (!entries.length && existsSync(outPath)) {
    console.log('[generate-updates] no matching commits; keeping existing generatedUpdates.ts');
    return;
  }

  const content = `// Auto-generated from git history by scripts/generate-updates.mjs on build.
// Do not edit manually — run \`npm run updates:gen\` or \`npm run build\`.
import type { UpdateEntry } from './updates';

export const GENERATED_UPDATES: readonly UpdateEntry[] = ${JSON.stringify(entries, null, 2)};
`;
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, content, 'utf8');
  console.log(`[generate-updates] wrote ${entries.length} update group(s) -> src/game/generatedUpdates.ts`);
}

main();
