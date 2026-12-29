import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const INCLUDE_FILES = ['index.html', '目录.html'];
const INCLUDE_DIRS = ['assets', '小学', '拔高区', '游戏'];

function shouldSkip(relPosix) {
  const base = path.posix.basename(relPosix);
  if (base.startsWith('.')) return true;
  if (base.endsWith('.pyc') || base.endsWith('.map')) return true;
  if (relPosix.startsWith('游戏/verify_') && base.endsWith('.mjs')) return true;
  if (relPosix === '游戏/package.json') return true;
  if (relPosix.includes('__pycache__/')) return true;
  return false;
}

function copyRecursive(src, dest, relPosix = '') {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    let count = 0;
    for (const entry of fs.readdirSync(src)) {
      const nextRel = relPosix ? `${relPosix}/${entry}` : entry;
      if (shouldSkip(nextRel)) continue;
      count += copyRecursive(path.join(src, entry), path.join(dest, entry), nextRel);
    }
    return count;
  }

  if (shouldSkip(relPosix)) return 0;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return 1;
}

function main() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  let totalFiles = 0;

  for (const file of INCLUDE_FILES) {
    const src = path.join(ROOT, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required entry file: ${file}`);
    }
    totalFiles += copyRecursive(src, path.join(DIST, file), file);
  }

  for (const dir of INCLUDE_DIRS) {
    const src = path.join(ROOT, dir);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required directory: ${dir}`);
    }
    totalFiles += copyRecursive(src, path.join(DIST, dir), dir);
  }

  const shanghaiDist = path.join(ROOT, 'shanghai', 'dist');
  if (fs.existsSync(shanghaiDist)) {
    totalFiles += copyRecursive(shanghaiDist, path.join(DIST, 'shanghai'), 'shanghai');
  }

  // Cloudflare Pages / Workers Static Assets headers
  const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin

/*.html
  Cache-Control: public, max-age=300, must-revalidate

/assets/*
  Cache-Control: public, max-age=86400

/拔高区/assets/*
  Cache-Control: public, max-age=604800

/游戏/assets/*
  Cache-Control: public, max-age=604800
`;
  fs.writeFileSync(path.join(DIST, '_headers'), headers, 'utf8');
  totalFiles += 1;

  console.log(`Built dist/ successfully (${totalFiles} files).`);
}

main();
