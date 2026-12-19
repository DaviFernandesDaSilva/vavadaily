// Compila o instalador Windows da extensao do VavaDaily.
//
// Gera, sem dependencias externas (alem do NSIS instalado):
// - extension/installer/icon.ico (a partir dos PNGs de icons.mjs)
// - extension/dist/VavaDaily-Instalador-Extensao.exe (via makensis)
// - src/extension-installer.js com o .exe em base64, pro site servir
//   em /downloads/vavadaily-instalador.exe
//
// Requer o NSIS (makensis no PATH). No Windows, instale de
// https://nsis.sourceforge.io e rode de novo. No Linux:
// apt-get install nsis.
//
// Uso: node extension/scripts/build-installer.mjs

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '..');
const installerDir = join(root, 'installer');

// --- icon.ico a partir dos PNGs da extensao -------------------------
// ICO com imagens PNG embutidas (suportado desde o Windows Vista).
const { ICONS_B64 } = await import('./icons.mjs');
const sizes = [16, 32, 48, 128].filter((s) => ICONS_B64[s]);
const pngs = sizes.map((s) => Buffer.from(ICONS_B64[s], 'base64'));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reservado
header.writeUInt16LE(1, 2); // tipo: icone
header.writeUInt16LE(sizes.length, 4);
let offset = 6 + sizes.length * 16;
const entries = sizes.map((size, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(size >= 256 ? 0 : size, 0);
  e.writeUInt8(size >= 256 ? 0 : size, 1);
  e.writeUInt8(0, 2); // paleta
  e.writeUInt8(0, 3); // reservado
  e.writeUInt16LE(1, 4); // planos
  e.writeUInt16LE(32, 6); // bits por pixel
  e.writeUInt32LE(pngs[i].length, 8);
  e.writeUInt32LE(offset, 12);
  offset += pngs[i].length;
  return e;
});
writeFileSync(join(installerDir, 'icon.ico'), Buffer.concat([header, ...entries, ...pngs]));

// --- makensis ---------------------------------------------------------
const nsi = join(installerDir, 'vavadaily-instalador.nsi');
mkdirSync(join(root, 'dist'), { recursive: true });
const run = spawnSync('makensis', [nsi], { cwd: installerDir, encoding: 'utf8' });
if (run.error || run.status !== 0) {
  console.error('Falha ao rodar o makensis.');
  console.error(run.stdout ?? '');
  console.error(run.stderr ?? '');
  console.error('Instale o NSIS (https://nsis.sourceforge.io) e garanta o makensis no PATH.');
  process.exit(1);
}
console.log(run.stdout.trim().split('\n').slice(-3).join('\n'));

const exePath = join(root, 'dist', 'VavaDaily-Instalador-Extensao.exe');
if (!existsSync(exePath)) {
  console.error(`Instalador nao gerado em ${exePath}`);
  process.exit(1);
}
const exe = readFileSync(exePath);

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
writeFileSync(
  join(repo, 'src', 'extension-installer.js'),
  `// Instalador Windows da extensao, embutido pro site servir em\n` +
    `// /downloads/vavadaily-instalador.exe. Gerado por\n` +
    `// extension/scripts/build-installer.mjs - nao editar na mao.\n` +
    `export const EXTENSION_INSTALLER_VERSION = '${manifest.version}';\n` +
    `export const EXTENSION_INSTALLER_B64 = '${exe.toString('base64')}';\n`,
);

console.log(`instalador: ${exe.length} bytes, versao: ${manifest.version}`);
