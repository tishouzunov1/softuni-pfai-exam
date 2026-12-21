import { access, cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = path.resolve(root, 'dist');
const sources = ['index.html', 'src'];

// Anchor paths to this script, not the caller's working directory. Only the
// generated dist directory may be removed; source files are never modified.
if (path.relative(root, output) !== 'dist') throw new Error('Invalid build output directory.');
await Promise.all(sources.map(source => access(path.join(root, source))));
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const source of sources) {
  await cp(path.join(root, source), path.join(output, source), { recursive: true });
}
console.log('Built static application in dist/ (index.html and src/).');
