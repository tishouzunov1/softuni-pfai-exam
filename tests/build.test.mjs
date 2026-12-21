import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'lead-predictor-build-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (const source of ['build.mjs', 'index.html', 'src']) {
    await cp(path.join(root, source), path.join(directory, source), { recursive: true });
  }
  return directory;
}

async function files(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) result.push(...await files(path.join(directory, entry.name), relative));
    else result.push(relative);
  }
  return result.sort();
}

function build(directory) {
  // Deliberately run outside the project: build paths must follow build.mjs.
  execFileSync(process.execPath, [path.join(directory, 'build.mjs')], { cwd: tmpdir(), stdio: 'pipe' });
}

test('static build copies the complete frontend unchanged and excludes development files', async t => {
  const directory = await fixture(t);
  for (const excluded of ['server.mjs', 'README.md', 'package.json', '.env']) {
    await writeFile(path.join(directory, excluded), 'Must not be published');
  }
  build(directory);
  const expected = ['index.html', ...await files(path.join(directory, 'src'), 'src')].sort();
  assert.deepEqual(await files(path.join(directory, 'dist')), expected);
  for (const file of expected) {
    assert.deepEqual(await readFile(path.join(directory, 'dist', file)), await readFile(path.join(directory, file)), file);
  }
});

test('rebuilding removes stale output and picks up changed frontend assets', async t => {
  const directory = await fixture(t);
  build(directory);
  await mkdir(path.join(directory, 'dist', 'stale'));
  await writeFile(path.join(directory, 'dist', 'stale', 'old.js'), 'old');
  await writeFile(path.join(directory, 'src', 'flags', 'en.svg'), '<svg>updated fixture</svg>');
  build(directory);
  assert.ok(!(await files(path.join(directory, 'dist'))).some(file => file.startsWith('stale')));
  assert.equal(await readFile(path.join(directory, 'dist', 'src', 'flags', 'en.svg'), 'utf8'), '<svg>updated fixture</svg>');
  assert.equal(await readFile(path.join(directory, 'src', 'flags', 'en.svg'), 'utf8'), '<svg>updated fixture</svg>');
});
