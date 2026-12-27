import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import { dirname, join, parse, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const rawDirectory = fileURLToPath(new URL('../assets-raw/', import.meta.url));
const outputDirectory = fileURLToPath(new URL('../public/models/', import.meta.url));
const cli = fileURLToPath(new URL('../node_modules/@gltf-transform/cli/bin/cli.js', import.meta.url));
const sizeLimit = 500_000;
const steps = [
  ['prune', '--keep-leaves', 'true', '--keep-solid-textures', 'true'],
  ['dedup'],
  ['resize', '--width', '1024', '--height', '1024'],
  ['webp', '--quality', '85'],
  ['draco'],
];

const formatSize = (bytes) => `${(bytes / 1000).toFixed(1)} KB`;

async function optimizeModel(input, output, name) {
  await mkdir(dirname(output), { recursive: true });
  const workDirectory = await mkdtemp(join(dirname(output), '.optimizing-'));

  try {
    let source = input;
    for (const [index, [command, ...options]] of steps.entries()) {
      const target = join(workDirectory, `${index}-${command}.glb`);
      execFileSync(process.execPath, [cli, command, source, target, ...options], { stdio: 'inherit' });
      source = target;
    }

    const { size: before } = await stat(input);
    const { size: after } = await stat(source);
    await rename(source, output);
    const reduction = (1 - after / before) * 100;
    console.log(`${name}: ${formatSize(before)} → ${formatSize(after)} (${reduction.toFixed(1)}% de redução)`);
    if (after > sizeLimit) console.warn(`Atenção: ${name} ultrapassa o limite de 500 KB.`);
  } finally {
    await rm(workDirectory, { recursive: true, force: true });
  }
}

await mkdir(rawDirectory, { recursive: true });
await mkdir(outputDirectory, { recursive: true });
const entries = await readdir(rawDirectory, { recursive: true, withFileTypes: true });
const models = entries.filter((entry) => entry.isFile() && /\.glb$/i.test(entry.name));
if (models.length === 0) console.log('Nenhum arquivo .glb encontrado em assets-raw/.');

for (const model of models) {
  const input = join(model.parentPath, model.name);
  const name = relative(rawDirectory, join(model.parentPath, `${parse(model.name).name}.glb`));
  try {
    await optimizeModel(input, join(outputDirectory, name), name);
  } catch (error) {
    console.error(`Falha ao otimizar ${name}: ${error.message}`);
    process.exitCode = 1;
  }
}
