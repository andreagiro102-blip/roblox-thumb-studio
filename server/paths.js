import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')).version;

/** Scenes, projects, exports and caches. Point BLOXTHUMB_DATA_DIR elsewhere to keep them out of the repo. */
export const DATA_DIR = process.env.BLOXTHUMB_DATA_DIR ? path.resolve(process.env.BLOXTHUMB_DATA_DIR) : ROOT_DIR;
export const THUMB_DIR = path.join(DATA_DIR, 'thumbnails');
export const PROJECTS_DIR = path.join(THUMB_DIR, 'projects');
export const EXPORTS_DIR = path.join(DATA_DIR, 'exports');
export const ACTIVE_SCENE_FILE = path.join(THUMB_DIR, 'active.scene.json');
export const CACHE_DIR = path.join(DATA_DIR, '.bloxthumb');
export const ASSETS_DIR = path.join(CACHE_DIR, 'assets');

const IMAGE_SIGNATURES = [
  ['.png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ['.jpg', [0xff, 0xd8, 0xff]],
  ['.gif', [0x47, 0x49, 0x46, 0x38]],
];
const BMP_HEADER_SIZES = [12, 40, 52, 56, 64, 108, 124];

/** Skips the prolog one piece at a time: a single regex takes exponential time on a file full of comments. */
function startsWithSvg(text) {
  let rest = text.replace(/^\uFEFF/, '').trimStart();
  while (/^(<\?xml|<!--|<!DOCTYPE svg)/i.test(rest)) {
    const close = rest.startsWith('<!--') ? '-->' : '>';
    const end = rest.indexOf(close, close === '-->' ? 4 : 0);
    if (end < 0) return false;
    rest = rest.slice(end + close.length).trimStart();
  }
  return /^<svg[\s>]/i.test(rest);
}

/**
 * Extension of the format the file really contains, or '' if it is not an image. Assets are served over
 * HTTP, so neither the name nor its extension can be trusted: "page.html" may start like an image.
 */
export function detectImageExtension(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(512);
    const size = fs.readSync(fd, head, 0, 512, 0);
    const known = IMAGE_SIGNATURES.find(([, sig]) => sig.every((byte, i) => head[i] === byte));
    if (known) return known[0];
    // "BM" alone is just two letters: the reserved bytes and the header size must match too
    if (head.toString('latin1', 0, 2) === 'BM' && head.readUInt32LE(6) === 0 && BMP_HEADER_SIZES.includes(head.readUInt32LE(14))) {
      return '.bmp';
    }
    if (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') return '.webp';
    if (head.toString('latin1', 4, 8) === 'ftyp' && /avif|avis/.test(head.toString('latin1', 8, 32))) return '.avif';
    return startsWithSvg(head.toString('utf8', 0, size)) ? '.svg' : '';
  } finally {
    fs.closeSync(fd);
  }
}

export function isImagePath(file) {
  return ['.png', '.jpg', '.jpeg', '.webp'].includes(path.extname(file).toLowerCase());
}

/**
 * A path given by an agent. Any file of this computer is allowed, since the agent runs as the same user.
 * Network paths are not: just looking for \\server\file sends the user's Windows credentials to that server.
 */
export function localPath(given) {
  if (/^[\\/]{2}/.test(String(given))) {
    throw Object.assign(new Error('Network and device paths are not allowed: use a file on this computer.'), { status: 400 });
  }
  return path.resolve(ROOT_DIR, String(given));
}
