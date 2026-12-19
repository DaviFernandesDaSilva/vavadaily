// Empacota a extensao do VavaDaily como CRX3 assinado, pro
// instalador Windows (politica ExtensionInstallForcelist) e pra
// atualizacao automatica via updates.xml.
//
// Gera, sem dependencias externas:
// - extension/dist/vavadaily-extensao.crx
// - src/extension-crx.js com o CRX em base64, pro site servir em
//   /downloads/vavadaily-extensao.crx
// - public/downloads/updates.xml (manifesto de atualizacao gupdate)
//
// A chave privada NUNCA entra no repo: ela mora fora, em
// ~/workspace/vavadaily-extension-keys/vavadaily-extension.pem
// (ou no caminho da variavel VAVADAILY_EXT_KEY). E ela que mantem
// o ID da extensao estavel entre versoes: perder a chave significa
// ID novo e todo mundo reinstalando.
//
// Uso: node extension/scripts/build-zips.mjs && node extension/scripts/build-crx.mjs

import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '..');

const keyPath =
  process.env.VAVADAILY_EXT_KEY ??
  join(homedir(), 'workspace', 'vavadaily-extension-keys', 'vavadaily-extension.pem');
if (!existsSync(keyPath)) {
  console.error(`Chave privada nao encontrada em ${keyPath}`);
  console.error('Gere com: openssl genrsa -out vavadaily-extension.pem 2048');
  process.exit(1);
}

const zipPath = join(root, 'dist', 'vavadaily-extensao-chrome.zip');
if (!existsSync(zipPath)) {
  console.error('Zip nao encontrado. Rode antes: node extension/scripts/build-zips.mjs');
  process.exit(1);
}
const zip = readFileSync(zipPath);

const privateKey = createPrivateKey(readFileSync(keyPath, 'utf8'));
const publicDer = createPublicKey(privateKey).export({ type: 'spki', format: 'der' });

// ID da extensao: primeiros 16 bytes do SHA-256 da chave publica,
// cada nibble virando uma letra de a-p.
const crxIdBytes = createHash('sha256').update(publicDer).digest().subarray(0, 16);
const extensionId = [...crxIdBytes]
  .map((b) => String.fromCharCode(97 + (b >> 4)) + String.fromCharCode(97 + (b & 15)))
  .join('');

// --- Protobuf minimo (so o que o cabecalho CRX3 precisa) -----------
function varint(n) {
  const bytes = [];
  let v = n;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v) b |= 0x80;
    bytes.push(b);
  } while (v);
  return Buffer.from(bytes);
}
function fieldBytes(fieldNumber, data) {
  return Buffer.concat([varint((fieldNumber << 3) | 2), varint(data.length), data]);
}

// SignedData { bytes crx_id = 1 }
const signedHeaderData = fieldBytes(1, crxIdBytes);

// Assinatura: RSA PKCS1v15 + SHA-256 sobre
// "CRX3 SignedData\0" + tamanho (uint32 LE) + signedHeaderData + zip
const lenBuf = Buffer.alloc(4);
lenBuf.writeUInt32LE(signedHeaderData.length, 0);
const signedPayload = Buffer.concat([
  Buffer.from('CRX3 SignedData\0', 'utf8'),
  lenBuf,
  signedHeaderData,
  zip,
]);
const signature = sign('sha256', signedPayload, privateKey);

// AsymmetricKeyProof { bytes public_key = 1; bytes signature = 2 }
const proof = Buffer.concat([fieldBytes(1, publicDer), fieldBytes(2, signature)]);
// CrxFileHeader { repeated sha256_with_rsa = 2; bytes signed_header_data = 10000 }
const header = Buffer.concat([fieldBytes(2, proof), fieldBytes(10000, signedHeaderData)]);

const prefix = Buffer.alloc(12);
prefix.write('Cr24', 0, 'ascii');
prefix.writeUInt32LE(3, 4);
prefix.writeUInt32LE(header.length, 8);
const crx = Buffer.concat([prefix, header, zip]);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'vavadaily-extensao.crx'), crx);

writeFileSync(
  join(repo, 'src', 'extension-crx.js'),
  `// CRX3 assinado da extensao, embutido pro site servir em\n` +
    `// /downloads/vavadaily-extensao.crx (instalador Windows e\n` +
    `// atualizacao automatica). Gerado por\n` +
    `// extension/scripts/build-crx.mjs - nao editar na mao.\n` +
    `export const EXTENSION_ID = '${extensionId}';\n` +
    `export const EXTENSION_CRX_B64 = '${crx.toString('base64')}';\n`,
);

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
mkdirSync(join(repo, 'public', 'downloads'), { recursive: true });
writeFileSync(
  join(repo, 'public', 'downloads', 'updates.xml'),
  `<?xml version='1.0' encoding='UTF-8'?>\n` +
    `<gupdate xmlns='http://www.google.com/update2/response' protocol='2.0'>\n` +
    `  <app appid='${extensionId}'>\n` +
    `    <updatecheck codebase='https://vavadaily.vercel.app/downloads/vavadaily-extensao.crx' version='${manifest.version}' />\n` +
    `  </app>\n` +
    `</gupdate>\n`,
);

console.log(`crx: ${crx.length} bytes, id: ${extensionId}, versao: ${manifest.version}`);
