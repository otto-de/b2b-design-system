import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const npmNodeModules =
  process.argv[2] ?? '/usr/local/lib/node_modules/npm/node_modules';
const promzardDirectory = path.join(npmNodeModules, 'promzard');
const promzardManifestPath = path.join(promzardDirectory, 'package.json');
const promzardSourcePath = path.join(promzardDirectory, 'lib/index.js');
const initPackageJsonManifestPath = path.join(
  npmNodeModules,
  'init-package-json/package.json',
);

const promzardManifest = JSON.parse(
  await readFile(promzardManifestPath, 'utf8'),
);
if (promzardManifest.version !== '3.0.1') {
  throw new Error(
    `Expected bundled promzard 3.0.1, found ${promzardManifest.version}`,
  );
}

const vulnerableBlock = [
  "    const body = `(function(${Object.keys(this.#ctx).join(', ')}) { ${files[this.#file]}\\n })`",
  '    runInThisContext(body, this.#file).apply(this.#ctx, Object.values(this.#ctx))',
].join('\n');
const patchedBlock = [
  '    const invalidContextKey = Object.keys(this.#ctx).find(',
  '      key => !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)',
  '    )',
  '    if (invalidContextKey !== undefined) {',
  '      throw new TypeError(`Invalid context property name: ${invalidContextKey}`)',
  '    }',
  vulnerableBlock.split('\n')[0],
  vulnerableBlock.split('\n')[1],
].join('\n');

const promzardSource = await readFile(promzardSourcePath, 'utf8');
if (!promzardSource.includes(vulnerableBlock)) {
  throw new Error('Expected vulnerable promzard context binding was not found');
}
await writeFile(
  promzardSourcePath,
  promzardSource.replace(vulnerableBlock, patchedBlock),
);

promzardManifest.version = '4.0.1-otto.1';
await writeFile(
  promzardManifestPath,
  `${JSON.stringify(promzardManifest, null, 2)}\n`,
);

const initPackageJsonManifest = JSON.parse(
  await readFile(initPackageJsonManifestPath, 'utf8'),
);
if (initPackageJsonManifest.dependencies.promzard !== '^3.0.1') {
  throw new Error(
    `Unexpected init-package-json promzard range: ${initPackageJsonManifest.dependencies.promzard}`,
  );
}
initPackageJsonManifest.dependencies.promzard = '4.0.1-otto.1';
await writeFile(
  initPackageJsonManifestPath,
  `${JSON.stringify(initPackageJsonManifest, null, 2)}\n`,
);

const requireFromNpm = createRequire(import.meta.url);
const promzard = requireFromNpm(path.join(promzardDirectory, 'lib/index.js'));
const injectedKey = 'name) { globalThis.__promzardInjected = true; } //';
await assert.rejects(
  promzard.fromBuffer(Buffer.from('module.exports = {}'), {
    [injectedKey]: 'blocked',
  }),
  /Invalid context property name/,
);
assert.equal(globalThis.__promzardInjected, undefined);

const result = await promzard.fromBuffer(
  Buffer.from('module.exports = { name }'),
  { name: 'safe' },
);
assert.equal(result.name, 'safe');
