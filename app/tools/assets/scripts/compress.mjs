// Compress the per-link GLBs from build/<model>/ into public/models/<model>/ (meshopt + quantisation).
// usage: node scripts/compress.mjs <model> [--error 0.0002] [--level medium|high] [--pos 14] [--normal 10]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.resolve(TOOLS, '..', '..');

const args = process.argv.slice(2);
const model = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const error = parseFloat(opt('--error', '0'));          // simplification error as a fraction of mesh radius (0 = no simplification)
const level = opt('--level', 'medium');
const posBits = parseInt(opt('--pos', '14'), 10);
const nrmBits = parseInt(opt('--normal', '10'), 10);

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});

const inDir = path.join(TOOLS, 'build', model);
const outDir = path.join(APP, 'public', 'models', model);
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.glb')) fs.unlinkSync(path.join(outDir, f));
let total = 0;
const report = [];
for (const f of fs.readdirSync(inDir).filter((f) => f.endsWith('.glb')).sort()) {
  const doc = await io.read(path.join(inDir, f));
  const countTris = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
    .reduce((s, p) => s + (p.getIndices() ? p.getIndices().getCount() / 3 : 0), 0);
  const before = countTris();
  const steps = [weld()];
  if (error > 0) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: 0.0, error, lockBorder: false }));
  steps.push(dedup(), prune());
  await doc.transform(...steps);
  const after = countTris();
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level, quantizePosition: posBits, quantizeNormal: nrmBits }));
  doc.getRoot().getAsset().generator = 'reef-assets (gltf-transform + meshoptimizer)';
  const outPath = path.join(outDir, f);
  await io.write(outPath, doc);
  const size = fs.statSync(outPath).size;
  total += size;
  report.push({ file: f, trianglesIn: before, trianglesOut: after, bytes: size });
  console.log(`${model}/${f}: ${before} -> ${after} tris, ${(size / 1024).toFixed(1)} KB`);
}
console.log(`${model}: total ${(total / 1024 / 1024).toFixed(2)} MB`);
fs.writeFileSync(path.join(TOOLS, 'build', `${model}.compress.json`), JSON.stringify({ error, level, posBits, nrmBits, total, files: report }, null, 2));
