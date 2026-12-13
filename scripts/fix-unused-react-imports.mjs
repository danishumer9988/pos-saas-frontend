// Removes unused `import React from 'react'`. Safe to re-run.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'src';

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(full);
  }
  return out;
}

let changed = 0;

for (const file of walk(ROOT)) {
  const source = readFileSync(file, 'utf8');
  const withoutReactImport = source.replace(/^import[^\n]*from ['"]react['"];\n/m, '');
  if (/\bReact\./.test(withoutReactImport)) continue;

  let next = source;
  next = next.replace(/^import React from ['"]react['"];\n?/m, '');
  next = next.replace(
    /^import React,\s*(\{[^}]+\})\s*from ['"]react['"];\n?/m,
    "import $1 from 'react';\n"
  );

  if (next !== source) {
    writeFileSync(file, next, 'utf8');
    changed += 1;
    console.log('fixed', file);
  }
}

console.log(`\n${changed} file(s) changed.`);
