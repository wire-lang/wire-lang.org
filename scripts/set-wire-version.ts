// Sets the wire version the site documents, "wire.version" in package.json,
// keeping the file's layout. Usage: bun scripts/set-wire-version.ts 0.7.0

import { readFileSync, writeFileSync } from 'node:fs';

const version = process.argv[2] ?? '';
if (!/^\d+\.\d+\.\d+$/.test(version)) {
	console.error(`not a release version: "${version}"`);
	process.exit(1);
}

const text = readFileSync('package.json', 'utf8');
const pattern = /("wire":\s*\{\s*"version":\s*")[^"]*(")/;
if (!pattern.test(text)) {
	console.error('package.json has no "wire": { "version" } to set');
	process.exit(1);
}
writeFileSync('package.json', text.replace(pattern, `$1${version}$2`));
console.log(`wire.version: ${version}`);
