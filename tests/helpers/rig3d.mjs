/** The real 3D builders without a browser: only the painted textures are missing, every shape is there. */
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './bridge.mjs';

const paint = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'data' ? new Uint8ClampedArray(4) : paint),
  set: () => true,
  apply: () => paint,
});
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => paint }) };

globalThis.Path2D ??= class { constructor() { return paint; } };

/** Choices of the cover director that it keeps to itself, read from the real module. */
export async function directorTables(names) {
  const folder = path.join(ROOT, 'shared');
  const source = fs
    .readFileSync(path.join(folder, 'coverDirector.js'), 'utf8')
    .replace(/from '\.\/([\w.]+)'/g, (_, file) => `from '${pathToFileURL(path.join(folder, file)).href}'`);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bloxthumb-tables-'));
  try {
    const file = path.join(temp, 'director.mjs');
    fs.writeFileSync(file, `${source}\nexport const TABLES = { ${names.join(', ')} };\n`);
    return (await import(pathToFileURL(file).href)).TABLES;
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
