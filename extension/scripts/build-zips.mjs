// Build dos pacotes da extensao do VavaDaily.
//
// Gera, sem dependencias externas:
// - extension/dist/vavadaily-extensao-chrome.zip  (Chrome e Edge)
// - extension/dist/vavadaily-extensao-firefox.zip (Firefox AMO)
// - src/extension-zip.js com o zip do Chrome em base64, pro site
//   servir o download manual em /downloads/vavadaily-extensao.zip
//
// Uso: node extension/scripts/build-zips.mjs

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '..');

// --- ZIP writer minimo (stored, sem compressao) --------------------
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i += 1) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

function zipStored(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x21, 12); // data fixa 1980-01-01
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, data);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(0, 10);
    cen.writeUInt16LE(0, 12);
    cen.writeUInt16LE(0x21, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += local.length + nameBuf.length + data.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, end]);
}

// --- Coleta de arquivos --------------------------------------------
function collect(dir, base = dir, out = []) {
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collect(full, base, out);
    else out.push({ name: relative(base, full).split('\\').join('/'), data: readFileSync(full) });
  }
  return out;
}

const baseFiles = [
  ...collect(join(root, '_locales'), root),
  ...collect(join(root, 'src'), root),
  ...collect(join(root, 'popup'), root),
];

// Icones: fonte em base64 (scripts/icons.mjs). O build escreve os
// PNGs em icons/ (pra instalacao sem compactacao a partir do repo)
// e dentro dos zips.
const { ICONS_B64 } = await import('./icons.mjs');
mkdirSync(join(root, 'icons'), { recursive: true });
for (const [size, b64] of Object.entries(ICONS_B64)) {
  const data = Buffer.from(b64, 'base64');
  writeFileSync(join(root, 'icons', `icon${size}.png`), data);
  baseFiles.push({ name: `icons/icon${size}.png`, data });
}

// ICO do atalho do instalador .bat: um PNG 128 dentro de um ICO
// (formato aceito pelo Windows Vista+). Vai na raiz do zip pra
// pasta extraida ja nascer com o icone do atalho.
function icoFromPng(png) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); // reservado
  header.writeUInt16LE(1, 2); // tipo: icone
  header.writeUInt16LE(1, 4); // uma imagem
  header.writeUInt8(128, 6); // largura
  header.writeUInt8(128, 7); // altura
  header.writeUInt8(0, 8); // paleta
  header.writeUInt8(0, 9); // reservado
  header.writeUInt16LE(1, 10); // planos
  header.writeUInt16LE(32, 12); // bits por pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18); // offset da imagem
  return Buffer.concat([header, png]);
}
baseFiles.push({ name: 'vavadaily.ico', data: icoFromPng(Buffer.from(ICONS_B64['128'], 'base64')) });

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

// Chrome / Edge: manifesto como esta.
const chromeZip = zipStored([
  { name: 'manifest.json', data: Buffer.from(JSON.stringify(manifest, null, 2)) },
  ...baseFiles,
]);

// Firefox: event page em vez de service worker + id do Gecko.
const ffManifest = {
  ...manifest,
  background: { scripts: ['src/background.js'] },
  browser_specific_settings: {
    gecko: { id: 'vavadaily@davi-fernandes', strict_min_version: '121.0' },
  },
};
const firefoxZip = zipStored([
  { name: 'manifest.json', data: Buffer.from(JSON.stringify(ffManifest, null, 2)) },
  ...baseFiles,
]);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'vavadaily-extensao-chrome.zip'), chromeZip);
writeFileSync(join(root, 'dist', 'vavadaily-extensao-firefox.zip'), firefoxZip);

writeFileSync(
  join(repo, 'src', 'extension-zip.js'),
  `// Zip da extensao (Chrome/Edge) embutido pra download manual em\n` +
    `// /downloads/vavadaily-extensao.zip. Gerado por\n` +
    `// extension/scripts/build-zips.mjs - nao editar na mao.\n` +
    `export const EXTENSION_ZIP_B64 = '${chromeZip.toString('base64')}';\n`,
);

writeFileSync(
  join(repo, 'src', 'extension-zip-firefox.js'),
  `// Zip da extensao (Firefox) embutido pra download manual em\n` +
    `// /downloads/vavadaily-extensao-firefox.zip. Gerado por\n` +
    `// extension/scripts/build-zips.mjs - nao editar na mao.\n` +
    `export const EXTENSION_ZIP_FIREFOX_B64 = '${firefoxZip.toString('base64')}';\n`,
);

console.log(`chrome: ${chromeZip.length} bytes, firefox: ${firefoxZip.length} bytes`);
