import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Scenes, projects, exports and caches. Point BLOXTHUMB_DATA_DIR elsewhere to keep them out of the repo. */
export const DATA_DIR = process.env.BLOXTHUMB_DATA_DIR ? path.resolve(process.env.BLOXTHUMB_DATA_DIR) : ROOT_DIR;
export const THUMB_DIR = path.join(DATA_DIR, 'thumbnails');
export const PROJECTS_DIR = path.join(THUMB_DIR, 'projects');
export const EXPORTS_DIR = path.join(DATA_DIR, 'exports');
export const ACTIVE_SCENE_FILE = path.join(THUMB_DIR, 'active.scene.json');
export const CACHE_DIR = path.join(DATA_DIR, '.bloxthumb');
export const ASSETS_DIR = path.join(CACHE_DIR, 'assets');

const IMAGE_SIGNATURES = [
  [0x89, 0x50, 0x4e, 0x47], // PNG
  [0xff, 0xd8, 0xff], // JPEG
  [0x47, 0x49, 0x46, 0x38], // GIF
  [0x42, 0x4d], // BMP
];

/** Checks the content, not the name: assets are served over HTTP, a renamed secret must not pass. */
export function isImageFile(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(512);
    const size = fs.readSync(fd, head, 0, 512, 0);
    if (IMAGE_SIGNATURES.some((sig) => sig.every((byte, i) => head[i] === byte))) return true;
    if (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') return true;
    if (head.toString('latin1', 4, 8) === 'ftyp' && /avif|avis/.test(head.toString('latin1', 8, 32))) return true;
    return /^\uFEFF?\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head.toString('utf8', 0, size));
  } finally {
    fs.closeSync(fd);
  }
}

export function isImagePath(file) {
  return ['.png', '.jpg', '.jpeg', '.webp'].includes(path.extname(file).toLowerCase());
}
